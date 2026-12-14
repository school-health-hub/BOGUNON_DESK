import {preparePrivateText,AiSafetyError} from './privacy.js';
/** Snapshot is Main-owned. General prose stays local; do not infer an enum from similar prose. */
export function localCandidate(snapshot:unknown){
 const checked=preparePrivateText(snapshot);
 const raw=(snapshot as {source:string}).source;

 for(const line of checked.candidate.split('\n')){
  if(!raw.split('\n').some(original=>original.trim()===line))throw new AiSafetyError('CHANGED','EVIDENCE_MISMATCH');
 }
 return checked;
}
