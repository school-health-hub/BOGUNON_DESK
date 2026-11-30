import { describe, expect, it } from 'vitest';
import { buildEnvironment, buildLayout, cargoArtifactPath, worktreeId } from './build-environment.mjs';
import { checkBuildCapacity, taskRamMinimum } from './build-environment.mjs';

describe('BOGUNON local build routing', () => {
  it.each([
    ['static', 0.5], ['install', 1], ['check', 1], ['unit', 1], ['frontend', 1.5],
    ['gui', 1.5], ['firebase', 2], ['rust', 2.5], ['playwright', 3], ['package', 4],
  ])('enforces the %s RAM boundary', (task, minimum) => {
    expect(taskRamMinimum(task)).toBe(minimum);
    expect(() => checkBuildCapacity(10, 30, minimum, taskRamMinimum(task))).not.toThrow();
    expect(() => checkBuildCapacity(10, 30, minimum - 0.01, taskRamMinimum(task))).toThrow(/RAM/);
  });
  it('rejects unknown task types', () => {
    expect(() => taskRamMinimum('unknown')).toThrow(/unknown Guardian task/);
  });
  it('holds below each capacity threshold and accepts exact minimums', () => {
    expect(() => checkBuildCapacity(10, 30, 2.5)).not.toThrow();
    expect(() => checkBuildCapacity(9.99, 30, 4)).toThrow(/C: free/);
    expect(() => checkBuildCapacity(10, 29.99, 4)).toThrow(/F: free/);
    expect(() => checkBuildCapacity(10, 30, 2.49)).toThrow(/RAM/);
    expect(() => checkBuildCapacity(10, 30, 3.99, 4)).toThrow(/RAM/);
  });
  it('separates different worktrees under the configured build root', () => {
    const env = { BOGUNON_BUILD_ROOT: 'F:\\BOGUNON_DEV\\build-cache' };
    const first = buildLayout('C:\\repo\\BOGUNON_DESK', env, 'win32');
    const second = buildLayout('C:\\repo\\worktrees\\feature-a\\BOGUNON_DESK', env, 'win32');
    expect(first.cargoTarget).not.toBe(second.cargoTarget);
    expect(first.cargoTarget.startsWith('F:\\BOGUNON_DEV\\build-cache')).toBe(true);
    expect(first.frontendDist.startsWith('F:\\BOGUNON_DEV\\build-cache')).toBe(true);
    expect(second.cargoTarget.startsWith('F:\\BOGUNON_DEV\\build-cache')).toBe(true);
  });

  it('keeps the worktree id stable for path case and trailing separators', () => {
    expect(worktreeId('C:\\Repo\\BOGUNON_DESK\\')).toBe(worktreeId('c:\\repo\\bogunon_desk'));
  });

  it('rejects a C drive build root on Windows', () => {
    expect(() => buildLayout('C:\\repo', { BOGUNON_BUILD_ROOT: 'C:\\cache' }, 'win32')).toThrow(/must not use C:/);
  });

  it('preserves existing behavior in GitHub Actions', () => {
    const env = { BOGUNON_BUILD_ROOT: 'F:\\cache', GITHUB_ACTIONS: 'true' };
    const layout = buildLayout('D:\\a\\repo', env, 'win32');
    expect(layout.routed).toBe(false);
    expect(buildEnvironment('D:\\a\\repo', env).CARGO_TARGET_DIR).toBeUndefined();
    expect(cargoArtifactPath('tools/example', ['release', 'example.exe'], 'D:\\a\\repo', env))
      .toBe('D:\\a\\repo\\tools\\example\\target\\release\\example.exe');
  });
});
