import { SettingsStore } from './settings.js';

import type { SudariClaim, SudariPreferences } from '../sudari-protocol.js';

const defaults: SudariPreferences = {
  enabled: false, hidden: false, height: 160, position: null, pausedUntil: 0,
};
const digest = /^[a-f0-9]{64}$/;
const object = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const range = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

export function validateSudariPreferences(value: unknown): SudariPreferences {
  if (!object(value) || Object.keys(value).sort().join(',') !== 'enabled,height,hidden,pausedUntil,position' ||
    typeof value.enabled !== 'boolean' || typeof value.hidden !== 'boolean' ||
    !range(value.height, 100, 240) || !Number.isInteger(value.height) ||
    !range(value.pausedUntil, 0, Number.MAX_SAFE_INTEGER)) throw Error('Invalid SUDARI preferences');
  const position = value.position;
  if (position !== null && (!object(position) || Object.keys(position).sort().join(',') !== 'x,y' ||
    !range(position.x, 0, 1) || !range(position.y, 0, 1))) throw Error('Invalid SUDARI position');
  return { enabled: value.enabled, hidden: value.hidden, height: value.height, position: position as SudariPreferences['position'], pausedUntil: value.pausedUntil };
}

type Document = { preferences: SudariPreferences; seen: [string, number][] };
function validate(value: unknown): Document {
  if (!object(value) || !Array.isArray(value.seen) || value.seen.length > 4096 ||
    value.seen.some(row => !Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' ||
      !digest.test(row[0]) || !range(row[1], 0, Number.MAX_SAFE_INTEGER))) throw Error('Invalid SUDARI settings');
  return { preferences: validateSudariPreferences(value.preferences), seen: value.seen as Document['seen'] };
}

export class SudariSettings {
  private store: SettingsStore<Document>;
  private document?: Promise<Document>;
  private queue = Promise.resolve();
  constructor(root: string) { this.store = new SettingsStore(root, 'sudari.json', validate, 512 * 1024); }

  private read() {
    return this.document ??= this.store.read().then(value => value ?? { preferences: defaults, seen: [] });
  }

  async preferences() { return (await this.read()).preferences; }

  private update<T>(change: (value: Document) => Promise<{ next: Document; result: T }> | { next: Document; result: T }) {
    const operation = this.queue.then(async () => {
      const previous = await this.read();
      const { next, result } = await change(previous);
      if (next !== previous) {
        await this.store.write(next);
        this.document = Promise.resolve(next);
      }
      return result;
    });
    this.queue = operation.then(() => {}, () => {});
    return operation;
  }

  save(input: unknown) {
    const preferences = validateSudariPreferences(input);
    return this.update(previous => ({ next: { ...previous, preferences }, result: preferences }));
  }

  claim(input: unknown, mayPresent: () => boolean | Promise<boolean>) {
    if (!Array.isArray(input) || input.length < 1 || input.length > 4096 ||
      input.some(key => typeof key !== 'string' || !digest.test(key))) throw Error('Invalid SUDARI notice keys');
    const keys = [...new Set(input as string[])];
    return this.update<SudariClaim>(async previous => {
      const now = Date.now();
      if (!previous.preferences.enabled || previous.preferences.hidden ||
        previous.preferences.pausedUntil > now) return { next: previous, result: 'suppressed' };
      const seen = previous.seen.filter(([, expiry]) => expiry > now);
      const existing = new Set(seen.map(([key]) => key));
      if (keys.every(key => existing.has(key))) return { next: previous, result: 'seen' };
      if (!await mayPresent()) return { next: previous, result: 'suppressed' };
      const fresh = keys.filter(key => !existing.has(key)).map((key): [string, number] => [key, now + 8 * 86400000]);
      return { next: { ...previous, seen: [...seen, ...fresh].slice(-4096) }, result: 'shown' };
    });
  }

  flush() { return this.queue; }
}
