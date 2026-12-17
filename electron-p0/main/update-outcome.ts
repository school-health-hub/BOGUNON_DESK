import type {UpdateOutcome} from '../update-protocol.js';

const recovery = new Set([
  'launch-failed','parent-timeout','parent-wait-failed','installer-open-failed',
  'installer-start-failed','installer-exit-failed','installer-observation-failed',
  'version-verification-failed','rejected-hash','restart-failed',
  'installer-timeout','duplicate-update',
]);
const pending = new Set(['armed','parent-wait','installer-open','installer-start','installer-running','version-verification']);

// Completion is tied to the actual running version. An interrupted receipt
// cannot establish either success or rollback.
export function updateOutcome(receipt:string, runningVersion:string):UpdateOutcome|undefined {
  if (receipt === 'installed:'+runningVersion) return 'completed';
  if (receipt.startsWith('installed:') || pending.has(receipt)) return 'uncertain';
  if (recovery.has(receipt)) return 'recovery';
  return undefined;
}
