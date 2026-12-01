import type { JsonWebKey } from 'node:crypto';

const endpoints = {
  token: 'https://oauth2.googleapis.com/token',
  revoke: 'https://oauth2.googleapis.com/revoke',
  keys: 'https://www.googleapis.com/oauth2/v3/certs',
} as const;

export class GoogleTransportError extends Error {
  constructor(readonly code: 'invalid-grant' | 'invalid-client' | 'invalid-request' | 'client-secret-required' |
    'unauthorized-client' | 'unsupported-grant-type' | 'invalid-scope' | 'network' | 'invalid-response',
    readonly httpStatus?: number) { super(code); }
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function createGoogleTransport(send: typeof fetch, clientId: string, clientSecret?: string) {
  async function request(endpoint: keyof typeof endpoints, input: URLSearchParams | undefined, signal: AbortSignal) {
    try {
      const response = await send(endpoints[endpoint], {
        method: input ? 'POST' : 'GET',
        ...(input ? { body: input } : {}),
        redirect: 'error',
        signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
      });
      const reader = response.body?.getReader();
      const parts: Uint8Array[] = [];
      let size = 0;
      if (reader) {
        try {
          for (;;) {
            const item = await reader.read();
            if (item.done) break;
            size += item.value.byteLength;
            if (size > 128 * 1024) {
              void reader.cancel().catch(() => undefined);
              throw new GoogleTransportError('invalid-response');
            }
            parts.push(item.value);
          }
        } finally { reader.releaseLock(); }
      }
      if (endpoint === 'revoke' && response.ok) return {};
      const value: unknown = JSON.parse(Buffer.concat(parts).toString('utf8'));
      if (!object(value)) throw new GoogleTransportError('invalid-response');
      if (!response.ok) {
        if (endpoint === 'token' && value.error === 'invalid_request') {
          const missingSecret = typeof value.error_description === 'string' &&
            /\b(?:missing(?: required parameter:)?\s+client_secret|client_secret\s+(?:is\s+)?(?:missing|required))\b/i
              .test(value.error_description);
          throw new GoogleTransportError(missingSecret ? 'client-secret-required' : 'invalid-request', response.status);
        }
        if (endpoint === 'token' && value.error === 'invalid_client') throw new GoogleTransportError('invalid-client', response.status);
        if (endpoint === 'token' && value.error === 'unauthorized_client') throw new GoogleTransportError('unauthorized-client', response.status);
        if (endpoint === 'token' && value.error === 'unsupported_grant_type') throw new GoogleTransportError('unsupported-grant-type', response.status);
        if (endpoint === 'token' && value.error === 'invalid_scope') throw new GoogleTransportError('invalid-scope', response.status);
        throw new GoogleTransportError(value.error === 'invalid_grant' ? 'invalid-grant' : 'network', response.status);
      }
      return value;
    } catch (error) {
      if (error instanceof GoogleTransportError) throw error;
      throw new GoogleTransportError('network');
    }
  }
  async function token(fields: Readonly<Record<string, string>>, signal: AbortSignal) {
    const value = await request('token', new URLSearchParams({ ...fields, client_id: clientId,
      ...(clientSecret ? { client_secret: clientSecret } : {}) }), signal);
    if (typeof value.access_token !== 'string' || !/^[!-~]{1,8192}$/.test(value.access_token) ||
        typeof value.token_type !== 'string' || value.token_type.toLowerCase() !== 'bearer' ||
        typeof value.expires_in !== 'number' || !Number.isSafeInteger(value.expires_in) ||
        value.expires_in <= 0 || value.expires_in > 86400 ||
        (value.refresh_token !== undefined && (typeof value.refresh_token !== 'string' ||
          !/^[!-~]{1,8192}$/.test(value.refresh_token)))) throw new GoogleTransportError('invalid-response');
    return { accessToken: value.access_token, refreshToken: value.refresh_token,
      expiresAt: Date.now() + value.expires_in * 1000,
      identityToken: typeof value.id_token === 'string' ? value.id_token : undefined,
      scope: typeof value.scope === 'string' ? value.scope : undefined };
  }
  return {
    exchange: (code: string, verifier: string, redirect: URL, signal: AbortSignal) => token({
      grant_type: 'authorization_code', code, code_verifier: verifier, redirect_uri: redirect.href,
    }, signal),
    refresh: (refreshToken: string, signal: AbortSignal) =>
      token({ grant_type: 'refresh_token', refresh_token: refreshToken }, signal),
    revoke: async (refreshToken: string, signal: AbortSignal) => {
      await request('revoke', new URLSearchParams({ token: refreshToken }), signal);
    },
    keys: async (signal: AbortSignal) => {
      const value = await request('keys', undefined, signal);
      if (!Array.isArray(value.keys) || value.keys.length > 32) throw new GoogleTransportError('invalid-response');
      const keys: (JsonWebKey & { kid: string })[] = [];
      for (const item of value.keys) {
        if (object(item) && item.kty === 'RSA' && typeof item.kid === 'string' &&
            typeof item.n === 'string' && typeof item.e === 'string' &&
            (item.alg === undefined || item.alg === 'RS256') && (item.use === undefined || item.use === 'sig')) {
          keys.push({ kid: item.kid, kty: 'RSA', n: item.n, e: item.e });
        }
      }
      if (!keys.length) throw new GoogleTransportError('invalid-response');
      return keys;
    },
  };
}
