import type {ChatGptStatus} from '../chatgpt-protocol.js';
import type {AiStatus} from '../protocol.js';
import type {SudariProviderState} from '../low-writer-protocol.js';
import {AiSafetyError} from './ai-safety/privacy.js';

export type SudariChatState=Pick<ChatGptStatus,'phase'|'accountId'|'planUsageEnabled'|'models'|'model'|'busy'>;
type ApiConnection=Pick<AiStatus,'connected'|'provider'|'model'|'busy'>;

export function sudariProviderStates(api:ApiConnection,chat:SudariChatState,nativeAvailable=false):readonly SudariProviderState[]{
  const signedIn=Boolean(chat.accountId);
  const model=chat.models.some(candidate=>candidate.id===chat.model)?chat.model:null;
  const plan=chat.planUsageEnabled?'granted':signedIn&&chat.phase==='permission-required'?'not-granted':'unknown';
  let auth:SudariProviderState['auth']=signedIn?'authenticated':'disconnected';
  let reason:SudariProviderState['reason']=signedIn?'LEGACY_BLOCKED':'NOT_CONNECTED';
  if(chat.phase==='authenticating'){auth='connecting';reason='CONNECTING';}
  if(chat.phase==='reauthentication-required'){auth='expired';reason='AUTH_EXPIRED';}
  if(chat.phase==='usage-limit')reason='USAGE_LIMIT';
  if(chat.phase==='temporary-error'){auth='error';reason='CONNECTION_ERROR';}
  if(chat.busy&&auth==='authenticated'&&reason==='LEGACY_BLOCKED')reason='BUSY';
  if(nativeAvailable&&auth==='authenticated'&&!chat.busy){
    if(chat.phase==='permission-required')reason='PLAN_REQUIRED';
    if(chat.phase==='ready'&&plan==='granted')reason=model?null:'MODEL_REQUIRED';
  }
  const account:SudariProviderState={id:'chatgpt',auth,plan,model,execution:reason===null?'ready':reason==='LEGACY_BLOCKED'?'blocked':'unavailable',reason};
  const apiStates=(['openai','gemini'] as const).map((id):SudariProviderState=>{
    const connected=api.connected&&api.provider===id;
    const reason=connected?api.busy?'BUSY':api.model?null:'MODEL_REQUIRED':'NOT_CONNECTED';
    return {id,auth:connected?'authenticated':'disconnected',plan:'not-applicable',model:connected?api.model:null,execution:reason?'unavailable':'ready',reason};
  });
  return [account,...apiStates];
}

export function assertSudariProvider(provider:unknown,api:ApiConnection):void{
  if(provider==='chatgpt')throw new AiSafetyError('CHANGED','LEGACY_BLOCKED');
  if(provider!=='openai'&&provider!=='gemini')throw new AiSafetyError('UNINSPECTABLE');
  if(!api.connected||api.provider!==provider||!api.model)throw new AiSafetyError('CHANGED','PROVIDER_CHANGED');
}
