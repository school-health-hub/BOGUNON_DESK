import {createContext,useCallback,useContext,useEffect,useMemo,useState,type ReactNode} from 'react';
import type {BogunonCalendarBridge,BogunonCommand,BogunonIdentity,BogunonRow,BogunonStatus} from '../../bogunon-calendar-protocol';
import {parseBogunonRow} from '../../bogunon-calendar-protocol';
import type {CalendarRange} from '../google-calendar/read-model';
declare global{interface Window{readonly electronBogunonCalendar?:BogunonCalendarBridge;}}
type Runtime=Readonly<{status:BogunonStatus|null;identity:BogunonIdentity|null;revision:number;refresh:()=>void}>;
const Context=createContext<Runtime|null>(null);
export const useBogunonRuntime=()=>useContext(Context);
export function BogunonCalendarRuntime({children}:{children:ReactNode}){
 const [status,setStatus]=useState<BogunonStatus|null>(null),[revision,setRevision]=useState(0);
 const [version,setVersion]=useState(0);
 useEffect(()=>{
  const bridge=window.electronBogunonCalendar;if(!bridge)return;
  let closed=false,sequence=0;
  const check=async(clear=false)=>{const ticket=++sequence;if(clear)setStatus(null);
   try{const reply=await bridge.status();if(closed||ticket!==sequence)return;
    if(!reply.ok){setStatus(null);return;}
    setStatus(previous=>JSON.stringify(previous)===JSON.stringify(reply.data)?previous:reply.data);
   }catch{if(!closed&&ticket===sequence)setStatus(null);}
  };
  const changed=()=>{void check(true);},focused=()=>{void check();setRevision(n=>n+1);};
  const online=()=>{focused();},data=()=>setRevision(n=>n+1);
  const authCleanup=bridge.onChange?.(changed),dataCleanup=bridge.onData?.(data);
  const statusPoll=setInterval(()=>{void check();},5000);
  const dataPoll=setInterval(()=>{if(document.visibilityState!=='hidden')data();},30000);
  window.addEventListener('focus',focused);window.addEventListener('online',online);window.addEventListener('offline',data);window.addEventListener('bogunon-calendar-data-change',data);
  void check();
  return()=>{closed=true;sequence++;clearInterval(statusPoll);clearInterval(dataPoll);authCleanup?.();dataCleanup?.();window.removeEventListener('focus',focused);window.removeEventListener('online',online);window.removeEventListener('offline',data);window.removeEventListener('bogunon-calendar-data-change',data);};
 },[version]);
 const refresh=useCallback(()=>{setRevision(n=>n+1);setVersion(n=>n+1);},[]);
 const identity=useMemo(()=>status?.status==='signedIn'?status.identity:null,[status]);
 return <Context.Provider value={{status,identity,revision,refresh}}>{children}</Context.Provider>;
}
export function useBogunonCalendar(range:CalendarRange){
 const runtime=useBogunonRuntime(),identity=runtime?.identity??null;
 const identityKey=identity?identity.accountId+':'+identity.epoch:'';
 const rangeKey=JSON.stringify([identityKey,range.start,range.endExclusive]);
 const key=JSON.stringify([identityKey,range.start,range.endExclusive,runtime?.revision??0]);
 const [snapshot,setSnapshot]=useState<{identityKey:string;rangeKey:string;key:string;rows:readonly BogunonRow[];loadedAt:string;failed:boolean}|null>(null);
 useEffect(()=>{
  const bridge=window.electronBogunonCalendar;if(!identity||!bridge){setSnapshot(null);return;}
  setSnapshot(old=>old?.identityKey===identityKey?old:null);
  let closed=false;
  if(!navigator.onLine){setSnapshot(old=>old?.identityKey===identityKey&&old.rangeKey===rangeKey?{...old,key,failed:true}:{identityKey,rangeKey,key,rows:[],loadedAt:'',failed:true});return;}
  void bridge.list({...identity,start:range.start,endExclusive:range.endExclusive}).then(reply=>{
   if(closed)return;
   if(!reply.ok)throw Error(reply.message);
   const rows=reply.data.map(row=>parseBogunonRow(row,identity.accountId));
   setSnapshot({identityKey,rangeKey,key,rows,loadedAt:new Date().toISOString(),failed:false});
  }).catch(()=>{if(!closed)setSnapshot(old=>old?.identityKey===identityKey&&old.rangeKey===rangeKey?{...old,key,failed:true}:{identityKey,rangeKey,key,rows:[],loadedAt:'',failed:true});});
  return()=>{closed=true;};
 },[key,identityKey,range.start,range.endExclusive]);
 const same=snapshot?.identityKey===identityKey&&!!identity;
 const current=!!snapshot&&same&&snapshot.key===key;
 const pending=!!identity&&!current;
 // Cached rows are memory-only and belong to exactly one account/session. A new range never borrows another range's rows.
 const canShow=!!snapshot&&same&&snapshot.rangeKey===rangeKey;
 return {status:runtime?.status,identity,available:!!identity,pending,failed:current&&snapshot?snapshot.failed:false,
  stale:!!(canShow&&snapshot&&(pending||snapshot.failed||!navigator.onLine)),
  rows:canShow&&snapshot?snapshot.rows:[],loadedAt:canShow&&snapshot?snapshot.loadedAt:'',refresh:runtime?.refresh??(()=>{})};
}
export async function submitBogunonWrite(command:BogunonCommand){
 const bridge=window.electronBogunonCalendar;
 if(!bridge)throw Error('온라인 BOGUNON에 연결할 수 없습니다. 로컬로 대체 저장하지 않습니다.');
 const reply=await bridge.write(command);
 if(!reply.ok)throw Error(reply.message);
 if(command.action==='delete'){if(reply.data!==null)throw Error('BOGUNON 삭제 결과를 확인하지 못했습니다.');}
 else if(!reply.data||(parseBogunonRow(reply.data,command.accountId).id!==(command.action==='insert'?command.requestId:command.eventId)&&!(command.action==='insert'&&reply.data.sync_version)))throw Error('BOGUNON 저장 결과를 확인하지 못했습니다.');
 if(!bridge.onData)window.dispatchEvent(new Event('bogunon-calendar-data-change'));
 return reply.data;
}
