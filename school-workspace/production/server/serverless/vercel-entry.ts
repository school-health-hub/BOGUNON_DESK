import type {IncomingMessage,ServerResponse} from 'node:http';
import {jsonBody} from './request-body.js';
import {serverlessConfig} from './config.js';
import {PostgresRecordDatabase} from './postgres.js';
import {RecordCipher} from './kv.js';
import {PersistentSupabaseProvider} from './provider.js';
import {ServerlessWorkspaceBff,ORIGIN,type RequestContext,type Reply} from './engine.js';
import {H1Http} from '../../../hosted-h1/server/http.js';
import {businessOperation} from './business.js';
/** No listen(), local file sessions, timer, account registry or global controller state. */
export default async function workspaceHandler(req:IncomingMessage,res:ServerResponse){
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');
 let db:PostgresRecordDatabase|undefined;
 try{
  const config=serverlessConfig(process.env);if(req.headers.host!==new URL(ORIGIN).host)throw Error();
  db=PostgresRecordDatabase.production(config.databaseUrl);
  const http=new H1Http(config.http),engine=new ServerlessWorkspaceBff(db,new RecordCipher(config.key),new PersistentSupabaseProvider(http),businessOperation(http));
  const cookies:RequestContext['cookies']={};const text=String(req.headers.cookie??'');if(text.length>8192)throw Error();
  for(const part of text.split(';')){const i=part.indexOf('=');if(i<0)continue;const name=part.slice(0,i).trim();if(Object.hasOwn(cookies,name))throw Error();cookies[name]=part.slice(i+1).trim();}
  const url=new URL(req.url??'/',ORIGIN);if(url.origin!==ORIGIN)throw Error();let reply:Reply;
  if(url.pathname==='/auth/workspace/callback'&&req.method==='GET')reply=await engine.callback(url.href,cookies);
  else{
   if(req.method!=='POST'||req.headers.origin!==ORIGIN||req.headers['content-type']!=='application/json'||url.pathname!=='/api/workspace')throw Error();
   const body=await jsonBody(req);
   const header=req.headers['x-ws-generation'];const generation=typeof header==='string'&&/^\d{1,10}$/.test(header)?Number(header):undefined;
   const context:RequestContext={origin:String(req.headers.origin),cookies,csrf:String(req.headers['x-ws-csrf']??''),expectedGeneration:generation};
   if(cookies['__Host-ws_session']||body.group==='school'&&body.method==='signIn')await db.expire();
   if(body.group==='status'&&body.method==='status')reply=await engine.bootstrap(context);
   else if(body.group==='school'&&body.method==='signIn')reply=await engine.begin(context);
   else if(body.group==='school'&&body.method==='signOut'||body.group==='status'&&body.method==='switchAccount')reply=await engine.logout(context);
   else reply=await engine.request(context,body);
  }
  res.statusCode=reply.status;res.setHeader('Content-Type','application/json; charset=utf-8');if(reply.cookies)res.setHeader('Set-Cookie',reply.cookies);if(reply.location)res.setHeader('Location',reply.location);res.end(JSON.stringify(reply.body));
 }catch{res.statusCode=503;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({message:'학교 공유 연결을 확인해 주세요.'}));}
 finally{await db?.close().catch(()=>undefined);}
}
