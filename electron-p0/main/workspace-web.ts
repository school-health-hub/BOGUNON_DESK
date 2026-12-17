import {assertSender} from './policy.js';
import {WORKSPACE_WEB_ORIGIN,workspaceWebUrl,type WorkspaceWebOpenResult,type WorkspaceWebStatus} from '../workspace-web-protocol.js';
type Event = Parameters<typeof assertSender>[0];
interface Ipc {handle(channel:string,handler:(event:Event,...args:unknown[])=>Promise<unknown>):void;removeHandler(channel:string):void}
export function registerWorkspaceWeb(ipc:Ipc,contents:Parameters<typeof assertSender>[1],localUrl:string,openExternal:(url:string)=>Promise<void>){
 let disposed=false,pending=false;
 const channels=['p2:workspace-web:status','p2:workspace-web:open'] as const;
 ipc.handle(channels[0],async(event,...args):Promise<WorkspaceWebStatus>=>{
  assertSender(event,contents,localUrl);if(disposed||args.length)throw Error('workspace_web_denied');
  return {available:true,transport:'system-browser',origin:WORKSPACE_WEB_ORIGIN,authentication:'web-session-not-inspected'};
 });
 ipc.handle(channels[1],async(event,...args):Promise<WorkspaceWebOpenResult>=>{
  assertSender(event,contents,localUrl);if(disposed||args.length!==1)throw Error('workspace_web_denied');
  const target=workspaceWebUrl(args[0]);if(pending)return {opened:false,message:'브라우저를 여는 중입니다.'};
  pending=true;
  try{
   await openExternal(target);assertSender(event,contents,localUrl);
   if(disposed)throw Error('workspace_web_disposed');
   return {opened:true}; // OS accepted navigation, NOT login / permission / save success.
  }catch{return {opened:false,message:'브라우저를 열지 못했습니다. 잠시 후 다시 시도해 주세요.'};}
  finally{pending=false;}
 });
 return {dispose(){if(disposed)return;disposed=true;for(const channel of channels)ipc.removeHandler(channel);}};
}
