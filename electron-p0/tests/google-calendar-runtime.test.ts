import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { generateKeyPairSync, sign } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { startGoogleLoopback } from '../main/google-calendar/loopback.js';
import { createGoogleTransport } from '../main/google-calendar/network.js';
import { GoogleCalendarVault } from '../main/google-calendar/vault.js';
import { GoogleCalendarService } from '../main/google-calendar/service.js';
import { googleScopes } from '../main/google-calendar/oauth.js';
import * as settings from '../main/settings.js';

const fixture = { accountId: 'fixture', email: null, accessToken: 'synthetic-access',
  refreshToken: 'synthetic-refresh', expiresAt: 1000 };
const cipher = {
  available: true,
  encrypt: (value: string) => Buffer.from(Buffer.from(value).map(byte => byte ^ 0x5a)),
  decrypt: (bytes: Buffer) => Buffer.from(bytes.map(byte => byte ^ 0x5a)).toString('utf8'),
};

describe('Google Calendar authentication boundaries', () => {
  it('retains the original encrypted bytes if atomic replacement fails', async () => {
    const root = await mkdtemp(join(tmpdir(), 'desk-google-atomic-'));
    const directory = join(root, 'work-data', 'google-calendar');
    const file = join(directory, 'credentials.bin');
    const vault = new GoogleCalendarVault(root, cipher);
    const signal = new AbortController().signal;
    try {
      await vault.write(fixture, signal);
      const original = await readFile(file);
      const replace = vi.spyOn(settings, 'replaceSettingsFile')
        .mockRejectedValueOnce(new Error('synthetic atomic replacement failure'));
      try {
        await expect(vault.write({ ...fixture, accessToken: 'replacement' }, signal))
          .rejects.toMatchObject({ code: 'write-failed' });
        expect(replace).toHaveBeenCalledOnce();
        expect(await readFile(file)).toEqual(original);
        expect(await readdir(directory)).toEqual(['credentials.bin']);
        expect(await new GoogleCalendarVault(root, cipher).read()).toEqual(fixture);
      } finally { replace.mockRestore(); }
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it('ignores a delayed exchange after account switch and disconnect', async () => {
    const root = await mkdtemp(join(tmpdir(), 'desk-google-delayed-exchange-'));
    const vault = new GoogleCalendarVault(root, cipher);
    let exchangeStarted: () => void = () => {};
    let releaseExchange: (value: Response) => void = () => {};
    const started = new Promise<void>(resolve => { exchangeStarted = resolve; });
    const delayed = new Promise<Response>(resolve => { releaseExchange = resolve; });
    const send = vi.fn<typeof fetch>(() => { exchangeStarted(); return delayed; });
    let opens = 0;
    let switched: () => void = () => {};
    const secondOpened = new Promise<void>(resolve => { switched = resolve; });
    const service = new GoogleCalendarService(vault, {
      clientId: 'fixture', transport: createGoogleTransport(send, 'fixture'),
      openBrowser: async target => {
        if (++opens === 2) { switched(); return; }
        const parameters = new URL(target).searchParams;
        const callback = new URL(parameters.get('redirect_uri') ?? '');
        callback.searchParams.set('state', parameters.get('state') ?? '');
        callback.searchParams.set('code', 'synthetic');
        expect((await fetch(callback)).status).toBe(200);
      },
    });
    try {
      const first = service.connect();
      await started;
      const second = service.switchAccount();
      await secondOpened;
      expect(await service.disconnect()).toMatchObject({ phase: 'disconnected' });
      releaseExchange(Response.json({ access_token: 'late-fixture', token_type: 'Bearer',
        refresh_token: 'late-refresh', id_token: 'late-id', scope: googleScopes.join(' '), expires_in: 600 }));
      await Promise.all([first, second]);
      expect(send).toHaveBeenCalledTimes(1);
      expect(await vault.read()).toBeNull();
    } finally { service.dispose(); await rm(root, { recursive: true, force: true }); }
  });

  it('closes previous listeners when switching accounts and when disposing', async () => {
    const root = await mkdtemp(join(tmpdir(), 'desk-google-switch-'));
    const vault = new GoogleCalendarVault(root, cipher);
    const send = vi.fn<typeof fetch>();
    const addresses: URL[] = [];
    let notify: () => void = () => {};
    const next = () => new Promise<void>(resolve => { notify = resolve; });
    const service = new GoogleCalendarService(vault, {
      clientId: 'fixture', transport: createGoogleTransport(send, 'fixture'),
      openBrowser: async url => {
        const params = new URL(url).searchParams;
        const callback = new URL(params.get('redirect_uri') ?? '');
        callback.searchParams.set('state', params.get('state') ?? '');
        callback.searchParams.set('code', 'synthetic');
        addresses.push(callback);
        notify();
      },
    });
    try {
      const firstOpened = next();
      const first = service.connect();
      await firstOpened;
      const secondOpened = next();
      const second = service.switchAccount();
      await secondOpened;
      const [old, current] = addresses;
      if (!old || !current) throw new Error('Missing loopback fixture');
      await expect(fetch(old)).rejects.toThrow();
      service.dispose();
      await Promise.all([first, second]);
      await expect(fetch(current)).rejects.toThrow();
      expect(send).not.toHaveBeenCalled();
      expect(await vault.read()).toBeNull();
    } finally { service.dispose(); await rm(root, { recursive: true, force: true }); }
  });

  it('connects and restores a synthetic identity through loopback, exchange, and JWKS', async () => {
    const root = await mkdtemp(join(tmpdir(), 'desk-google-connect-'));
    const vault = new GoogleCalendarVault(root, cipher);
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    let nonce = '';
    let account = 0;
    const clientId = 'synthetic-client';
    const send = vi.fn<typeof fetch>(async (url, request) => {
      if (url === 'https://oauth2.googleapis.com/revoke') return new Response();
      if (url === 'https://www.googleapis.com/oauth2/v3/certs') {
        return Response.json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'fixture' }] });
      }
      expect(url).toBe('https://oauth2.googleapis.com/token');
      expect(request?.body).toBeInstanceOf(URLSearchParams);
      if (request?.body instanceof URLSearchParams && request.body.get('grant_type') === 'refresh_token') {
        return Response.json({ access_token: 'refreshed-fixture', token_type: 'Bearer', expires_in: 600 });
      }
      const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
      const input = encode({ alg: 'RS256', kid: 'fixture' }) + '.' + encode({
        iss: 'https://accounts.google.com', aud: clientId, nonce, sub: 'fixture-' + account,
        exp: Math.floor(Date.now() / 1000) + 60, email: `fixture-${account}@example.test`, email_verified: true,
      });
      return Response.json({ access_token: fixture.accessToken, refresh_token: fixture.refreshToken,
        token_type: 'Bearer', expires_in: 30, scope: googleScopes.join(' '),
        id_token: input + '.' + sign('RSA-SHA256', Buffer.from(input), privateKey).toString('base64url') });
    });
    const ports = { clientId, transport: createGoogleTransport(send, clientId), openBrowser: async (url: string) => {
      account++;
      const params = new URL(url).searchParams;
      nonce = params.get('nonce') ?? '';
      const callback = new URL(params.get('redirect_uri') ?? '');
      callback.searchParams.set('state', params.get('state') ?? '');
      callback.searchParams.set('code', 'synthetic-code');
      expect((await fetch(callback)).status).toBe(200);
    } };
    const service = new GoogleCalendarService(vault, ports);
    try {
      const protectedFiles = ['work-data/bogunon-account/session.bin', 'work-data/local-events/events.json',
        'work-data/local-events/events.backup.json', 'poc-settings/layout.json'];
      const originals = await Promise.all(protectedFiles.map(async (relative, index) => {
        const segments = relative.split('/');
        const file = join(root, ...segments);
        const contents = Buffer.from('synthetic protected file ' + index);
        await mkdir(join(root, ...segments.slice(0, -1)), { recursive: true });
        await writeFile(file, contents);
        return { file, contents };
      }));
      const verifyProtected = async () => {
        for (const { file, contents } of originals) expect(await readFile(file)).toEqual(contents);
      };
      const expected = { phase: 'connected', reason: null, email: 'fixture-1@example.test' };
      expect(await service.connect()).toEqual(expected);
      await verifyProtected();
      expect(await service.refreshStatus()).toEqual(expected);
      expect((await vault.read())?.accessToken).toBe('refreshed-fixture');
      await verifyProtected();
      const restored = new GoogleCalendarService(vault, ports);
      try { expect(await restored.status()).toEqual(expected); }
      finally { restored.dispose(); }
      expect(await service.switchAccount()).toMatchObject({ phase: 'connected', email: 'fixture-2@example.test' });
      await verifyProtected();
      expect(await service.disconnect()).toMatchObject({ phase: 'disconnected' });
      await verifyProtected();
    } finally { service.dispose(); await rm(root, { recursive: true, force: true }); }
  });

  it('rejects the wrong callback and accepts exactly one code without echoing it', async () => {
    const controller = new AbortController();
    const listener = await startGoogleLoopback(controller.signal);
    const state = 'a'.repeat(43);
    try {
      expect(listener.redirect.hostname).toBe('127.0.0.1');
      listener.arm(state);
      expect((await fetch(new URL('?state=wrong&code=synthetic', listener.redirect))).status).toBe(400);
      const response = await fetch(new URL('?state=' + state + '&code=synthetic', listener.redirect));
      expect(await response.text()).not.toContain('synthetic');
      expect(await listener.result).toEqual({ kind: 'code', code: 'synthetic' });
      expect(() => listener.arm(state)).toThrow();
    } finally { controller.abort(); }
  });

  it('settles cancelled and timed-out listeners', async () => {
    const controller = new AbortController();
    const listener = await startGoogleLoopback(controller.signal);
    controller.abort();
    expect(await listener.result).toEqual({ kind: 'cancelled' });
    const expired = await startGoogleLoopback(new AbortController().signal, 5);
    expect(await expired.result).toEqual({ kind: 'timeout' });
  });

  it('uses fixed endpoints and handles omitted rotated tokens and invalid grants', async () => {
    const send = vi.fn<typeof fetch>();
    send.mockResolvedValueOnce(Response.json({ access_token: 'synthetic', expires_in: 60, token_type: 'Bearer' }));
    send.mockResolvedValueOnce(Response.json({ error: 'invalid_grant' }, { status: 400 }));
    const transport = createGoogleTransport(send, 'fixture');
    const signal = new AbortController().signal;
    expect((await transport.refresh('fixture', signal)).refreshToken).toBeUndefined();
    expect(send.mock.calls[0]?.[0]).toBe('https://oauth2.googleapis.com/token');
    await expect(transport.refresh('fixture', signal)).rejects.toMatchObject({ code: 'invalid-grant' });
  });

  it('round-trips protected storage, preserves other stores and corrupt bytes', async () => {
    const root = await mkdtemp(join(tmpdir(), 'desk-google-calendar-'));
    const file = join(root, 'work-data', 'google-calendar', 'credentials.bin');
    const signal = new AbortController().signal;
    try {
      const vault = new GoogleCalendarVault(root, cipher);
      const otherFiles = ['bogunon-account/session.bin', 'local-events/events.json',
        'local-events/events.backup.json', 'settings.json'];
      for (const relative of otherFiles) {
        const parent = relative.split('/').slice(0, -1);
        await mkdir(join(root, 'work-data', ...parent), { recursive: true });
        await writeFile(join(root, 'work-data', relative), 'synthetic original');
      }
      await vault.write(fixture, signal);
      expect(await readFile(file, 'utf8')).not.toContain(fixture.accessToken);
      expect(await new GoogleCalendarVault(root, cipher).read()).toEqual(fixture);
      const unavailable = new GoogleCalendarService(vault);
      expect(await unavailable.connect()).toEqual({ phase: 'unavailable', reason: 'config', email: null });
      await writeFile(file, 'corrupt fixture');
      await expect(vault.write(fixture, signal)).rejects.toMatchObject({ code: 'unreadable' });
      expect(await readFile(file, 'utf8')).toBe('corrupt fixture');
      await vault.remove();
      expect(await vault.read()).toBeNull();
      for (const relative of otherFiles) expect(await readFile(join(root, 'work-data', relative), 'utf8'))
        .toBe('synthetic original');
      await expect(new GoogleCalendarVault(root, { ...cipher, available: false }).read())
        .rejects.toMatchObject({ code: 'unavailable' });
    } finally { await rm(root, { recursive: true, force: true }); }
  });

  it.each(['disconnect', 'switch'] as const)('discards a coalesced late refresh after %s', async mode => {
    const root = await mkdtemp(join(tmpdir(), 'desk-google-calendar-race-'));
    const vault = new GoogleCalendarVault(root, cipher);
    let release: (response: Response) => void = () => {};
    let requested: () => void = () => {};
    const started = new Promise<void>(resolve => { requested = resolve; });
    const response = new Promise<Response>(resolve => { release = resolve; });
    const send = vi.fn<typeof fetch>(input => {
      if (input === 'https://oauth2.googleapis.com/revoke') return Promise.resolve(new Response());
      requested();
      return response;
    });
    const service = new GoogleCalendarService(vault, { clientId: 'fixture',
      transport: createGoogleTransport(send, 'fixture'), openBrowser: vi.fn() });
    try {
      await service.status();
      service.dispose();
      await vault.write(fixture, new AbortController().signal);
      let browserOpened: () => void = () => {};
      const opened = new Promise<void>(resolve => { browserOpened = resolve; });
      const restored = new GoogleCalendarService(vault, { clientId: 'fixture',
        transport: createGoogleTransport(send, 'fixture'), openBrowser: async () => { browserOpened(); } });
      try {
        const first = restored.refreshStatus();
        await started;
        const second = restored.refreshStatus();
        const switching = mode === 'switch' ? restored.switchAccount() : undefined;
        if (switching) await opened;
        else expect(await restored.disconnect()).toEqual({ phase: 'disconnected', reason: null, email: null });
        release(Response.json({ access_token: 'late-fixture', token_type: 'Bearer', expires_in: 60 }));
        await Promise.all([first, second]);
        expect(send.mock.calls.filter(([input]) => input === 'https://oauth2.googleapis.com/token')).toHaveLength(1);
        if (switching) {
          expect(await vault.read()).toEqual(fixture);
          await restored.cancel();
          await switching;
        } else expect(await vault.read()).toBeNull();
      } finally { restored.dispose(); }
    } finally { service.dispose(); await rm(root, { recursive: true, force: true }); }
  });

  it('preserves the previous session on an aborted write and reports failed local removal', async () => {
    const root = await mkdtemp(join(tmpdir(), 'desk-google-vault-failure-'));
    const vault = new GoogleCalendarVault(root, cipher);
    const signal = new AbortController().signal;
    const send = vi.fn<typeof fetch>().mockRejectedValue(new Error('synthetic revoke failure'));
    const servicePorts = { clientId: 'fixture', transport: createGoogleTransport(send, 'fixture'),
      openBrowser: async () => undefined };
    try {
      await vault.write(fixture, signal);
      const cancelled = new AbortController();
      cancelled.abort();
      await expect(vault.write({ ...fixture, accountId: 'replacement' }, cancelled.signal))
        .rejects.toMatchObject({ code: 'write-failed' });
      expect(await vault.read()).toEqual(fixture);
      const service = new GoogleCalendarService(vault, servicePorts);
      await service.status();
      const removal = vi.spyOn(vault, 'remove').mockRejectedValueOnce(new Error('synthetic removal failure'));
      try {
        expect(await service.disconnect()).toMatchObject({ phase: 'error', reason: 'removal' });
        expect(await service.disconnect()).toEqual({ phase: 'disconnected', reason: 'revocation', email: null });
        const restored = new GoogleCalendarService(vault, servicePorts);
        try { expect(await restored.status()).toMatchObject({ phase: 'disconnected' }); }
        finally { restored.dispose(); }
      } finally { removal.mockRestore(); service.dispose(); }
    } finally { await rm(root, { recursive: true, force: true }); }
  });
});

it('requires reauthorization after a product OAuth client changes', async () => {
  const root = await mkdtemp(join(tmpdir(), 'desk-google-product-binding-'));
  const vault = new GoogleCalendarVault(root, cipher);
  const previous = '123456789-previousfixture.apps.googleusercontent.com';
  const current = '123456789-currentfixture.apps.googleusercontent.com';
  const send = vi.fn<typeof fetch>();
  try {
    await vault.write({ ...fixture, clientId: previous, expiresAt: Date.now() + 600_000 },
      new AbortController().signal);
    const service = new GoogleCalendarService(vault, {
      clientId: current, requireClientBinding: true, transport: createGoogleTransport(send, current),
      openBrowser: async () => undefined,
    });
    expect(await service.refreshStatus(true)).toEqual({
      phase: 'reauth-required', reason: 'client-changed', email: null,
    });
    expect(send).not.toHaveBeenCalled();
    expect((await vault.read())?.clientId).toBe(previous);
    service.dispose();
  } finally { await rm(root, { recursive: true, force: true }); }
});

it('retries account-scoped removal after restart without restoring Calendar access', async () => {
  const root = await mkdtemp(join(tmpdir(), 'desk-google-removal-retry-'));
  const vault = new GoogleCalendarVault(root, cipher);
  const caches = new Set([fixture.accountId, 'other-account']);
  const clear = vi.fn(async (accountId: string) => { caches.delete(accountId); })
    .mockRejectedValueOnce(new Error('synthetic cache removal failure'));
  const send = vi.fn<typeof fetch>().mockImplementation(async () => new Response(null, { status: 200 }));
  const ports = { clientId: 'fixture', transport: createGoogleTransport(send, 'fixture'),
    openBrowser: async () => undefined };
  try {
    await vault.write({ ...fixture, expiresAt: Date.now() + 600_000 }, new AbortController().signal);
    const first = new GoogleCalendarService(vault, ports, clear);
    try {
      expect(await first.disconnect()).toEqual({ phase: 'error', reason: 'removal', email: null });
    } finally { first.dispose(); }
    const restarted = new GoogleCalendarService(vault, ports, clear);
    try {
      expect(await restarted.status()).toMatchObject({ phase: 'error', reason: 'removal' });
      await expect(restarted.withCalendarCache(async () => true)).rejects.toThrow();
      expect(await restarted.connect()).toMatchObject({ reason: 'removal' });
      expect(await restarted.disconnect()).toEqual({ phase: 'disconnected', reason: null, email: null });
      expect(await vault.read()).toBeNull();
      expect([...caches]).toEqual(['other-account']);
      expect(clear.mock.calls).toEqual([[fixture.accountId], [fixture.accountId]]);
      expect(send.mock.calls.map(([url]) => url)).toEqual([
        'https://oauth2.googleapis.com/revoke', 'https://oauth2.googleapis.com/revoke',
      ]);
    } finally { restarted.dispose(); }
  } finally { await rm(root, { recursive: true, force: true }); }
});
