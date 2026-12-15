import {createHash} from 'node:crypto';
import {lstatSync, readFileSync, realpathSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {ChatGptError} from './chatgpt-process.js';
import type {SudariPlanApproval} from './sudari-chatgpt-approval.js';

export type ChatGptNativePort = {
  generate(approval: SudariPlanApproval, generation: number, model: string, signal: AbortSignal): Promise<string>;
};

export type ChatGptNativeBinding = {
  isSynthetic(): boolean;
  generateApproved(root: string, approval: string, generation: number, model: string): Promise<string>;
  cancelApproved(requestId: string): void;
};

export function bindChatGptNative(binding: ChatGptNativeBinding, credentialRoot: string): ChatGptNativePort {
  return {
    async generate(approval, generation, model, signal) {
      if (signal.aborted) throw new ChatGptError('cancelled');
      const cancel = () => binding.cancelApproved(approval.requestId);
      signal.addEventListener('abort', cancel, {once: true});
      try {
        const text = await binding.generateApproved(credentialRoot, JSON.stringify(approval), generation, model);
        if (signal.aborted) throw new ChatGptError('cancelled');
        return text;
      } catch (error) {
        const code = error instanceof Error ? error.message : '';
        if (signal.aborted || code === 'cancelled') throw new ChatGptError('cancelled');
        if (['reauthenticationRequired','permissionDenied','usageLimitExceeded','usageUnavailable','invalidResponse','notConnected'].includes(code)) {
          throw new ChatGptError(code === 'notConnected' ? 'notConfigured' : code);
        }
        throw new ChatGptError('connection');
      } finally {
        signal.removeEventListener('abort', cancel);
      }
    },
  };
}

/** Only Main can resolve the addon. Missing or unusable development resources leave the provider held. */
export function loadChatGptNative(resourceRoot: string, credentialRoot: string, expectedSha256: string): ChatGptNativePort | null {
  if (process.platform !== 'win32' || process.arch !== 'x64' || !/^[a-f0-9]{64}$/.test(expectedSha256)) return null;
  try {
    const folder = join(realpathSync(resourceRoot), 'chatgpt-main');
    const filename = join(folder, 'chatgpt_main.node');
    if (realpathSync(folder) !== resolve(folder) || realpathSync(filename) !== resolve(filename)
        || !lstatSync(filename).isFile()
        || createHash('sha256').update(readFileSync(filename)).digest('hex') !== expectedSha256) return null;
    const binding = createRequire(import.meta.url)(filename) as ChatGptNativeBinding;
    if (binding.isSynthetic() || typeof binding.generateApproved !== 'function' || typeof binding.cancelApproved !== 'function') return null;
    return bindChatGptNative(binding, credentialRoot);
  } catch {
    return null;
  }
}
