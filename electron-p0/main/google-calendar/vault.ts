import { lstat, mkdir, open, unlink } from 'node:fs/promises';
import { dirname, isAbsolute, join, parse } from 'node:path';
import { randomUUID } from 'node:crypto';
import { replaceSettingsFile } from '../settings.js';
import type { AiCipher } from '../ai-vault.js';

export type GoogleSession = Readonly<{
  clientId?: string; pendingRemoval?: true; accountId: string; email: string | null; accessToken: string; refreshToken: string; expiresAt: number;
}>;

const limit = 64 * 1024;
const missing = (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT';

export class GoogleVaultError extends Error {
  constructor(readonly code: 'unavailable' | 'unreadable' | 'write-failed' | 'remove-failed') { super(code); }
}

function parseSession(input: unknown): GoogleSession {
  if (typeof input !== 'object' || input === null ||
      !['accessToken,accountId,email,expiresAt,refreshToken,version',
        'accessToken,accountId,clientId,email,expiresAt,refreshToken,version',
        'accessToken,accountId,email,expiresAt,pendingRemoval,refreshToken,version',
        'accessToken,accountId,clientId,email,expiresAt,pendingRemoval,refreshToken,version'].includes(Object.keys(input).sort().join(',')) ||
      ('pendingRemoval' in input && input.pendingRemoval !== true) ||
      ('clientId' in input && (typeof input.clientId !== 'string' ||
        !/^[0-9]{3,24}-[a-z0-9]{8,100}\.apps\.googleusercontent\.com$/.test(input.clientId))) ||
      !('version' in input) || input.version !== 1 ||
      !('accountId' in input) || typeof input.accountId !== 'string' || !/^[!-~]{1,255}$/.test(input.accountId) ||
      !('email' in input) || (input.email !== null && (typeof input.email !== 'string' || input.email.length > 320)) ||
      !('accessToken' in input) || typeof input.accessToken !== 'string' || !/^[!-~]{1,8192}$/.test(input.accessToken) ||
      !('refreshToken' in input) || typeof input.refreshToken !== 'string' || !/^[!-~]{1,8192}$/.test(input.refreshToken) ||
      !('expiresAt' in input) || typeof input.expiresAt !== 'number' ||
      !Number.isSafeInteger(input.expiresAt) || input.expiresAt <= 0) throw new GoogleVaultError('unreadable');
  const clientId = 'clientId' in input && typeof input.clientId === 'string' ? input.clientId : undefined;
  return { ...(clientId ? { clientId } : {}), accountId: input.accountId,
    ...('pendingRemoval' in input ? { pendingRemoval: true as const } : {}), email: input.email, accessToken: input.accessToken,
    refreshToken: input.refreshToken, expiresAt: input.expiresAt };
}

export class GoogleCalendarVault {
  private readonly directory: string;
  private readonly file: string;
  private tail = Promise.resolve();

  constructor(userData: string, private readonly cipher: AiCipher) {
    if (!isAbsolute(userData)) throw new GoogleVaultError('unavailable');
    this.directory = join(userData, 'work-data', 'google-calendar');
    this.file = join(this.directory, 'credentials.bin');
  }

  get available() { return this.cipher.available; }

  private enqueue<T>(work: () => Promise<T>): Promise<T> {
    const operation = this.tail.then(() => {
      if (!this.available) throw new GoogleVaultError('unavailable');
      return work();
    });
    this.tail = operation.then(() => undefined, () => undefined);
    return operation;
  }

  private async inspect() {
    for (let path = this.directory; path !== parse(path).root; path = dirname(path)) {
      try {
        const item = await lstat(path);
        if (!item.isDirectory() || item.isSymbolicLink()) throw new GoogleVaultError('unreadable');
      } catch (error) { if (!missing(error)) throw error; }
    }
    try {
      const item = await lstat(this.file);
      if (!item.isFile() || item.isSymbolicLink() || item.nlink !== 1 || item.size > limit) {
        throw new GoogleVaultError('unreadable');
      }
      return true;
    } catch (error) {
      if (missing(error)) return false;
      throw error;
    }
  }

  private async readCurrent() {
    try {
      if (!await this.inspect()) return null;
      const handle = await open(this.file, 'r');
      try {
        const buffer = Buffer.alloc(limit + 1);
        const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
        if (bytesRead > limit) throw new GoogleVaultError('unreadable');
        const plain = this.cipher.decrypt(buffer.subarray(0, bytesRead));
        if (Buffer.byteLength(plain) > limit) throw new GoogleVaultError('unreadable');
        return parseSession(JSON.parse(plain));
      } finally { await handle.close(); }
    } catch { throw new GoogleVaultError('unreadable'); }
  }

  read() { return this.enqueue(() => this.readCurrent()); }

  write(session: GoogleSession, signal: AbortSignal) {
    return this.enqueue(async () => {
      await this.readCurrent();
      const document = { ...session, version: 1 };
      parseSession(document);
      const temporary = join(this.directory, randomUUID() + '.tmp');
      let created = false;
      try {
        const bytes = this.cipher.encrypt(JSON.stringify(document));
        if (bytes.length > limit) throw new GoogleVaultError('write-failed');
        await mkdir(this.directory, { recursive: true, mode: 0o700 });
        await this.inspect();
        const handle = await open(temporary, 'wx', 0o600);
        created = true;
        try { await handle.writeFile(bytes); await handle.sync(); }
        finally { await handle.close(); }
        signal.throwIfAborted();
        await replaceSettingsFile(temporary, this.file);
      } catch {
        if (created) await unlink(temporary).catch(() => undefined);
        throw new GoogleVaultError('write-failed');
      }
    });
  }

  remove() {
    return this.enqueue(async () => {
      try { if (await this.inspect()) await unlink(this.file); }
      catch (error) { if (!missing(error)) throw new GoogleVaultError('remove-failed'); }
    });
  }

  flush() { return this.tail; }
}
