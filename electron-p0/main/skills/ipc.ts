import type {SkillReply} from '../../skill-protocol.js';
import {SkillEngine,SkillError} from './engine.js';
export const SKILL_ACTIONS=['state','setEnabled','prepare','execute','cancel','finish','check'] as const;
type Event={sender:unknown;senderFrame:unknown};
export function createSkillHandlers(engine:SkillEngine,authorize:(event:Event)=>void){
 const watched=new WeakSet<object>();
 const call=(name:typeof SKILL_ACTIONS[number])=>async(event:Event,...args:unknown[]):Promise<SkillReply<unknown>>=>{
  try{authorize(event);}catch{return {ok:false,error:{code:'FORBIDDEN',message:'허용되지 않은 스킬 요청입니다.',retryable:false}};}
  const sender=event.sender as {once?:(name:string,fn:()=>void)=>void;on?:(name:string,fn:()=>void)=>void};
  if(sender&&typeof sender==='object'&&!watched.has(sender)&&sender.once&&sender.on){watched.add(sender);sender.once('destroyed',()=>{void engine.cancel(sender).catch(()=>{});});sender.on('will-navigate',()=>{void engine.cancel(sender).catch(()=>{});});sender.on('render-process-gone',()=>{void engine.cancel(sender).catch(()=>{});});}
  try{if(args.length!==({state:0,setEnabled:2,prepare:2,execute:1,cancel:0,finish:3,check:1}[name]))throw new SkillError('INVALID_INPUT');const owner=event.sender;
   const data=await (name==='state'?engine.state():name==='setEnabled'?engine.setEnabled(args[0],args[1]):name==='prepare'?engine.prepare(owner,args[0],args[1]):name==='execute'?engine.execute(owner,args[0]):name==='cancel'?engine.cancel(owner):name==='check'?engine.check(owner,args[0]):engine.finish(owner,args[0],args[1],args[2]));return {ok:true,data};
  }catch(e){const code=e instanceof SkillError?e.code:'STORAGE_ERROR';return {ok:false,error:{code,message:'스킬을 완료하지 못했습니다. 기존 업무는 유지됩니다. 상태를 확인해 주세요.',retryable:!['FORBIDDEN','INVALID_INPUT','UNAVAILABLE'].includes(code)}};}
 };
 return Object.fromEntries(SKILL_ACTIONS.map(name=>[name,call(name)])) as Record<typeof SKILL_ACTIONS[number],ReturnType<typeof call>>;
}
