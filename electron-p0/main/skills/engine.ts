import {SKILL_IDS,SKILL_REGISTRY,skillOperation} from './registry.js';
import {randomUUID} from 'node:crypto';
import {SettingsStore} from '../settings.js';
import {validateLocalTasks,validTaskDate,type LocalTaskDocument} from '../../local-tasks.js';
import {validateEvents,type EventDocument} from '../../local-events.js';
import type {SkillId,SkillCode,SkillHistory,SkillInput,SkillResult,SkillState} from '../../skill-protocol.js';
export class SkillError extends Error{constructor(readonly code:SkillCode){super(code);}}
function fail(code:SkillCode):never{throw new SkillError(code);}
const exact=(v:unknown,keys:string[]):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys.sort().join(',');
export const skillId=(id:unknown):SkillId=>typeof id==='string'&&(SKILL_IDS as readonly string[]).includes(id)?id as SkillId:fail('INVALID_INPUT');
export function validateInput(id:SkillId,v:unknown):SkillInput|Record<string,never>{
 if(id!=='sudari.task-draft'){if(!exact(v,[]))fail('INVALID_INPUT');return {};}
 if(!exact(v,['title','date'])||typeof v.title!=='string'||v.title.length>120||/[\x00-\x1f\x7f]/.test(v.title)||!validTaskDate(v.date))fail('INVALID_INPUT');
 return {title:(v.title as string).trim(),date:v.date as string};
}
type Stored={version:1;enabled:Record<SkillId,boolean>;history:SkillHistory[]};
const defaults=():Stored=>({version:1,enabled:{'sudari.write':true,'sudari.today':true,'sudari.task-draft':true,'sudari.ieumoffice':false,'sudari.document-review':true,'sudari.official-summary':true,'sudari.official-tasks':false,'sudari.official-draft':true,'sudari.family-letter':true},history:[]});
const codes:readonly (SkillCode|null)[]=[null,'INVALID_INPUT','FORBIDDEN','DISABLED','UNAVAILABLE','BUSY','EXPIRED','CANCELLED','STORAGE_ERROR','INVALID_RESULT'];
export function validateStored(v:unknown):Stored{
 // Accept exactly the previous engine settings and migrate only the new fixed IDs.
 if(exact(v,['version','enabled','history'])&&exact(v.enabled,['sudari.today','sudari.task-draft','sudari.ieumoffice']))v={...v,enabled:{...defaults().enabled,...v.enabled}};
 if(exact(v,['version','enabled','history'])&&exact(v.enabled,SKILL_IDS.filter(id=>id!=='sudari.write')))v={...v,enabled:{...defaults().enabled,...v.enabled}};
 if(!exact(v,['version','enabled','history'])||v.version!==1||!exact(v.enabled,[...SKILL_IDS])||Object.values(v.enabled).some(x=>typeof x!=='boolean')||SKILL_REGISTRY.some(s=>!s.supported&&(v.enabled as Record<string,unknown>)[s.id]!==false)||!Array.isArray(v.history)||v.history.length>50)fail('STORAGE_ERROR');
 for(const h of v.history){if(!exact(h,['skillId','startedAt','status','durationMs','code'])||!(SKILL_IDS as readonly unknown[]).includes(h.skillId)||typeof h.startedAt!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(h.startedAt)||!Number.isFinite(Date.parse(h.startedAt))||!['succeeded','failed','cancelled'].includes(String(h.status))||!Number.isSafeInteger(h.durationMs)||Number(h.durationMs)<0||!codes.includes(h.code as SkillCode|null))fail('STORAGE_ERROR');}
 return structuredClone(v) as Stored;
}
type Grant={token:string;owner:unknown;id:SkillId;input:ReturnType<typeof validateInput>;until:number};
type Active={owner:unknown;id:SkillId;runId:string;start:number;baseline:Set<string>;phase:'reading'|'composer'|'operation'};
export type SkillPorts={loadTasks:()=>Promise<{document:LocalTaskDocument;recovered:boolean}>;loadEvents:()=>Promise<{document:EventDocument;recovered:boolean}>;available:()=>boolean;confirmOperationCancel?:(owner:unknown)=>Promise<boolean>;reviewDraft?:(owner:unknown)=>Promise<boolean>;now?:()=>number};
/** Fixed built-ins only. No network, process, dynamic module or task-write capability. */
export class SkillEngine{
 private stored=defaults();private ready=false;private grant:Grant|null=null;private active:Active|null=null;private queue:Promise<unknown>=Promise.resolve();private stopped=false;
 private readonly store:SettingsStore<Stored>;private readonly now:()=>number;
 constructor(root:string,private readonly ports:SkillPorts){this.store=new SettingsStore(root,'skills.json',validateStored,32768);this.now=ports.now??Date.now;}
 private async init(){if(!this.ready){this.stored=await this.store.read()??defaults();this.ready=true;}}
 private serial<T>(work:()=>Promise<T>):Promise<T>{const p=this.queue.then(work);this.queue=p.catch(()=>{});return p;}
 private available(){if(this.stopped||!this.ports.available())fail('UNAVAILABLE');}
 private stateValue():SkillState{return {...(this.active?{active:{skillId:this.active.id,phase:this.active.phase}}:{}),skills:SKILL_REGISTRY.map(s=>({...s,enabled:this.stored.enabled[s.id]})),history:structuredClone(this.stored.history)};}
 state(){return this.serial(async()=>{await this.init();return this.stateValue();});}
 setEnabled(raw:unknown,enabled:unknown){return this.serial(async()=>{await this.init();this.available();const id=skillId(raw);if(typeof enabled!=='boolean')fail('INVALID_INPUT');if(!SKILL_REGISTRY.find(s=>s.id===id)!.supported)fail('UNAVAILABLE');if(!enabled&&this.active?.id===id&&this.active.phase==='operation'&&this.ports.confirmOperationCancel&&!await this.ports.confirmOperationCancel(this.active.owner))fail('CANCELLED');const next=validateStored({...this.stored,enabled:{...this.stored.enabled,[id]:enabled}});await this.store.write(next);this.stored=next;if(!enabled){if(this.grant?.id===id)this.grant=null;if(this.active?.id===id)await this.end('cancelled','CANCELLED');}return this.stateValue();});}
 prepare(owner:unknown,raw:unknown,input:unknown){return this.serial(async()=>{await this.init();this.available();const id=skillId(raw),value=validateInput(id,input);if(!SKILL_REGISTRY.find(s=>s.id===id)!.supported)fail('UNAVAILABLE');if(!this.stored.enabled[id])fail('DISABLED');if(this.active&&this.now()-this.active.start>600000)await this.end('cancelled','EXPIRED');if(this.grant&&this.grant.until<this.now())this.grant=null;if(this.active||this.grant)fail('BUSY');this.grant={owner,id,input:value,token:randomUUID(),until:this.now()+60000};return {grant:this.grant.token,expiresAt:this.grant.until};});}
 async execute(owner:unknown,token:unknown){
  // Reserve before awaiting I/O. Cancellation can invalidate this exact run while reads finish.
  const active=await this.serial(async()=>{await this.init();this.available();const g=this.grant;if(!g||g.owner!==owner||g.token!==token)fail('FORBIDDEN');this.grant=null;if(g.until<=this.now())fail('EXPIRED');if(!this.stored.enabled[g.id])fail('DISABLED');if(this.active)fail('BUSY');const a:Active={owner,id:g.id,runId:randomUUID(),start:this.now(),baseline:new Set(),phase:'reading'};this.active=a;return {a,input:g.input};});
  const {a,input}=active;
  try{
   if(a.id==='sudari.task-draft'&&!await this.ports.reviewDraft?.(owner))fail('CANCELLED');
   await this.serial(async()=>{this.available();if(this.active!==a)fail('CANCELLED');if(this.now()-a.start>=60000)fail('EXPIRED');});
   if(a.id==='sudari.document-review')return await this.serial(async()=>{this.available();if(this.active!==a)fail('CANCELLED');await this.end('succeeded',null);return {runId:a.runId,result:{kind:'document-review' as const}};});
   const operation=skillOperation(a.id);if(operation)return await this.serial(async()=>{this.available();if(this.active!==a)fail('CANCELLED');a.phase='operation';return {runId:a.runId,result:{kind:'operation' as const,operation}};});
   const tasks=await this.bounded(this.ports.loadTasks());const taskDoc=validateLocalTasks(tasks.document);
   let result:SkillResult;
   if(a.id==='sudari.today'){const events=await this.bounded(this.ports.loadEvents());result={kind:'today',tasks:taskDoc,events:validateEvents(events.document)};}
   else{if(tasks.recovered)fail('STORAGE_ERROR');a.baseline=new Set(taskDoc.tasks.map(t=>t.id));result={kind:'composer',input:input as SkillInput};}
   return await this.serial(async()=>{this.available();if(this.active!==a)fail('CANCELLED');if(!this.stored.enabled[a.id])fail('DISABLED');if(result.kind==='today')await this.end('succeeded',null);else a.phase='composer';return {runId:a.runId,result};});
  }catch(e){await this.serial(async()=>{if(this.active===a)await this.end(e instanceof SkillError&&e.code==='CANCELLED'?'cancelled':'failed',e instanceof SkillError?e.code:'STORAGE_ERROR');});throw e instanceof SkillError?e:new SkillError('STORAGE_ERROR');}
 }
 private async bounded<T>(p:Promise<T>):Promise<T>{let timer:ReturnType<typeof setTimeout>|undefined;try{return await Promise.race([p,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new SkillError('STORAGE_ERROR')),5000);})]);}finally{clearTimeout(timer);}}
 private async end(status:SkillHistory['status'],code:SkillCode|null){const a=this.active;if(!a)return;this.active=null;const h:SkillHistory={skillId:a.id,startedAt:new Date(a.start).toISOString(),status,code,durationMs:Math.max(0,this.now()-a.start)};const next=validateStored({...this.stored,history:[h,...this.stored.history].slice(0,50)});await this.store.write(next);this.stored=next;}
 cancel(owner:unknown){return this.serial(async()=>{await this.init();if(this.grant?.owner===owner)this.grant=null;if(this.active&&this.active.owner===owner){if(this.active.phase==='operation'&&this.ports.confirmOperationCancel&&!await this.ports.confirmOperationCancel(owner))return null;await this.end('cancelled','CANCELLED');}return null;});}
 finish(owner:unknown,runId:unknown,outcome:unknown,taskId?:unknown){return this.serial(async()=>{await this.init();this.available();const a=this.active;if(!a||a.owner!==owner||a.runId!==runId||a.phase!=='composer')fail('FORBIDDEN');if(!['saved','cancelled','failed'].includes(String(outcome)))fail('INVALID_INPUT');if(this.now()-a.start>=600000){await this.end('cancelled','EXPIRED');fail('EXPIRED');}if(outcome==='saved'){if(typeof taskId!=='string'||a.baseline.has(taskId))fail('INVALID_RESULT');const state=await this.bounded(this.ports.loadTasks());const doc=validateLocalTasks(state.document);if(state.recovered||!doc.tasks.some(t=>t.id===taskId))fail('INVALID_RESULT');}else if(taskId!==undefined)fail('INVALID_INPUT');await this.end(outcome==='saved'?'succeeded':outcome==='cancelled'?'cancelled':'failed',outcome==='saved'?null:outcome==='cancelled'?'CANCELLED':'STORAGE_ERROR');if(outcome==='failed')this.active=a;return null;});}
 check(owner:unknown,runId:unknown){return this.serial(async()=>{this.available();const a=this.active;if(!a||a.owner!==owner||a.runId!==runId||a.phase!=='composer')fail('FORBIDDEN');if(!this.stored.enabled[a.id])fail('DISABLED');if(this.now()-a.start>=600000){await this.end('cancelled','EXPIRED');fail('EXPIRED');}return null;});}
 operation(owner:unknown,runId:unknown){return this.serial(async()=>{this.available();const a=this.active;if(!a||a.owner!==owner||a.runId!==runId||a.phase!=='operation')fail('FORBIDDEN');if(!this.stored.enabled[a.id])fail('DISABLED');if(this.now()-a.start>=600000){await this.end('cancelled','EXPIRED');fail('EXPIRED');}return {id:a.id,operation:skillOperation(a.id)!};});}
 completeOperation(owner:unknown,runId:string,status:'succeeded'|'failed'|'cancelled'){return this.serial(async()=>{if(!this.active||this.active.owner!==owner||this.active.runId!==runId||this.active.phase!=='operation')fail('FORBIDDEN');await this.end(status,status==='succeeded'?null:status==='cancelled'?'CANCELLED':'INVALID_RESULT');});}
 async stop(){this.stopped=true;this.grant=null;await this.serial(async()=>{await this.init();await this.end('cancelled','CANCELLED');});}
 flush(){return this.queue;}
}
