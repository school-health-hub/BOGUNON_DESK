import { expect, it, vi } from 'vitest';
import { DesktopSurfaceController } from '../main/desktop-surface-controller';

vi.mock('electron', () => ({
  app: {}, BrowserWindow: class {}, ipcMain: {}, screen: {}, session: {},
}));

it.each(['toolHandoff', 'settingsHandoff', 'quitting', 'idle'] as const)(
  'preserves the correct workspace visibility when Palette startup settles in %s',
  async disposition => {
    const hide = vi.fn();
    let signalReady!: () => void;
    const ready = new Promise<void>(resolve => { signalReady = resolve; });
    let quit = false;
    // Use the actual startup method with explicit ports and a controllable readiness barrier.
    const controller = Object.assign(Object.create(DesktopSurfaceController.prototype), {
      ports: { quitting: () => quit, workspace: { hide } },
      reconcile: async () => {},
      waitUntilReady: () => ready,
      toolHandoff: null,
      settingsHandoff: null,
    });
    const activation = controller.activatePalette();
    await Promise.resolve();
    if (disposition === 'toolHandoff' || disposition === 'settingsHandoff') {
      controller[disposition] = { displayId: 1 };
    }
    if (disposition === 'quitting') quit = true;
    signalReady();
    await activation;
    expect(hide).toHaveBeenCalledTimes(disposition === 'idle' ? 1 : 0);
  },
);
