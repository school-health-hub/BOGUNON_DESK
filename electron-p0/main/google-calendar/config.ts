import { lstat, open } from 'node:fs/promises';
import { join } from 'node:path';

const maxBytes = 2048;

export async function readQaDesktopClientSecret(path: string, clientId: string) {
  try {
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maxBytes) return undefined;
    const handle = await open(path, 'r');
    try {
      const buffer = Buffer.alloc(maxBytes + 1);
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
      if (bytesRead > maxBytes) return undefined;
      const data: unknown = JSON.parse(buffer.subarray(0, bytesRead).toString('utf8'));
      if (!data || typeof data !== 'object' || !('installed' in data)) return undefined;
      const client = data.installed;
      if (!client || typeof client !== 'object' || !('client_id' in client) || client.client_id !== clientId ||
          !('client_secret' in client) || typeof client.client_secret !== 'string' ||
          !/^[A-Za-z0-9_-]{12,256}$/.test(client.client_secret)) return undefined;
      return client.client_secret;
    } finally { await handle.close(); }
  } catch { return undefined; }
}

export async function readGoogleCalendarConfig(appRoot: string) {
  try {
    const path = join(appRoot, 'google-calendar-oauth.json');
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maxBytes) return undefined;
    const handle = await open(path, 'r');
    try {
      const buffer = Buffer.alloc(maxBytes + 1);
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
      if (bytesRead > maxBytes) return undefined;
      const value: unknown = JSON.parse(buffer.subarray(0, bytesRead).toString('utf8'));
      if (!value || typeof value !== 'object' ||
          Object.keys(value).sort().join(',') !== 'clientId,version' ||
          !('version' in value) || value.version !== 1 ||
          !('clientId' in value) || typeof value.clientId !== 'string' ||
          !/^[0-9]{3,24}-[a-z0-9]{8,100}\.apps\.googleusercontent\.com$/.test(value.clientId)) return undefined;
      return { clientId: value.clientId };
    } finally { await handle.close(); }
  } catch { return undefined; }
}

export const productOAuthFilename = 'google-calendar-product-oauth.json';
const desktopId = /^[0-9]{3,24}-[a-z0-9]{8,100}\.apps\.googleusercontent\.com$/;

export function parseProductOAuthConfig(value: unknown) {
  if (!value || typeof value !== 'object' ||
      Object.keys(value).sort().join(',') !== 'clientId,clientSecret,channel,version' ||
      !('version' in value) || value.version !== 1 ||
      !('channel' in value) || value.channel !== 'product' ||
      !('clientId' in value) || typeof value.clientId !== 'string' || !desktopId.test(value.clientId) ||
      !('clientSecret' in value) || typeof value.clientSecret !== 'string' ||
      !/^[A-Za-z0-9_-]{12,256}$/.test(value.clientSecret)) return undefined;
  return { version: 1, channel: 'product', clientId: value.clientId, clientSecret: value.clientSecret };
}

export async function readProductOAuthConfig(path: string) {
  try {
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maxBytes) return undefined;
    const handle = await open(path, 'r');
    try {
      const buffer = Buffer.alloc(maxBytes + 1);
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
      if (bytesRead > maxBytes) return undefined;
      return parseProductOAuthConfig(JSON.parse(buffer.subarray(0, bytesRead).toString('utf8')));
    } finally { await handle.close(); }
  } catch { return undefined; }
}
