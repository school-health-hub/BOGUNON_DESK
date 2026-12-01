import { createHash } from 'node:crypto';
import { accessSync, constants, mkdirSync, lstatSync, realpathSync, statfsSync, symlinkSync } from 'node:fs';
import { freemem } from 'node:os';
import { basename, isAbsolute, join, normalize, parse, relative, resolve } from 'node:path';

export const BUILD_ROOT_ENV = 'BOGUNON_BUILD_ROOT';
export const ramMinimumByTask = Object.freeze({
  static: 0, existing: 0, desktop: 0.75, asar: 0.75,
  install: 1, check: 0.75, unit: 0.75, frontend: 1, gui: 1.5,
  firebase: 2, rust: 2.5, playwright: 3, package: 4,
});

export function taskRamMinimum(task) {
  if (!Object.hasOwn(ramMinimumByTask, task)) throw new Error('Build HOLD: unknown Guardian task type');
  return ramMinimumByTask[task];
}

const isCi = (env) => env.CI === 'true' || env.GITHUB_ACTIONS === 'true';
const pathKey = (path) => normalize(resolve(path)).toLowerCase();

export function worktreeId(projectRoot) {
  const root = pathKey(projectRoot);
  const digest = createHash('sha256').update(root).digest('hex').slice(0, 12);
  const name = basename(root).replaceAll(/[^a-z0-9._-]+/gi, '-').toLowerCase();
  return `${name}-${digest}`;
}

export function buildLayout(projectRoot = process.cwd(), env = process.env, platform = process.platform) {
  const configuredRoot = env[BUILD_ROOT_ENV]?.trim();
  if (!configuredRoot || isCi(env)) {
    return {
      routed: false,
      projectRoot: resolve(projectRoot),
      cargoTarget: join(resolve(projectRoot), 'target'),
      frontendDist: join(resolve(projectRoot), 'dist'),
      electronBuild: join(resolve(projectRoot), 'build'),
      electronRelease: join(resolve(projectRoot), 'release-electron-p0'),
    };
  }
  if (!isAbsolute(configuredRoot)) throw new Error(`${BUILD_ROOT_ENV} must be an absolute path`);
  const root = resolve(configuredRoot);
  if (platform === 'win32' && parse(root).root.toLowerCase() === 'c:\\') {
    throw new Error(`${BUILD_ROOT_ENV} must not use C: on the school PC`);
  }
  const worktreeRoot = join(root, worktreeId(projectRoot));
  return {
    routed: true,
    projectRoot: resolve(projectRoot),
    cargoTarget: join(worktreeRoot, 'cargo'),
    frontendDist: join(worktreeRoot, 'frontend', 'dist'),
    electronBuild: join(worktreeRoot, 'electron', 'build'),
    electronRelease: join(worktreeRoot, 'electron', 'release'),
    releaseOutput: join(worktreeRoot, 'release-output'),
    playwrightBrowsers: join(worktreeRoot, 'playwright', 'browsers'),
    playwrightEvidence: join(worktreeRoot, 'qa', 'playwright'),
    viteCache: join(worktreeRoot, 'frontend', 'vite-cache'),
  };
}

export function buildEnvironment(projectRoot = process.cwd(), env = process.env) {
  const layout = buildLayout(projectRoot, env);
  if (process.platform !== 'win32' || isCi(env)) {
    return layout.routed ? { ...env, CARGO_TARGET_DIR: layout.cargoTarget } : { ...env };
  }
  if (!layout.routed) throw new Error(`Set ${BUILD_ROOT_ENV} to the F: build root before building`);
  const gib = 1024 ** 3;
  const free = (drive) => {
    const { bavail, bsize } = statfsSync(drive);
    return bavail * bsize / gib;
  };
  const cFree = free('C:\\');
  if (cFree < 20) console.warn(`Build storage warning: C: free ${cFree.toFixed(2)} GiB; recommended 20 GiB`);
  checkBuildCapacity(cFree, free('F:\\'), freemem() / gib,
    taskRamMinimum(env.BOGUNON_GUARDIAN_TASK ?? (env.BOGUNON_BUILD_MODE === 'heavy' ? 'package' : 'rust')));
  const root = resolve(env[BUILD_ROOT_ENV].trim());
  requireF(root);
  const worktree = join(root, worktreeId(projectRoot));
  const child = {
    CARGO_TARGET_DIR: layout.cargoTarget,
    CARGO_BUILD_BUILD_DIR: layout.cargoTarget,
    TEMP: join(worktree, 'temp'),
    TMP: join(worktree, 'temp'),
    ELECTRON_CACHE: join(worktree, 'electron', 'download-cache'),
    ELECTRON_BUILDER_CACHE: join(worktree, 'electron', 'builder-cache'),
    npm_config_cache: join(worktree, 'npm-cache'),
  };
  if (env.BOGUNON_VITE === '1') {
    prepareDirectory(layout.viteCache);
    child.BOGUNON_VITE_CACHE_DIR = layout.viteCache;
  }
  for (const path of new Set([...Object.values(child), layout.frontendDist, layout.electronBuild, layout.electronRelease])) {
    prepareDirectory(path);
  }
  if (env.BOGUNON_PLAYWRIGHT === '1') {
    prepareDirectory(layout.playwrightBrowsers);
    prepareDirectory(layout.playwrightEvidence);
    child.PLAYWRIGHT_BROWSERS_PATH = layout.playwrightBrowsers;
  }
  return { ...env, ...child };
}

export function checkBuildCapacity(cFree, fFree, ramFree, ramMinimum = 2.5) {
  for (const [name, actual, minimum] of [['C: free', cFree, 10], ['F: free', fFree, 30], ['available RAM', ramFree, ramMinimum]]) {
    if (!Number.isFinite(actual) || actual < minimum) {
      throw new Error(`Build HOLD: ${name} ${actual.toFixed(2)} GiB; need ${minimum} GiB`);
    }
  }
}

function requireF(path) {
  if (parse(path).root.toLowerCase() !== 'f:\\') throw new Error(`Build output must be on F: ${path}`);
}

export function guardedViteCache({ projectRoot = process.cwd(), env = process.env } = {}) {
  if (process.platform !== 'win32' || isCi(env) || env.BOGUNON_VITE !== '1') return undefined;
  const expected = buildLayout(projectRoot, env).viteCache;
  const supplied = env.BOGUNON_VITE_CACHE_DIR;
  if (!expected || !supplied || !isAbsolute(supplied) || pathKey(supplied) !== pathKey(expected)) {
    throw new Error('Vite HOLD: missing or unexpected Guardian Vite cache path');
  }
  requireF(supplied);
  const actual = realpathSync.native(supplied);
  requireF(actual);
  if (pathKey(actual) !== pathKey(expected)) throw new Error('Vite HOLD: redirected Guardian Vite cache path');
  return actual;
}

function existing(path) {
  try { return lstatSync(path); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

function prepareDirectory(path) {
  const missing = [];
  let ancestor = path;
  while (!existing(ancestor)) {
    missing.push(ancestor);
    const parent = resolve(ancestor, '..');
    if (ancestor === parent) throw new Error(`Unavailable build drive: ${path}`);
    ancestor = parent;
  }
  for (let current = ancestor; ; current = resolve(current, '..')) {
    const actual = realpathSync.native(current);
    requireF(actual);
    if (pathKey(actual) !== pathKey(current)) throw new Error(`Unexpected build directory redirect: ${current}`);
    if (current === resolve(current, '..')) break;
  }
  for (const dir of missing.reverse()) mkdirSync(dir, { recursive: true });
  accessSync(path, constants.W_OK);
}

export function cargoArtifactPath(manifestDirectory, parts, projectRoot = process.cwd(), env = process.env) {
  const layout = buildLayout(projectRoot, env);
  const target = layout.routed
    ? layout.cargoTarget
    : join(layout.projectRoot, manifestDirectory, 'target');
  return join(target, ...parts);
}

function ensureJunction(linkPath, targetPath) {
  if (!existing(linkPath)) symlinkSync(targetPath, linkPath, 'junction');
  const item = lstatSync(linkPath);
  if (!item.isSymbolicLink()) throw new Error(`Refusing existing local build directory: ${linkPath}`);
  const currentTarget = realpathSync.native(linkPath);
  if (relative(pathKey(targetPath), pathKey(currentTarget)) !== '') {
    throw new Error(`Build junction points to an unexpected target: ${linkPath}`);
  }
}

export function prepareBuild(projectRoot = process.cwd(), env = process.env) {
  const child = buildEnvironment(projectRoot, env);
  const layout = buildLayout(projectRoot, env);
  if (!layout.routed) return { layout, env: child };
  const links = [
    ['dist', layout.frontendDist], ['build', layout.electronBuild], ['release-electron-p0', layout.electronRelease],
    ...(env.BOGUNON_FINANCE_QA === '1' ? [['dist-my-finance-qa', join(layout.frontendDist, '..', 'finance-qa')]] : []),
  ];
  if (process.platform === 'win32' && env.BOGUNON_RELEASE_COLLECT === '1') {
    links.push(['release-output', layout.releaseOutput]);
  }
  for (const [name, target] of links) {
    if (process.platform === 'win32') prepareDirectory(target);
    else mkdirSync(target, { recursive: true });
    ensureJunction(join(layout.projectRoot, name), target);
  }
  return { layout, env: child };
}
