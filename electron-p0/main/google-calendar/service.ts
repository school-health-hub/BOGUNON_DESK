import type { GoogleCalendarBridge, GoogleCalendarStatus } from '../../google-calendar-protocol.js';
import { startGoogleLoopback } from './loopback.js';
import { createAuthorization, googleScopes, verifyGoogleIdentity } from './oauth.js';
import { GoogleTransportError } from './network.js';
import type { createGoogleTransport } from './network.js';
import { GoogleVaultError } from './vault.js';
import type { GoogleCalendarVault, GoogleSession } from './vault.js';

type Ports = Readonly<{
  clientId: string;
  requireClientBinding?: boolean;
  transport: ReturnType<typeof createGoogleTransport>;
  openBrowser: (url: string) => Promise<void>;
}>;
type Phase = GoogleCalendarStatus['phase'];
type Reason = GoogleCalendarStatus['reason'];

export class GoogleCalendarService implements GoogleCalendarBridge {
  private phase: Phase = 'disconnected';
  private reason: Reason = null;
  private session: GoogleSession | null = null;
  private operation: AbortController | undefined;
  private calendarRequests = new AbortController();
  private refreshing: Promise<GoogleCalendarStatus> | undefined;
  private disposed = false;
  private readonly initialized: Promise<void>;

  constructor(private readonly vault: GoogleCalendarVault, private readonly ports?: Ports,
    private readonly clearCache?: (accountId: string) => Promise<void>) {
    this.initialized = this.restore();
  }

  private async restore() {
    if (!this.vault.available) { this.set('unavailable', 'storage'); return; }
    if (!this.ports) { this.set('unavailable', 'config'); return; }
    try {
      const session = await this.vault.read();
      if (this.disposed) return;
      if (session?.pendingRemoval) { this.set('error', 'removal'); return; }
      if (session && !this.matchesClient(session)) { this.set('reauth-required', 'client-changed'); return; }
      this.session = session;
      if (session) this.set(session.expiresAt <= Date.now() ? 'reauth-required' : 'connected',
        session.expiresAt <= Date.now() ? 'expired' : null);
    } catch { if (!this.disposed) this.set('error', 'storage'); }
  }

  private matchesClient(session: GoogleSession) {
    return session.clientId ? session.clientId === this.ports?.clientId : !this.ports?.requireClientBinding;
  }

  private set(phase: Phase, reason: Reason = null) {
    this.phase = phase;
    this.reason = reason;
  }

  private snapshot(): GoogleCalendarStatus {
    return { phase: this.phase, reason: this.reason, email: this.session?.email ?? null };
  }

  private begin() {
    this.calendarRequests.abort();
    this.calendarRequests = new AbortController();
    this.operation?.abort();
    this.operation = new AbortController();
    return this.operation;
  }

  private current(operation: AbortController) {
    return !this.disposed && this.operation === operation && !operation.signal.aborted;
  }

  async status() { await this.initialized; return this.snapshot(); }

  connect() { return this.connectAccount(false); }

  private async connectAccount(replacePending: boolean) {
    await this.initialized;
    const ports = this.ports;
    if (!ports || !this.vault.available || this.disposed || (this.phase === 'connecting' && !replacePending) ||
        this.phase === 'disconnecting' || this.reason === 'removal' || (this.phase === 'refreshing' && !replacePending)) return this.snapshot();
    const prior = this.phase === 'connecting' || this.phase === 'refreshing'
      ? this.session ? (this.session.expiresAt > Date.now() ? 'connected' : 'reauth-required') : 'disconnected'
      : this.phase;
    const operation = this.begin();
    this.refreshing = undefined;
    const { signal } = operation;
    this.set('connecting');
    let stage: 'loopback' | 'exchange' | 'grant' | 'jwks' | 'identity' | 'storage' = 'loopback';
    try {
      const listener = await startGoogleLoopback(signal);
      const attempt = createAuthorization(ports.clientId, listener.redirect);
      listener.arm(attempt.state);
      await ports.openBrowser(attempt.url.href);
      const result = await listener.result;
      if (!this.current(operation)) return this.snapshot();
      if (result.kind !== 'code') {
        this.set(prior, result.kind === 'failed' ? 'oauth' : result.kind);
        return this.snapshot();
      }
      stage = 'exchange';
      const token = await ports.transport.exchange(result.code, attempt.verifier, listener.redirect, signal);
      if (!this.current(operation)) return this.snapshot();
      stage = 'grant';
      const granted = new Set(token.scope?.split(/\s+/));
      if (granted.has('https://www.googleapis.com/auth/userinfo.email')) granted.add('email');
      if (!token.identityToken || !token.refreshToken || !googleScopes.every(scope => granted.has(scope))) {
        throw new GoogleTransportError('invalid-response');
      }
      stage = 'jwks';
      const keys = await ports.transport.keys(signal);
      stage = 'identity';
      const identity = verifyGoogleIdentity(token.identityToken, {
        clientId: ports.clientId, nonce: attempt.nonce, nowSeconds: Math.floor(Date.now() / 1000),
      }, keys);
      if (!this.current(operation)) return this.snapshot();
      const next = { ...identity, accessToken: token.accessToken, refreshToken: token.refreshToken,
        expiresAt: token.expiresAt, ...(ports.requireClientBinding ? { clientId: ports.clientId } : {}) };
      stage = 'storage';
      await this.vault.write(next, signal);
      if (this.current(operation)) { this.session = next; this.set('connected'); }
    } catch (error) {
      if (this.current(operation)) {
        if (process.env.ELECTRON_P0_QA_PROFILE === '1') {
          console.warn('Google Calendar QA connection failed', stage,
            error instanceof GoogleTransportError ? error.code : 'failed',
            error instanceof GoogleTransportError ? error.httpStatus ?? 'no-http-status' : 'no-http-status');
        }
        this.set(prior === 'connected' ? prior : 'error', error instanceof GoogleVaultError ? 'storage' : 'oauth');
      }
    } finally { operation.abort(); }
    return this.snapshot();
  }

  async cancel() {
    await this.initialized;
    if (this.phase === 'connecting') {
      const cancellation = this.begin();
      try {
        const session = await this.vault.read();
        if (this.current(cancellation)) {
          if (session && !this.matchesClient(session)) {
            this.session = null;
            this.set('reauth-required', 'client-changed');
            return this.snapshot();
          }
          this.session = session;
          const expired = session && session.expiresAt <= Date.now();
          this.set(expired ? 'reauth-required' : session ? 'connected' : 'disconnected', 'cancelled');
        }
      } catch { if (this.current(cancellation)) this.set('error', 'storage'); }
    }
    return this.snapshot();
  }

  reconnect() { return this.connect(); }
  switchAccount() { return this.connectAccount(true); }

  async refreshStatus(force = false) {
    await this.initialized;
    if (this.refreshing) return this.refreshing;
    const session = this.session;
    const ports = this.ports;
    if (!ports || !session || this.disposed ||
        (this.phase !== 'connected' && !(this.phase === 'reauth-required' && this.reason === 'expired')) ||
        (!force && session.expiresAt - Date.now() > 60_000)) return this.snapshot();
    const operation = this.begin();
    this.set('refreshing');
    const refresh: Promise<GoogleCalendarStatus> = (async () => {
      try {
        const token = await ports.transport.refresh(session.refreshToken, operation.signal);
        if (!this.current(operation)) return this.snapshot();
        const next = { ...session, accessToken: token.accessToken, expiresAt: token.expiresAt,
          refreshToken: token.refreshToken ?? session.refreshToken };
        await this.vault.write(next, operation.signal);
        if (this.current(operation)) { this.session = next; this.set('connected'); }
      } catch (error) {
        if (this.current(operation)) {
          if (error instanceof GoogleTransportError && error.code === 'invalid-grant') {
            this.set('reauth-required', 'revoked');
          } else this.set('connected', error instanceof GoogleVaultError ? 'storage' : 'oauth');
        }
      }
      return this.snapshot();
    })().finally(() => {
      if (this.refreshing === refresh) this.refreshing = undefined;
      operation.abort();
    });
    this.refreshing = refresh;
    return refresh;
  }

  async disconnect() {
    await this.initialized;
    if (this.disposed || !this.ports || this.phase === 'disconnecting') return this.snapshot();
    const operation = this.begin();
    this.set('disconnecting');
    let reason: Reason = null;
    try {
      this.session = null;
      const persisted = await this.vault.read();
      const token = persisted && this.matchesClient(persisted) ? persisted.refreshToken : undefined;
      if (persisted && !persisted.pendingRemoval) {
        // Preserve the account for cleanup on retry, while preventing session restoration.
        await this.vault.write({ ...persisted, pendingRemoval: true }, operation.signal);
      }
      if (token) {
        try { await this.ports.transport.revoke(token, operation.signal); }
        catch { reason = 'revocation'; }
      }
      if (persisted) await this.clearCache?.(persisted.accountId);
      await this.vault.remove();
      if (this.current(operation)) this.set('disconnected', reason);
    } catch { if (this.current(operation)) this.set('error', 'removal'); }
    finally { operation.abort(); }
    return this.snapshot();
  }

  dispose() {
    this.disposed = true;
    this.calendarRequests.abort();
    this.operation?.abort();
  }

  async withCalendarSession<T>(action: (accountId: string, token: string, signal: AbortSignal) => Promise<T>) {
    await this.refreshStatus();
    const session = this.session;
    if (!this.ports || this.disposed || this.phase !== 'connected' || !session ||
        session.expiresAt <= Date.now()) throw new Error('Google Calendar authentication required');
    const { signal } = this.calendarRequests;
    const result = await action(session.accountId, session.accessToken, signal);
    signal.throwIfAborted();
    return result;
  }

  async refreshCalendarAuthorization(accountId: string) {
    if (this.session?.accountId !== accountId || this.disposed ||
        (this.phase !== 'connected' && this.phase !== 'refreshing')) return false;
    const status = await this.refreshStatus(true);
    return status.phase === 'connected' && status.reason === null && this.session?.accountId === accountId;
  }

  async withCalendarCache<T>(action: (accountId: string, signal: AbortSignal) => Promise<T>) {
    await this.initialized;
    const session = this.session;
    if (!this.ports || !session || this.disposed ||
        (this.phase !== 'connected' && !(this.phase === 'reauth-required' && this.reason === 'expired'))) {
      throw new Error('Google Calendar authentication required');
    }
    const { signal } = this.calendarRequests;
    const reply = await action(session.accountId, signal);
    signal.throwIfAborted();
    return reply;
  }
}
