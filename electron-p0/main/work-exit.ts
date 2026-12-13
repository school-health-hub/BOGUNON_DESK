import {randomUUID} from 'node:crypto';
import type {BrowserWindow,IpcMain,IpcMainInvokeEvent} from 'electron';
import {assertSender} from './policy.js';

type Role='workspace'|'palette'|'tool';
type Entry={window:BrowserWindow;url:string;role:Role;ready:boolean};
type Cycle={id:string;entries:Entry[];approved:Set<number>;original:Map<number,boolean>;timer:ReturnType<typeof setTimeout>;resolve:(ok:boolean)=>void;settled:boolean;sealed:boolean;asked:Set<number>};
/** One fail-closed exit lease for the registered, trusted business Renderers.
 * No document contents or per-module data cross this boundary. */
export class WorkExitCoordinator{
 private readonly entries=new Map<number,Entry>();
 private cycle:Cycle|null=null;
 constructor(private readonly timeoutMs=120000){}
 status(){return {phase:this.cycle?(this.cycle.sealed?'sealed':this.cycle.settled?'reserved':'checking'):'idle',participants:[...this.entries.values()].map(e=>({id:e.window.webContents.id,role:e.role,ready:e.ready}))};}
 get id(){return this.cycle?.id??null;}
 register(window:BrowserWindow,url:string,role:Role='tool'){
  if(this.cycle?.sealed){window.setEnabled(false);throw Error('Exit is committed');}
  if(this.cycle)this.cancel();
  const id=window.webContents.id,entry:Entry={window,url,role,ready:false};this.entries.set(id,entry);
  const invalidate=()=>{entry.ready=false;if(!this.cycle?.sealed)this.cancel();};
  window.webContents.on('render-process-gone',invalidate);
  window.webContents.on('did-start-navigation',(_event,_url,_inPlace,isMainFrame)=>{if(isMainFrame)invalidate();});
  window.on('closed',()=>{this.entries.delete(id);const c=this.cycle;if(c&&!c.sealed){c.entries=c.entries.filter(e=>e!==entry);c.approved.delete(id);this.advance();}});
 }
 private owned(event:Pick<IpcMainInvokeEvent,'sender'|'senderFrame'>){
  const entry=this.entries.get((event.sender as {id:number}).id);
  if(!entry||entry.window.isDestroyed())throw Error('Exit guard caller denied');
  assertSender(event,entry.window.webContents,entry.url);return entry;
 }
 ready(event:Pick<IpcMainInvokeEvent,'sender'|'senderFrame'>,value:boolean){
  const e=this.owned(event);e.ready=value;if(!value&&!this.cycle?.sealed)this.cancel();
 }
 answer(event:Pick<IpcMainInvokeEvent,'sender'|'senderFrame'>,id:unknown,approved:unknown){
  const e=this.owned(event),c=this.cycle;
  if(!c||c.sealed||id!==c.id||typeof approved!=='boolean'||!c.entries.includes(e)||!c.asked.has(e.window.webContents.id))throw Error('Invalid or expired exit response');
  if(!approved){this.cancel(e);return;}
  const sender=e.window.webContents.id;if(c.approved.has(sender))throw Error('Duplicate exit response');
  c.approved.add(sender);
  try{e.window.setEnabled(false);}catch{this.cancel();return;}
  this.advance();
 }
 request():Promise<boolean>{
  if(this.cycle)return Promise.resolve(false);
  const entries=[...this.entries.values()].filter(e=>!e.window.isDestroyed()).sort((a,b)=>Number(a.role==='workspace')-Number(b.role==='workspace'));
  if(entries.some(e=>!e.ready||e.window.webContents.isDestroyed()))return Promise.resolve(false);
  return new Promise(resolve=>{
   const id=randomUUID(),original=new Map<number,boolean>();
   try{for(const e of entries)original.set(e.window.webContents.id,e.window.isEnabled());}catch{resolve(false);return;}
   this.cycle={id,entries,original,approved:new Set(),resolve,settled:false,sealed:false,asked:new Set(),timer:setTimeout(()=>this.cancel(),this.timeoutMs)};
   this.advance();
  });
 }
 private advance(){
  const c=this.cycle;if(!c||c.sealed||c.settled)return;
  if(c.entries.some(e=>!e.ready)){this.cancel();return;}
  const next=c.entries.find(e=>!c.approved.has(e.window.webContents.id)&&!e.window.isDestroyed());
  if(!next){clearTimeout(c.timer);c.settled=true;c.resolve(true);return;}
  const sender=next.window.webContents.id;
  // A participant gets one request; wait for its exact response before asking the next.
  if(c.asked.has(sender))return;c.asked.add(sender);
  try{next.window.webContents.send('p0:quit:request',c.id);}catch{this.cancel();}
 }
 canCommit(){const c=this.cycle;return !!c&&c.settled&&c.entries.every(e=>e.window.isDestroyed()||e.ready&&c.approved.has(e.window.webContents.id));}
 seal(){if(!this.canCommit())return false;this.cycle!.sealed=true;return true;}
 /** Keep Renderer input inert, but allow native destruction after all work is committed. */
 prepareNativeQuit(){
  const c=this.cycle;if(!c?.sealed)return false;
  try{for(const e of c.entries)if(!e.window.isDestroyed())e.window.setEnabled(true);return true;}catch{return false;}
 }
 cancel(blocked?:Entry){
  const c=this.cycle;if(!c)return;this.cycle=null;clearTimeout(c.timer);
  for(const e of c.entries){if(e.window.isDestroyed())continue;try{e.window.setEnabled(c.original.get(e.window.webContents.id)??true);e.window.webContents.send('p0:quit:release',c.id);}catch{/* closed/crashed Renderer remains unready */}}
  if(!c.settled)c.resolve(false);
  if(blocked&&!blocked.window.isDestroyed()){try{blocked.window.show();blocked.window.focus();}catch{/* no unsafe approval */}}
 }
}
export function registerWorkExitHandlers(ipc:Pick<IpcMain,'handle'>,guard:WorkExitCoordinator){
 ipc.handle('p0:quit:ready',(event,...args:unknown[])=>{if(args.length>1||args.length===1&&typeof args[0]!=='boolean')throw Error('Invalid exit readiness');guard.ready(event,args[0]!==false);});
 ipc.handle('p0:quit:resolve',(event,...args:unknown[])=>{if(args.length!==2)throw Error('Invalid exit response');guard.answer(event,args[0],args[1]);});
}
