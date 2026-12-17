import {it,expect} from 'vitest';import {createHash} from 'node:crypto';
import {PersistentSupabaseProvider} from '../server/serverless/provider.js';import {H1Http} from '../../hosted-h1/server/http.js';
import {ORIGIN} from '../server/serverless/engine.js';import {serverlessConfig} from '../server/serverless/config.js';
const origin='https://xxownwxxajzrviuvvfiu.supabase.co',uid='00000000-0000-4000-8000-000000000001';
it('official SDK PKCE verifier can be exchanged by an entirely new provider instance',async()=>{
 const payload={sub:uid,session_id:'10000000-0000-4000-8000-000000000001',exp:Math.floor(Date.now()/1000)+3600};const token=Buffer.from('{"alg":"HS256"}').toString('base64url')+'.'+Buffer.from(JSON.stringify(payload)).toString('base64url')+'.MOCK_SIGNATURE';
 let verifier='';const http=new H1Http({mode:'hosted-candidate',origin,projectRef:'xxownwxxajzrviuvvfiu',publicKey:'sb_publishable_SYNTHETIC'},async(input,init)=>{
  const path=new URL(String(input)).pathname;
  if(path==='/auth/v1/token'){verifier=JSON.parse(String(init?.body)).code_verifier;return Response.json({access_token:token,refresh_token:'MOCK_REFRESH',expires_in:3600,token_type:'bearer',user:{id:uid}});}
  if(path==='/auth/v1/user')return Response.json({id:uid});throw Error('unexpected_auth_endpoint');
 });
 const flow=await new PersistentSupabaseProvider(http).begin(ORIGIN+'/auth/workspace/callback?ws_flow=test&ws_state=test');
 expect(JSON.stringify(flow.pkce)).not.toContain('MOCK_REFRESH');expect(Object.keys(flow.pkce).length).toBeGreaterThan(0);
 const restored=JSON.parse(JSON.stringify(flow.pkce));const session=await new PersistentSupabaseProvider(http).exchange(restored,'MOCK_CODE');
 expect(session.userId).toBe(uid);expect(createHash('sha256').update(verifier).digest('base64url')).toBe(new URL(flow.authorizationUrl).searchParams.get('code_challenge'));
});
it('serverless configuration is CLOSED by default and pins only the separate Workspace origin',()=>{
 expect(()=>serverlessConfig({})).toThrow('closed');expect(()=>serverlessConfig({SCHOOL_WORKSPACE_ENABLE:'approved-production',SCHOOL_SUPABASE_PROJECT_REF:'xxownwxxajzrviuvvfiu',SCHOOL_SUPABASE_URL:origin,SCHOOL_WEB_ORIGIN:'https://bogunon-desk-web.vercel.app'})).toThrow('target_mismatch');
});
import {Readable} from 'node:stream';import type {IncomingMessage} from 'node:http';import {jsonBody} from '../server/serverless/request-body.js';
it('Vercel pre-parsed bodies and raw Node streams use the same bounded contract',async()=>{const body={group:'school',method:'state',input:{}};const parsed=Object.assign(Readable.from([]),{headers:{},body})as unknown as IncomingMessage;expect(await jsonBody(parsed)).toEqual(body);const raw=Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]),{headers:{}})as unknown as IncomingMessage;expect(await jsonBody(raw)).toEqual(body);});
it('oversized and arbitrary server command bodies are refused',async()=>{const req=(body:unknown)=>Object.assign(Readable.from([]),{headers:{},body})as unknown as IncomingMessage;await expect(jsonBody(req({group:'rpc',method:'sql',sql:'bad'}))).rejects.toThrow();await expect(jsonBody(req({group:'school',method:'state',input:{text:'x'.repeat(5000)}}))).rejects.toThrow();});
