import { createServer } from 'node:http';
import { GoogleOAuthError, readAuthorizationCode } from './oauth.js';

type Callback = Readonly<{ kind: 'code'; code: string }> |
  Readonly<{ kind: 'denied' | 'timeout' | 'cancelled' | 'failed' }>;

export async function startGoogleLoopback(signal: AbortSignal, timeout = 180_000) {
  let state: string | undefined;
  let redirect: URL | undefined;
  let settled = false;
  let armed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let finish: (result: Callback) => void = () => {};
  const result = new Promise<Callback>(resolve => { finish = resolve; });
  const stop = (outcome: Callback) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
    server.close();
    server.closeAllConnections();
    finish(outcome);
  };
  const cancel = () => stop({ kind: 'cancelled' });
  const server = createServer({ headersTimeout: 5000, requestTimeout: 5000, maxHeaderSize: 8192 }, (req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Connection', 'close');
    let outcome: Callback | undefined;
    if (!settled && state && redirect && req.method === 'GET' && req.headers.host === redirect.host &&
        req.url?.startsWith('/?') && req.url.length <= 8192) {
      try {
        outcome = { kind: 'code', code: readAuthorizationCode(new URL(req.url, redirect), redirect, state) };
      } catch (error) {
        if (error instanceof GoogleOAuthError && error.code === 'denied') outcome = { kind: 'denied' };
      }
    }
    if (!outcome) {
      res.statusCode = 400;
      res.end('로그인 응답을 확인하지 못했습니다.');
      return;
    }
    state = undefined;
    const accepted = outcome;
    res.end('BOGUNON DESK로 돌아가세요.', () => stop(accepted));
  });
  signal.throwIfAborted();
  await new Promise<void>((resolve, reject) => {
    const failed = () => reject(new GoogleOAuthError('invalid-callback'));
    server.once('error', failed);
    server.listen(0, '127.0.0.1', () => {
      server.removeListener('error', failed);
      server.on('error', () => stop({ kind: 'failed' }));
      resolve();
    });
  });
  const address = server.address();
  if (!address || typeof address === 'string') {
    stop({ kind: 'failed' });
    throw new GoogleOAuthError('invalid-callback');
  }
  redirect = new URL('http://127.0.0.1:' + address.port + '/');
  if (signal.aborted) cancel();
  else {
    signal.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(() => stop({ kind: 'timeout' }), timeout);
    timer.unref();
  }
  return { redirect: new URL(redirect.href), result, arm: (expected: string) => {
    if (settled || armed || !/^[A-Za-z0-9_-]{43}$/.test(expected)) {
      throw new GoogleOAuthError('invalid-callback');
    }
    armed = true;
    state = expected;
  }, cancel };
}
