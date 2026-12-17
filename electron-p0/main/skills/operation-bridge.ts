import {randomUUID} from 'node:crypto';
import type {SkillEngine} from './engine.js';
import {SkillError} from './engine.js';
import type {SafetyOwner} from '../ai-safety/authority.js';
import type {AiService} from '../ai-service.js';
import type {WriterResult} from '../../low-writer-protocol.js';
import type {WriterControl} from '../low-writer.js';
import type {IpcResult} from '../../protocol.js';
import {AiError} from '../ai-network.js';
import {AiSafetyError} from '../ai-safety/privacy.js';
import {safeAiFailure,aiFailureStage} from '../../ai-failure.js';
export const OPERATION_ACTIONS=['open','prepare','approve','execute','cancel'] as const;
type Ports={ai:Pick<AiService,'prepareSafe'|'approveSafe'|'executeSafe'|'cancelSafe'>;openWriter:(created:(control:WriterControl)=>void)=>Promise<WriterResult|null>};
/** Routes existing contexts only. No Provider, prompt proxy, grant map or write capability. */
export class SkillOperationRouter{
 private readonly writers=new Map<unknown,{runId:string;control?:WriterControl;cancelled:boolean}>();
 private readonly boundedOwners=new Map<unknown,SafetyOwner>();
 constructor(private readonly engine:SkillEngine,private readonly ports:Ports){}
 async cancelOwner(owner:unknown){const w=this.writers.get(owner);if(w){if(w.control)return w.control.cancel();w.cancelled=true;return true;}const bounded=this.boundedOwners.get(owner);if(bounded)this.ports.ai.cancelSafe(bounded);this.boundedOwners.delete(owner);return true;}
 async dispatch(action:typeof OPERATION_ACTIONS[number],owner:SafetyOwner,args:unknown[]){
  if(args.length!==(action==='open'||action==='cancel'?1:2)||typeof args[0]!=='string')throw new SkillError('INVALID_INPUT');
  const runId=args[0],grant=await this.engine.operation(owner.contents,runId);
  if(action==='cancel'){if(grant.operation==='common.official-summary-v1'){this.ports.ai.cancelSafe(owner);this.boundedOwners.set(owner.contents,owner);}else await this.engine.cancel(owner.contents);return null;}
  if(action==='open'){
   if(grant.operation!=='assist.text'||this.writers.has(owner.contents))throw new SkillError('FORBIDDEN');
   const record={runId,cancelled:false,control:undefined as WriterControl|undefined};this.writers.set(owner.contents,record);
   try{
    const result=await this.ports.openWriter(control=>{record.control=control;if(record.cancelled)void control.cancel();});
    await this.engine.operation(owner.contents,runId);
    if(record.cancelled)throw new SkillError('CANCELLED');
    if(result&&result.kind!=='text')throw new SkillError('INVALID_RESULT');
    await this.engine.completeOperation(owner.contents,runId,result?'succeeded':'cancelled');return result;
   }catch(error){await this.engine.completeOperation(owner.contents,runId,'failed').catch(()=>{});throw error;}
   finally{this.writers.delete(owner.contents);}
  }
  if(grant.operation!=='common.official-summary-v1')throw new SkillError('FORBIDDEN');
  this.boundedOwners.set(owner.contents,owner);
  if(action==='prepare')return this.ports.ai.prepareSafe(owner,args[1]);
  if(action==='approve')return this.ports.ai.approveSafe(owner,args[1]);
  try{const result=await this.ports.ai.executeSafe(owner,args[1]);await this.engine.operation(owner.contents,runId);await this.engine.completeOperation(owner.contents,runId,'succeeded');return result;}
  catch(error){await this.engine.completeOperation(owner.contents,runId,'failed').catch(()=>{});throw error;}
  finally{this.boundedOwners.delete(owner.contents);}
 }
}
export function createSkillOperationHandlers(router:SkillOperationRouter,authorize:(event:{sender:unknown;senderFrame:unknown})=>void){
 return Object.fromEntries(OPERATION_ACTIONS.map(action=>[action,async(event:{sender:unknown;senderFrame:unknown},...args:unknown[]):Promise<IpcResult<unknown>>=>{
  let requestId:string=randomUUID();try{authorize(event);}catch{return {ok:false,error:{code:'FORBIDDEN',message:'허용되지 않은 업무 요청입니다.',retryable:false,diagnostic:{code:'AUTH',stage:'authorization',requestId}}};}try{const input=args[1];if((action==='approve'||action==='execute')&&input&&typeof input==='object'&&'requestId' in input&&typeof input.requestId==='string'&&/^[0-9a-f-]{36}$/i.test(input.requestId))requestId=input.requestId;return {ok:true,data:await router.dispatch(action,{contents:event.sender,frame:event.senderFrame},args)};}
  catch(error){const diagnostic=safeAiFailure(error&&typeof error==='object'&&'diagnostic' in error?error.diagnostic:null);const code=diagnostic?.code??(error instanceof AiError?error.failureCode:error instanceof SkillError&&error.code==='CANCELLED'?'CANCELLED':'INVALID_REQUEST');return {ok:false,error:{code:'FORBIDDEN',message:'업무 연결을 완료하지 못했습니다. 기존 입력과 업무는 유지됩니다.',retryable:false,diagnostic:{code,stage:diagnostic?.stage??aiFailureStage(code),requestId,...(error instanceof AiSafetyError?{reason:error.reason}:{})}}};}
 }])) as Record<typeof OPERATION_ACTIONS[number],(event:{sender:unknown;senderFrame:unknown},...args:unknown[])=>Promise<IpcResult<unknown>>>;
}
