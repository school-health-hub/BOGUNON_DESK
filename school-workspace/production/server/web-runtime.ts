import {createHash} from 'node:crypto';
import {H1Http,H1Error} from '../../hosted-h1/server/http.js';
import {createH1Runtime,type WorkspaceRuntimeAuth} from '../../hosted-h1/server/runtime.js';
import {WorkspaceRequestScope} from '../../auth/common/rpc.js';
import {WorkspaceAuthError} from '../../auth/common/types.js';
import {WebBffAuthAdapter,SESSION_COOKIE,type BffRequest} from '../../auth/web/bff-adapter.js';
import type {WebSessionStore} from '../../auth/web/session-store.js';
import type {ProductRuntime} from '../../../electron-p0/main/workspace-product.js';
/** Request-bound adapter. Tokens never cross the BFF response boundary. Existing controllers do all membership checks. */
export class WebWorkspaceRuntime {
  readonly runtime:ProductRuntime;
  private scope=new WorkspaceRequestScope();
  constructor(bff:WebBffAuthAdapter,http:H1Http,private request:()=>BffRequest,
    onLogout:(cookies:readonly string[])=>void){
    const auth:WorkspaceRuntimeAuth={scope:this.scope,http,
      status:async()=>{try{return await bff.status(this.request());}catch(e){if(e instanceof WorkspaceAuthError&&e.code==='UNAUTHENTICATED')return {kind:'signed_out'};throw e;}},
      login:async()=>{throw new WorkspaceAuthError('CONFIGURATION_ERROR');},
      logout:async()=>{const reply=await bff.logout(this.request());this.scope.invalidate();onLogout(reply.setCookies);},
      authorized:async work=>{try{return await bff.runAccountRequest(this.request(),work);}catch(e){if(e instanceof H1Error&&['AUTH','DENIED'].includes(e.code))this.scope.invalidate();throw e;}},
      dispose:async()=>{this.scope.invalidate();}
    };
    this.runtime=createH1Runtime(auth); // No MFA port: administrator addition/transfer remains CLOSED.
  }
}
/** Same-origin, read-only bootstrap exposes only CSRF proof, never a handle or token. */
export async function sessionCsrf(store:WebSessionStore,req:BffRequest,origin:string){
  if(req.method!=='POST'||req.origin!==origin)throw new WorkspaceAuthError('ORIGIN_REJECTED');
  const handle=req.cookies[SESSION_COOKIE];if(!handle)return '';
  if(!/^[A-Za-z0-9_-]{43}$/.test(handle))throw new WorkspaceAuthError('UNAUTHENTICATED');
  const record=await store.get(createHash('sha256').update(handle).digest('hex'));
  if(!record)throw new WorkspaceAuthError('UNAUTHENTICATED');
  if(record.hardExpiresAt<=Date.now()){await store.revoke(createHash('sha256').update(handle).digest('hex'));throw new WorkspaceAuthError('UNAUTHENTICATED');}return record.csrf;
}
