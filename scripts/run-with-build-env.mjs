import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { basename, join } from 'node:path';
import { prepareBuild } from './build-environment.mjs';

const separator = process.argv.indexOf('--');
const command = process.argv[separator + 1];
const args = process.argv.slice(separator + 2);
if (separator < 0 || !command) throw new Error('Usage: node scripts/run-with-build-env.mjs -- <command> [args...]');
const localWindows = process.platform === 'win32' && process.env.CI !== 'true' && process.env.GITHUB_ACTIONS !== 'true';
const tool = basename(command).toLowerCase().replace(/\.(cmd|exe)$/, '');
if (localWindows && args.some((arg, index) => /^--(?:target-dir|build-dir|outDir|output|result-bundle)(?:=|$)/i.test(arg)
  || (tool === 'electron-builder' && /^-c[.=]/i.test(arg))
  || (/^(?:--config|-c)(?:=|$)/.test(arg) && (tool === 'cargo'
    || (tool === 'tauri' && !(arg === '--config' && args[index + 1] === 'src-tauri/tauri.release.conf.json'))
    || (tool === 'vite')
    || (tool === 'electron-builder' && !(arg === '--config' && args[index + 1] === 'electron-p0/builder.json'))
    || (tool === 'playwright' && !(arg === '--config' && args[index + 1] === 'electron-p0/playwright.config.ts')))))) {
  throw new Error('Build HOLD: output/config overrides are unsupported in the local wrapper');
}
const env = { ...process.env };
const cwd = localWindows ? realpathSync.native(process.cwd()) : process.cwd();
if (localWindows && JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')).name !== 'school-health-desk') {
  throw new Error('Build HOLD: run from a BOGUNON DESK checkout');
}
const options = process.argv.slice(2, separator);
const explicit = options.find(option => option.startsWith('--task='));
const knownTask = {
  cargo: 'rust', tauri: 'package', 'electron-builder': 'package', playwright: 'playwright',
  vite: 'frontend', next: 'frontend', firebase: 'firebase', tsc: 'check', eslint: 'check',
  biome: 'check', vitest: 'unit', electron: 'desktop',
};
const install = ['npm', 'pnpm'].includes(tool) && ['ci', 'install', 'i'].includes(args[0]);
const inferred = Object.hasOwn(knownTask, tool) ? knownTask[tool] : install ? 'install' : undefined;
const requestedTask = explicit?.slice('--task='.length);
env.BOGUNON_GUARDIAN_TASK = inferred === 'package' || options.includes('--heavy')
  ? 'package'
  : inferred === 'playwright' && requestedTask === 'gui' ? 'gui' : inferred ?? requestedTask ?? 'rust';
if (localWindows && tool === 'playwright') env.BOGUNON_PLAYWRIGHT = '1';
if (localWindows && ['vite','frontend','package','unit'].includes(tool === 'vite' ? tool : env.BOGUNON_GUARDIAN_TASK)) {
  const config = readFileSync(join(cwd, 'vite.config.ts'), 'utf8');
  if (!config.includes('cacheDir: guardedViteCache()')) {
    throw new Error('Vite HOLD: this checkout must support the Guardian cache setting');
  }
  env.BOGUNON_VITE = '1';
}
const prepared = prepareBuild(cwd, env);
if (localWindows && tool === 'playwright' && args[0] === 'test') {
  args.push('--output', join(prepared.layout.playwrightEvidence, randomUUID()));
}

const result = spawnSync(command, args, {
  cwd,
  env: prepared.env,
  shell: process.platform === 'win32',
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
