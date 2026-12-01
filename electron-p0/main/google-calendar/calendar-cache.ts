import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, open, unlink } from 'node:fs/promises';
import { dirname, isAbsolute, join, parse } from 'node:path';
import type { AiCipher } from '../ai-vault.js';
import { replaceSettingsFile } from '../settings.js';
import { record } from './calendar-api.js';

const maxBytes = 2 * 1024 * 1024;
const maxEntries = 16;
const missing = (error: unknown) => error instanceof Error && 'code' in error && error.code === 'ENOENT';
type Entry = Readonly<{ key: string; loadedAt: string; data: readonly unknown[] }>;
const isEntry = (value: unknown): value is Entry =>
  typeof value === 'object' && value !== null &&
  'key' in value && typeof value.key === 'string' && value.key.length <= 1400 &&
  'loadedAt' in value && typeof value.loadedAt === 'string' && Number.isFinite(Date.parse(value.loadedAt)) &&
  'data' in value && Array.isArray(value.data) && value.data.length <= 2500;

function checkRows(entry: Entry, accountId: string) {
  for (const value of entry.data) {
    const row = record(value);
    if (entry.key === 'calendars') {
      if (typeof row.id !== 'string' || typeof row.title !== 'string' || typeof row.timeZone !== 'string' ||
          (row.accessRole !== 'reader' && row.accessRole !== 'writer' && row.accessRole !== 'owner')) {
        throw new Error('Invalid cached calendar');
      }
    } else {
      const timing = record(row.timing);
      if (row.source !== 'GOOGLE_CALENDAR' || row.accountId !== accountId ||
          typeof row.calendarId !== 'string' || typeof row.eventId !== 'string' || typeof row.title !== 'string' ||
          typeof row.timeZone !== 'string' || typeof timing.allDay !== 'boolean' ||
          typeof timing.start !== 'string' || typeof timing.endExclusive !== 'string' ||
          !Number.isFinite(Date.parse(timing.start)) || !(Date.parse(timing.endExclusive) > Date.parse(timing.start))) {
        throw new Error('Invalid cached calendar event');
      }
    }
  }
}

export class GoogleCalendarCache {
  private readonly directory: string;
  private tail = Promise.resolve();
  constructor(userData: string, private readonly cipher: AiCipher) {
    if (!isAbsolute(userData)) throw new Error('Calendar cache requires an absolute directory');
    this.directory = join(userData, 'work-data', 'google-calendar', 'cache');
  }

  private run<T>(action: () => Promise<T>) {
    const result = this.tail.then(() => {
      if (!this.cipher.available) throw new Error('Calendar secure storage unavailable');
      return action();
    });
    this.tail = result.then(() => undefined, () => undefined);
    return result;
  }

  private file(accountId: string) {
    return join(this.directory, createHash('sha256').update(accountId).digest('hex') + '.bin');
  }

  private async inspect(file: string) {
    for (let path = this.directory; path !== parse(path).root; path = dirname(path)) {
      try {
        const stat = await lstat(path);
        if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Unsafe calendar cache path');
      } catch (error) { if (!missing(error)) throw error; }
    }
    try {
      const stat = await lstat(file);
      if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size > maxBytes) {
        throw new Error('Unsafe calendar cache file');
      }
      return true;
    } catch (error) { if (missing(error)) return false; throw error; }
  }

  private async load(accountId: string): Promise<readonly Entry[]> {
    const file = this.file(accountId);
    if (!await this.inspect(file)) return [];
    const handle = await open(file, 'r');
    try {
      const bytes = Buffer.alloc(maxBytes + 1);
      const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
      if (bytesRead > maxBytes) throw new Error('Calendar cache size exceeded');
      const plain = this.cipher.decrypt(bytes.subarray(0, bytesRead));
      if (Buffer.byteLength(plain) > maxBytes) throw new Error('Calendar cache size exceeded');
      const snapshot: unknown = JSON.parse(plain);
      if (!snapshot || typeof snapshot !== 'object' || !('version' in snapshot) || snapshot.version !== 1 ||
          !('accountId' in snapshot) || snapshot.accountId !== accountId ||
          !('entries' in snapshot) || !Array.isArray(snapshot.entries) ||
          snapshot.entries.length > maxEntries || !snapshot.entries.every(isEntry)) {
        throw new Error('Calendar cache is unreadable');
      }
      for (const entry of snapshot.entries) checkRows(entry, accountId);
      return snapshot.entries;
    } finally { await handle.close(); }
  }

  read(accountId: string, key: string, signal: AbortSignal) {
    return this.run(async () => {
      signal.throwIfAborted();
      const value = (await this.load(accountId)).find(entry => entry.key === key);
      signal.throwIfAborted();
      return value;
    });
  }

  write(accountId: string, entry: Entry, signal: AbortSignal) {
    return this.run(async () => {
      signal.throwIfAborted();
      if (!isEntry(entry)) throw new Error('Invalid calendar cache entry');
      checkRows(entry, accountId);
      const entries = [entry, ...(await this.load(accountId)).filter(row => row.key !== entry.key)].slice(0, maxEntries);
      const plain = JSON.stringify({ version: 1, accountId, entries });
      if (Buffer.byteLength(plain) > maxBytes) throw new Error('Calendar cache size exceeded');
      const encrypted = this.cipher.encrypt(plain);
      if (encrypted.length > maxBytes) throw new Error('Calendar cache size exceeded');
      const file = this.file(accountId);
      const temp = join(this.directory, randomUUID() + '.tmp');
      await mkdir(this.directory, { recursive: true, mode: 0o700 });
      await this.inspect(file);
      const handle = await open(temp, 'wx', 0o600);
      try {
        try { await handle.writeFile(encrypted); await handle.sync(); }
        finally { await handle.close(); }
        signal.throwIfAborted();
        await replaceSettingsFile(temp, file);
      } catch (error) { await unlink(temp).catch(() => undefined); throw error; }
    });
  }

  remove(accountId: string) {
    return this.run(async () => {
      const file = this.file(accountId);
      if (await this.inspect(file)) await unlink(file);
    });
  }
}
