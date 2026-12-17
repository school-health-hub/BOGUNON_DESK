import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildEnvironment, buildLayout, cargoArtifactPath, worktreeId } from './build-environment.mjs';
import { checkBuildCapacity, taskRamMinimum } from './build-environment.mjs';

describe('BOGUNON local build routing', () => {
  for (const [task, minimum] of [
    ['static', 0], ['existing', 0], ['desktop', 0.75], ['asar', 0.75],
    ['install', 1], ['check', 0.75], ['unit', 0.75], ['frontend', 1],
    ['gui', 1.5], ['firebase', 2], ['rust', 2.5], ['playwright', 3], ['package', 4],
  ]) it(`enforces the ${task} RAM boundary`, () => {
    assert.equal(taskRamMinimum(task), minimum);
    assert.doesNotThrow(() => checkBuildCapacity(10, 30, minimum, taskRamMinimum(task)));
    if (minimum > 0) {
      assert.throws(() => checkBuildCapacity(10, 30, minimum - 0.01, taskRamMinimum(task)), /RAM/);
    }
  });
  it('rejects unknown task types', () => {
    assert.throws(() => taskRamMinimum('unknown'), /unknown Guardian task/);
  });
  it('holds below each capacity threshold and accepts exact minimums', () => {
    assert.doesNotThrow(() => checkBuildCapacity(10, 30, 2.5));
    assert.throws(() => checkBuildCapacity(9.99, 30, 4), /C: free/);
    assert.throws(() => checkBuildCapacity(10, 29.99, 4), /F: free/);
    assert.throws(() => checkBuildCapacity(10, 30, 2.49), /RAM/);
    assert.throws(() => checkBuildCapacity(10, 30, 3.99, 4), /RAM/);
  });
  it('separates different worktrees under the configured build root', () => {
    const env = { BOGUNON_BUILD_ROOT: 'F:\\BOGUNON_DEV\\build-cache' };
    const first = buildLayout('C:\\repo\\BOGUNON_DESK', env, 'win32');
    const second = buildLayout('C:\\repo\\worktrees\\feature-a\\BOGUNON_DESK', env, 'win32');
    assert.notEqual(first.cargoTarget, second.cargoTarget);
    for (const path of [first.cargoTarget, first.frontendDist, first.electronBuild, first.electronRelease, second.cargoTarget]) {
      assert.ok(path.startsWith('F:\\BOGUNON_DEV\\build-cache'));
    }
  });

  it('keeps the worktree id stable for path case and trailing separators', () => {
    assert.equal(worktreeId('C:\\Repo\\BOGUNON_DESK\\'), worktreeId('c:\\repo\\bogunon_desk'));
  });

  it('rejects a C drive build root on Windows', () => {
    assert.throws(() => buildLayout('C:\\repo', { BOGUNON_BUILD_ROOT: 'C:\\cache' }, 'win32'), /must not use C:/);
  });

  it('preserves existing behavior in GitHub Actions', () => {
    const env = { BOGUNON_BUILD_ROOT: 'F:\\cache', GITHUB_ACTIONS: 'true' };
    const layout = buildLayout('D:\\a\\repo', env, 'win32');
    assert.equal(layout.routed, false);
    assert.deepEqual(buildEnvironment('D:\\a\\repo', env), env);
    assert.equal(cargoArtifactPath('tools/example', ['release', 'example.exe'], 'D:\\a\\repo', env),
      'D:\\a\\repo\\tools\\example\\target\\release\\example.exe');
  });
});
