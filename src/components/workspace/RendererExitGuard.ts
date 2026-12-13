import {useEffect,useRef,useState} from 'react';
import {updateWorkRegistry} from './UpdateWorkGuard';
export type WorkExitBridge={ready:(value?:boolean)=>Promise<unknown>;answer:(id:string,approved:boolean)=>Promise<unknown>;onRequest:(listener:(id:string)=>void)=>()=>void;onRelease:(listener:(id:string)=>void)=>()=>void};
type Options={prepare?:(id:string)=>Promise<boolean>;cancel?:()=>void};
/** Per-Renderer endpoint. Approval reserves input until Main commits or cancels.
 * Existing module UI alone may save/discard. Failures never auto-discard. */
export function useRendererExitGuard(bridge:WorkExitBridge|undefined,options:Options={}){
 const latest=useRef(options);latest.current=options;
 const [notice,setNotice]=useState('');
 useEffect(()=>{
  if(!bridge)return;
  let active:{id:string;approved:boolean;restore?:()=>void}|null=null,live=true;
  const release=()=>{const a=active;active=null;a?.restore?.();latest.current.cancel?.();};
  const offRequest=bridge.onRequest(id=>{void(async()=>{
   if(!live||active)return;
   setNotice('');const token={id,approved:false,restore:undefined as undefined|(()=>void)};active=token;
   let ok=false;
   try{ok=updateWorkRegistry.pending().length===0&&(!latest.current.prepare||await latest.current.prepare(id));}
   catch{ok=false;}
   if(!live||active!==token)return;
   ok=ok&&updateWorkRegistry.pending().length===0;
   if(ok){const body=document.body,previous=body.inert;body.inert=true;token.restore=()=>{body.inert=previous;};token.approved=true;}
   else setNotice('저장하지 않았거나 처리 중인 작업이 있습니다. 이 창에서 저장하거나 취소한 뒤 다시 종료해 주세요.');
   try{await bridge.answer(id,ok);}catch{if(active===token){release();setNotice('종료 확인에 응답하지 못했습니다. 입력을 유지합니다. 다시 시도해 주세요.');}}
  })();});
  const offRelease=bridge.onRelease(id=>{if(active?.id===id)release();});
  const offRegistry=updateWorkRegistry.subscribe(()=>{if(active?.approved&&updateWorkRegistry.pending().length){void bridge.answer(active.id,false).catch(()=>release());}});
  void bridge.ready(true).catch(()=>setNotice('종료 보호를 등록하지 못했습니다. 입력은 유지됩니다.'));
  return()=>{live=false;offRequest();offRelease();offRegistry();release();void bridge.ready(false).catch(()=>{});};
 },[bridge]);
 return {notice,dismiss:()=>setNotice('')};
}
