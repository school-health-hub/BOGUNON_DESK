import { expect, it, vi } from 'vitest';
import { registerGoogleCalendarIpc, registerGoogleCalendarPrivacyIpc } from '../main/google-calendar/ipc.js';
import { googleCalendarMethods } from '../google-calendar-protocol.js';
import type { GoogleCalendarBridge, GoogleCalendarStatus } from '../google-calendar-protocol.js';

const { handlers } = vi.hoisted(() => ({
  handlers: new Map<string, (event: unknown, ...args: unknown[]) => unknown>(),
}));
vi.mock('electron', () => ({ ipcMain: {
  handle: (channel: string, handler: (event: unknown, ...args: unknown[]) => unknown) =>
    handlers.set(channel, handler),
  removeHandler: (channel: string) => handlers.delete(channel),
} }));

it('registers only purpose-specific zero-argument channels and cleans them up', async () => {
  const status: GoogleCalendarStatus = { phase: 'connected', reason: null, email: 'fixture@example.test' };
  const action = vi.fn(async () => status);
  const service: GoogleCalendarBridge = { status: action, connect: action, cancel: action,
    disconnect: action, reconnect: action, switchAccount: action, refreshStatus: action };
  const mainFrame = {};
  let url = 'file:///fixture';
  const contents = { mainFrame, getURL: () => url };
  const allowed = { sender: contents, senderFrame: mainFrame };
  const unregister = registerGoogleCalendarIpc(contents, url, service);
  try {
    expect([...handlers.keys()]).toEqual(googleCalendarMethods.map(method => 'p2:google-calendar:' + method));
    for (const handler of handlers.values()) {
      expect(() => handler({})).toThrow('허용되지 않은');
      expect(() => handler({ ...allowed, senderFrame: {} })).toThrow('허용되지 않은');
      url = 'file:///other';
      expect(() => handler(allowed)).toThrow('허용되지 않은');
      url = 'file:///fixture';
      expect(() => handler(allowed, { url: 'https://example.test' })).toThrow('잘못된');
      expect(await handler(allowed)).toEqual(status);
    }
    expect(action).toHaveBeenCalledTimes(7);
    for (const call of action.mock.calls) expect(call).toEqual([]);
  } finally { unregister(); }
  expect(handlers.size).toBe(0);
});

it('opens only the fixed privacy URL for an authorized zero-argument caller', async () => {
  const allowed = {};
  const authorize = vi.fn((event: unknown) => { if (event !== allowed) throw Error('denied'); });
  const open = vi.fn(async (_url: string) => {});
  const unregister = registerGoogleCalendarPrivacyIpc(authorize, open);
  try {
    const handler = handlers.get('p2:google-calendar:open-privacy')!;
    expect(() => handler({})).toThrow('허용되지 않은');
    expect(() => handler(allowed, 'https://example.test')).toThrow('잘못된');
    expect(open).not.toHaveBeenCalled();
    await handler(allowed);
    expect(open).toHaveBeenCalledExactlyOnceWith('https://bogunon-desk-web.vercel.app/privacy');
  } finally { unregister(); }
  expect(handlers.has('p2:google-calendar:open-privacy')).toBe(false);
});
