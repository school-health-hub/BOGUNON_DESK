import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { parseProductOAuthConfig, readGoogleCalendarConfig, readProductOAuthConfig } from '../main/google-calendar/config.js';

it('loads only the fixed versioned Desktop client file and fails closed on invalid input', async () => {
  const root = await mkdtemp(join(tmpdir(), 'desk-google-config-'));
  const file = join(root, 'google-calendar-oauth.json');
  const clientId = ['123456789', 'syntheticdesktop'].join('-') + '.apps.googleusercontent.com';
  try {
    expect(await readGoogleCalendarConfig(root)).toBeUndefined();
    await writeFile(file, JSON.stringify({ version: 1, clientId }));
    expect(await readGoogleCalendarConfig(root)).toEqual({ clientId });
    for (const input of [{ version: 2, clientId }, { version: 1, clientId, mock: true },
      { version: 1, clientId, accessToken: 'fixture' }, { version: 1, clientId: 'invalid' }]) {
      await writeFile(file, JSON.stringify(input));
      expect(await readGoogleCalendarConfig(root)).toBeUndefined();
    }
    await writeFile(file, '{malformed');
    expect(await readGoogleCalendarConfig(root)).toBeUndefined();
    await writeFile(file, ' '.repeat(2049));
    expect(await readGoogleCalendarConfig(root)).toBeUndefined();
  } finally { await rm(root, { recursive: true, force: true }); }
});

it('loads the release-only config and rejects QA schemas and extra credentials', async () => {
  const root = await mkdtemp(join(tmpdir(), 'desk-google-product-config-'));
  const file = join(root, 'product.json');
  const config = { version: 1, channel: 'product', clientId: '123456789-desktopfixture.apps.googleusercontent.com',
    clientSecret: 'ReleaseFixture_NotReal' };
  try {
    expect(await readProductOAuthConfig(file)).toBeUndefined();
    await writeFile(file, JSON.stringify(config));
    expect(await readProductOAuthConfig(file)).toEqual(config);
    expect(parseProductOAuthConfig({ version: 1, clientId: config.clientId })).toBeUndefined();
    expect(parseProductOAuthConfig({ installed: { client_id: config.clientId, client_secret: config.clientSecret } })).toBeUndefined();
    expect(parseProductOAuthConfig({ ...config, channel: 'qa' })).toBeUndefined();
    expect(parseProductOAuthConfig({ ...config, refreshToken: 'fixture-value' })).toBeUndefined();
  } finally { await rm(root, { recursive: true, force: true }); }
});
