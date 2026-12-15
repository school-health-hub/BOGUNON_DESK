import {createHash} from 'node:crypto';
import type {AiSafetyAuthority,SafetyConnection,SafetyOwner} from './ai-safety/authority.js';
import {AiSafetyError} from './ai-safety/privacy.js';

type ChatConnection=SafetyConnection&{provider:'chatgpt';accountId:string};

export type SudariPlanApproval=Readonly<{
  requestId:string;
  accountId:string;
  generation:number;
  model:string;
  method:'POST';
  url:string;
  body:string;
  bodySha256:string;
  expiresAtMs:number;
}>;

/** Main-only seam. The beta.22-derived runtime has no caller while LEGACY_BLOCKED is active. */
export async function withSudariChatGptApproval<T>(
  authority:AiSafetyAuthority, owner:SafetyOwner, current:()=>ChatConnection,
  prompt:string, signal:AbortSignal,
  send:(approval:SudariPlanApproval,signal:AbortSignal)=>Promise<T>,
):Promise<T>{
  if(signal.aborted)throw new AiSafetyError('CANCELLED');
  const connection=current();
  if(!/^[a-f0-9]{64}$/.test(connection.accountId)||!Number.isSafeInteger(connection.accountScope)||connection.accountScope<0)
    throw new AiSafetyError('CHANGED','ACCOUNT_CHANGED');
  const envelope={url:'https://api.openai.com/v1/responses',body:JSON.stringify({
    model:connection.model,input:[{role:'user',content:prompt}],store:false,stream:true,
  })};
  const view=authority.prepareOperation(owner,connection,'assist.text',prompt,envelope,true);
  const cancel=()=>authority.cancel(owner);
  signal.addEventListener('abort',cancel,{once:true});
  try{
    const request=authority.request(owner,view.requestId,current());
    const execution=AbortSignal.any([signal,request.signal]);
    if(execution.aborted)throw new AiSafetyError('CANCELLED');
    authority.consume(owner,view.requestId,current(),envelope);
    const result=await send(Object.freeze({
      requestId:view.requestId,accountId:connection.accountId,generation:connection.accountScope,model:connection.model,
      method:'POST',...envelope,bodySha256:createHash('sha256').update(envelope.body).digest('hex'),expiresAtMs:view.expiresAt,
    }),execution);
    if(execution.aborted)throw new AiSafetyError('CANCELLED');
    const latest=current();
    if(latest.accountId!==connection.accountId||latest.accountScope!==connection.accountScope||latest.model!==connection.model||latest.provider!==connection.provider)
      throw new AiSafetyError('CHANGED','ACCOUNT_CHANGED');
    return result;
  }finally{
    signal.removeEventListener('abort',cancel);
    authority.finish(owner,view.requestId);
  }
}
