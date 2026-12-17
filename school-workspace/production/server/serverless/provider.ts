import {createClient,type Session} from '@supabase/supabase-js';
import {randomUUID} from 'node:crypto';
import type {SecretSession} from '../../../auth/server/ports.js';
import {validateSession} from '../../../auth/server/session.js';
import {H1Http} from '../../../hosted-h1/server/http.js';
export interface PersistentIdentityProvider {
 begin(redirect:string):Promise<{authorizationUrl:string;pkce:Record<string,string>}>;
 exchange(pkce:Record<string,string>,code:string):Promise<SecretSession>;
 refresh(secret:SecretSession):Promise<SecretSession>;
 revoke(secret:SecretSession):Promise<boolean>;
}
/** Each invocation restores official SDK storage from encrypted flow data. No process-owned PKCE state. */
export class PersistentSupabaseProvider implements PersistentIdentityProvider {
 constructor(private http:H1Http){}
 private client(values:Record<string,string>){return createClient(this.http.config.origin,this.http.config.publicKey,{global:{fetch:this.http.fetch},auth:{flowType:'pkce',persistSession:true,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'ws-persistent-auth',storage:{getItem:k=>values[k]??null,setItem:(k,v)=>{values[k]=v;},removeItem:k=>{delete values[k];}}}});}
 async begin(redirect:string){const values:Record<string,string>={},c=this.client(values);try{
  const{data,error}=await c.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirect,skipBrowserRedirect:true,queryParams:{prompt:'select_account'}}});
  const u=new URL(data.url??'');if(error||u.origin!==this.http.config.origin||u.pathname!=='/auth/v1/authorize'||u.searchParams.get('code_challenge_method')!=='s256'||u.searchParams.get('provider')!=='google')throw Error('auth_start_failed');
  return{authorizationUrl:u.href,pkce:{...values}};
 }finally{c.auth.dispose();}}
 private async verified(c:ReturnType<PersistentSupabaseProvider['client']>,s:Session|null){
  if(!s)throw Error('auth_failed');const{data,error}=await c.auth.getUser(s.access_token);if(error||!data.user||data.user.id!==s.user.id||data.user.is_anonymous)throw Error('auth_failed');
  return validateSession({userId:s.user.id,accessToken:s.access_token,refreshToken:s.refresh_token,expiresAt:(s.expires_at??0)*1000});
 }
 async exchange(pkce:Record<string,string>,code:string){const c=this.client({...pkce});try{const r=await c.auth.exchangeCodeForSession(code);if(r.error)throw Error('auth_failed');return await this.verified(c,r.data.session);}finally{c.auth.dispose();}}
 async refresh(secret:SecretSession){const c=this.client({});try{const r=await c.auth.refreshSession({refresh_token:secret.refreshToken});if(r.error||r.data.session?.user.id!==secret.userId)throw Error('auth_failed');return await this.verified(c,r.data.session);}finally{c.auth.dispose();}}
 async revoke(s:SecretSession){let confirmed=true;try{await this.http.rpc(s.accessToken,'ws_v1_revoke_current_session',{p_request_id:randomUUID()},AbortSignal.timeout(10000));}catch{confirmed=false;}
  try{const r=await this.http.fetch(this.http.config.origin+'/auth/v1/logout?scope=local',{method:'POST',headers:{Authorization:`Bearer ${s.accessToken}`}});if(!r.ok)confirmed=false;}catch{confirmed=false;}return confirmed;
 }
}
