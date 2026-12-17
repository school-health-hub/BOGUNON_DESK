import { createHash, createPublicKey, randomBytes, verify } from 'node:crypto';
import type { JsonWebKey } from 'node:crypto';

export const googleScopes = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
  'https://www.googleapis.com/auth/calendar.events',
] as const;

export class GoogleOAuthError extends Error {
  constructor(readonly code: 'invalid-identity' | 'invalid-callback' | 'denied') {
    super(code);
  }
}

export function createAuthorization(clientId: string, redirect: URL) {
  const verifier = randomBytes(32).toString('base64url');
  const state = randomBytes(32).toString('base64url');
  const nonce = randomBytes(32).toString('base64url');
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirect.href,
    response_type: 'code',
    scope: googleScopes.join(' '),
    access_type: 'offline',
    prompt: 'select_account consent',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    state,
    nonce,
  }).toString();
  return { url, verifier, state, nonce };
}

export function readAuthorizationCode(callback: URL, redirect: URL, state: string): string {
  const params = callback.searchParams;
  if (callback.origin !== redirect.origin || callback.pathname !== redirect.pathname ||
      params.getAll('state').length !== 1 || params.get('state') !== state ||
      params.getAll('error').length > 1 || params.getAll('code').length > 1) {
    throw new GoogleOAuthError('invalid-callback');
  }
  if (params.get('error') === 'access_denied' && !params.has('code')) {
    throw new GoogleOAuthError('denied');
  }
  const code = params.get('code');
  if (params.has('error') || !code || !/^[!-~]{1,4096}$/.test(code)) {
    throw new GoogleOAuthError('invalid-callback');
  }
  return code;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function verifyGoogleIdentity(
  token: string,
  expected: Readonly<{ clientId: string; nonce: string; nowSeconds: number }>,
  keys: readonly (JsonWebKey & Readonly<{ kid: string }>)[],
) {
  try {
    const parts = token.split('.');
    const [headerText, claimsText, signature] = parts;
    if (token.length > 16384 || parts.length !== 3 || !headerText || !claimsText || !signature ||
        !parts.every(part => /^[A-Za-z0-9_-]+$/.test(part))) throw new GoogleOAuthError('invalid-identity');
    const header: unknown = JSON.parse(Buffer.from(headerText, 'base64url').toString('utf8'));
    const claims: unknown = JSON.parse(Buffer.from(claimsText, 'base64url').toString('utf8'));
    if (!isObject(header) || header.alg !== 'RS256' || typeof header.kid !== 'string' ||
        header.crit !== undefined || !isObject(claims)) throw new GoogleOAuthError('invalid-identity');
    const key = keys.find(candidate => candidate.kid === header.kid && candidate.kty === 'RSA');
    if (!key || !verify('RSA-SHA256', Buffer.from(`${headerText}.${claimsText}`),
      createPublicKey({ key, format: 'jwk' }), Buffer.from(signature, 'base64url'))) {
      throw new GoogleOAuthError('invalid-identity');
    }
    if ((claims.iss !== 'https://accounts.google.com' && claims.iss !== 'accounts.google.com') ||
        claims.aud !== expected.clientId || (claims.azp !== undefined && claims.azp !== expected.clientId) ||
        typeof claims.exp !== 'number' || !Number.isSafeInteger(claims.exp) || claims.exp <= expected.nowSeconds ||
        claims.nonce !== expected.nonce || typeof claims.sub !== 'string' ||
        !/^[!-~]{1,255}$/.test(claims.sub)) throw new GoogleOAuthError('invalid-identity');
    return {
      accountId: claims.sub,
      email: claims.email_verified === true && typeof claims.email === 'string' ? claims.email : null,
    };
  } catch {
    throw new GoogleOAuthError('invalid-identity');
  }
}
