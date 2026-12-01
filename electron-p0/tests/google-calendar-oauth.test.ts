import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createAuthorization, readAuthorizationCode, verifyGoogleIdentity } from '../main/google-calendar/oauth.js';

const redirect = new URL('http://127.0.0.1:12345/callback');

describe('Google Calendar OAuth primitives', () => {
  it('binds S256 to an independent verifier and keeps it out of the URL', () => {
    const first = createAuthorization('synthetic-client', redirect);
    const second = createAuthorization('synthetic-client', redirect);
    expect(first.url.searchParams.get('code_challenge')).toBe(
      createHash('sha256').update(first.verifier).digest('base64url'),
    );
    expect(first.url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(first.url.href).not.toContain(first.verifier);
    expect(second.verifier).not.toBe(first.verifier);
    expect(second.state).not.toBe(first.state);
    expect(second.nonce).not.toBe(first.nonce);
  });

  it('validates the callback address, state and response shape', () => {
    const callback = (query: string) => new URL(query, redirect);
    expect(readAuthorizationCode(callback('?state=expected&code=synthetic'), redirect, 'expected')).toBe('synthetic');
    for (const query of ['?state=wrong&code=synthetic', '?state=expected&state=expected&code=synthetic',
      '/wrong?state=expected&code=synthetic', '?state=expected&code=synthetic&error=access_denied']) {
      expect(() => readAuthorizationCode(callback(query), redirect, 'expected')).toThrow('invalid-callback');
    }
    expect(() => readAuthorizationCode(callback('?state=expected&error=access_denied'), redirect, 'expected')).toThrow('denied');
  });

  it('requires a valid RSA signature and all identity claims', () => {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const keys = [{ ...publicKey.export({ format: 'jwk' }), kid: 'synthetic' }];
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const claims = { iss: 'https://accounts.google.com', aud: 'synthetic-client', nonce: 'expected',
      exp: 1001, sub: 'synthetic-subject', email: 'fixture@example.test', email_verified: true };
    const token = (overrides: Partial<typeof claims> = {}) => {
      const payload = encode({ alg: 'RS256', kid: 'synthetic' }) + '.' + encode({ ...claims, ...overrides });
      return payload + '.' + sign('RSA-SHA256', Buffer.from(payload), privateKey).toString('base64url');
    };
    const expected = { clientId: 'synthetic-client', nonce: 'expected', nowSeconds: 1000 };
    expect(verifyGoogleIdentity(token(), expected, keys)).toEqual({
      accountId: claims.sub, email: claims.email,
    });
    for (const override of [{ iss: 'wrong' }, { aud: 'wrong' }, { nonce: 'wrong' }, { exp: 1000 }]) {
      expect(() => verifyGoogleIdentity(token(override), expected, keys)).toThrow('invalid-identity');
    }
    expect(() => verifyGoogleIdentity(token().replace(/\.[^.]+$/, '.AAAA'), expected, keys)).toThrow('invalid-identity');
  });
});
