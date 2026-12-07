import {createHash} from 'node:crypto';
import {sameSecret} from '../../auth/server/flow.js';
import {WORKSPACE_METHODS} from '../../../electron-p0/workspace-protocol.js';
import {WorkspaceAuthError} from '../../auth/common/types.js';
import {WebBffAuthAdapter,SESSION_COOKIE,type BffRequest} from '../../auth/web/bff-adapter.js';
import type {WebSessionStore} from '../../auth/web/session-store.js';
import {H1Http} from '../../hosted-h1/server/http.js';
import {WebWorkspaceRuntime,sessionCsrf} from './web-runtime.js';
export interface WebReply {status:number;body:unknown;cookies?:readonly string[];location?:string}
/** Framework-neutral production BFF. One replica; no synthetic account registry or SQL executor. */
export class WorkspaceWebHandler {
  private sessions=new Map<string,{tail:Promise<unknown>;entry:WebWorkspaceRuntime;request:BffRequest;cookies:readonly string[];last:number}>();
  constructor(private bff:WebBffAuthAdapter,private store:WebSessionStore,private http:H1Http,private origin:string){}
  async callback(url:string,cookies:BffRequest['cookies']):Promise<WebReply>{
    try{const reply=await this.bff.callback(url,cookies);return {status:303,body:null,cookies:reply.setCookies,location:'/'};}
    catch{return {status:403,body:{message:'로그인을 다시 진행해 주세요.'}};}
  }
  async call(req:BffRequest,body:unknown):Promise<WebReply>{
    try{
      if(req.method!=='POST'||req.origin!==this.origin)throw new WorkspaceAuthError('ORIGIN_REJECTED');
      if(!body||typeof body!=='object'||Array.isArray(body))throw Error();
      const {group,method,input={}}=body as {group:string;method:string;input:Record<string,unknown>};
      if(typeof group!=='string'||typeof method!=='string'||!input||typeof input!=='object'||Array.isArray(input))throw Error();
      if(Object.keys(body).some(k=>!['group','method','input'].includes(k)))throw Error();
      const bootstrap=group==='status'&&method==='status';
      const csrf=await sessionCsrf(this.store,req,this.origin);
      if(!bootstrap&&req.cookies[SESSION_COOKIE]&&(!csrf||!sameSecret(csrf,req.csrfToken??'')))throw new WorkspaceAuthError('CSRF_REJECTED');
      if(group==='school'&&method==='signIn'){
        const reply=await this.bff.begin(req);return {status:200,body:{value:null,authorizationUrl:reply.authorizationUrl},cookies:reply.setCookies};
      }
      if(bootstrap)return {status:200,body:{value:{mode:'production',connected:true,message:'우리 보건실 · 학교 공유',generation:0},csrf}};
      const handle=req.cookies[SESSION_COOKIE];if(!handle)throw new WorkspaceAuthError('UNAUTHENTICATED');
      const key=createHash('sha256').update(handle).digest('hex');
      for(const[k,v]of this.sessions)if(Date.now()-v.last>43_200_000){await v.entry.runtime.dispose();this.sessions.delete(k);}
      if(!this.sessions.has(key)){
        if(this.sessions.size>=1000)throw Error('capacity');
        const slot={tail:Promise.resolve() as Promise<unknown>,entry:null as unknown as WebWorkspaceRuntime,request:req,cookies:[] as readonly string[],last:Date.now()};
        slot.entry=new WebWorkspaceRuntime(this.bff,this.http,()=>slot.request,cookies=>{slot.cookies=cookies;});this.sessions.set(key,slot);
      }
      const slot=this.sessions.get(key)!;
      const work=slot.tail.then(async()=>{
        slot.request=req;slot.cookies=[];slot.last=Date.now();
        if(group==='status'&&method==='switchAccount'){await slot.entry.runtime.switchAccount({});return {status:200,body:{value:{mode:'production',connected:true,generation:0}},cookies:slot.cookies};}
        if(!Object.hasOwn(WORKSPACE_METHODS,group))throw Error();
        const methods=WORKSPACE_METHODS[group as keyof typeof WORKSPACE_METHODS];
        if(!Object.hasOwn(methods,method))throw Error();
        const action=(methods as Record<string,string>)[method];
        if(['propose','accept','mfaVerify'].includes(action))throw new WorkspaceAuthError('ACCESS_DENIED');
        const fn=slot.entry.runtime[group as 'school'|'tasks'|'activity'|'inventory'|'instructor'];if(!fn)throw Error();
        const value=await fn(action,input);
        if(group==='school'&&action==='logout'){await slot.entry.runtime.dispose();this.sessions.delete(key);}
        return {status:200,body:{value,csrf},cookies:slot.cookies};
      });
      slot.tail=work.catch(()=>undefined);return await work;
    }catch(e){return {status:e instanceof WorkspaceAuthError&&e.code==='UNAUTHENTICATED'?401:403,body:{message:'공동 공간 요청을 확인해 주세요.'}};}
  }
}
