import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GoogleCalendarCache } from '../main/google-calendar/calendar-cache.js';

it('isolates encrypted accounts and preserves corrupt files and cancelled writes', async () => {
  const root = await mkdtemp(join(tmpdir(), 'desk-calendar-cache-'));
  const cipher = {
    available: true,
    encrypt: (value: string) => Buffer.from(Buffer.from(value).map(byte => byte ^ 42)),
    decrypt: (value: Buffer) => Buffer.from(value.map(byte => byte ^ 42)).toString('utf8'),
  };
  try {
    const cache = new GoogleCalendarCache(root, cipher);
    const signal = new AbortController().signal;
    const entry = { key: 'calendars', loadedAt: '2026-11-30T00:00:00Z', data: [
      { id: 'work', title: 'Synthetic calendar', timeZone: 'Asia/Seoul', accessRole: 'reader' },
    ] };
    await cache.write('a', entry, signal);
    const restored = new GoogleCalendarCache(root, cipher);
    expect(await restored.read('a', 'calendars', signal)).toEqual(entry);
    expect(await restored.read('b', 'calendars', signal)).toBeUndefined();
    const directory = join(root, 'work-data', 'google-calendar', 'cache');
    const [name] = await readdir(directory);
    if (!name) throw new Error('Missing encrypted fixture');
    const file = join(directory, name);
    const bytes = await readFile(file);
    expect(bytes.includes(Buffer.from('Synthetic calendar'))).toBe(false);
    await expect(cache.write('a', entry, AbortSignal.abort())).rejects.toThrow();
    expect(await readFile(file)).toEqual(bytes);
    const corrupt = Buffer.from('invalid cipher fixture');
    await writeFile(file, corrupt);
    await expect(restored.read('a', 'calendars', signal)).rejects.toThrow();
    await expect(cache.write('a', entry, signal)).rejects.toThrow();
    expect(await readFile(file)).toEqual(corrupt);
  } finally { await rm(root, { recursive: true, force: true }); }
});
