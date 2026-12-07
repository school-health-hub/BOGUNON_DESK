import {createServer} from 'node:http';
import {readFile,lstat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {productionConfig,httpConfig} from './config.js';
import {EncryptedFileSessionStore} from './session-store.js';
import {WebBffAuthAdapter} from '../../auth/web/bff-adapter.js';
import {CallbackFlows} from '../../auth/server/flow.js';
import {WorkspaceIdentityProvider} from './identity.js';
import {H1Http} from '../../hosted-h1/server/http.js';
import {WorkspaceWebHandler} from './web-handler.js';
const config=productionConfig(process.env),http=new H1Http(httpConfig(config));
const store=await EncryptedFileSessionStore.open(config.sessionDirectory,config.sessionKey);
await store.pruneExpired();
setInterval(()=>{void store.pruneExpired().catch(()=>undefined);},600000).unref();
const provider=new WorkspaceIdentityProvider(http);
const flows=new CallbackFlows(config.appOrigin+'/auth/workspace/callback');
const bff=new WebBffAuthAdapter(provider,store,flows,config.appOrigin,config.origin,'production');
const handler=new WorkspaceWebHandler(bff,store,http,config.appOrigin);
const root=resolve('build/workspace-web'),origin=new URL(config.appOrigin);
const buckets=new Map<string,{count:number;until:number}>();
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try{
    // Reverse proxy must terminate TLS, preserve Host and overwrite X-Forwarded-Proto.
    if(req.headers.host!==origin.host||req.headers['x-forwarded-proto']!=='https')throw Error();
    const ip=req.socket.remoteAddress??'unknown',now=Date.now();
    for(const[k,v]of buckets)if(v.until<now)buckets.delete(k);
    const bucket=buckets.get(ip)??{count:0,until:now+60000};if(++bucket.count>300||buckets.size>10000){res.statusCode=429;res.end();return;}buckets.set(ip,bucket);
    const rawCookie=String(req.headers.cookie??'');if(rawCookie.length>8192)throw Error();
    const cookies:Record<string,string>={};for(const part of rawCookie.split(';')){const i=part.indexOf('=');if(i<0)continue;const key=part.slice(0,i).trim();if(Object.hasOwn(cookies,key))throw Error();cookies[key]=part.slice(i+1).trim();}
    const url=new URL(req.url??'/',config.appOrigin);
    if(url.origin!==config.appOrigin)throw Error();
    if(url.pathname==='/auth/workspace/callback'&&req.method==='GET'){
      const reply=await handler.callback(url.href,cookies);res.statusCode=reply.status;if(reply.cookies)res.setHeader('Set-Cookie',reply.cookies);if(reply.location)res.setHeader('Location',reply.location);res.end(JSON.stringify(reply.body));return;
    }
    if(url.pathname==='/api/workspace'){
      if(req.method!=='POST'||req.headers.origin!==config.appOrigin||req.headers['content-type']!=='application/json')throw Error();
      let size=0;const chunks:Buffer[]=[];for await(const chunk of req){const bytes=Buffer.from(chunk);size+=bytes.length;if(size>1048576)throw Error();chunks.push(bytes);}
      const body=JSON.parse(Buffer.concat(chunks).toString());if(body.group!=='instructor'&&size>4096)throw Error();
      const reply=await handler.call({method:req.method,origin:String(req.headers.origin),cookies,csrfToken:String(req.headers['x-ws-csrf']??'')},body);
      res.statusCode=reply.status;res.setHeader('Content-Type','application/json; charset=utf-8');if(reply.cookies?.length)res.setHeader('Set-Cookie',reply.cookies);res.end(JSON.stringify(reply.body));return;
    }
    if(req.method!=='GET'||url.search||!(url.pathname==='/'||/^\/assets\/[A-Za-z0-9._-]+$/.test(url.pathname))){res.statusCode=404;res.end();return;}
    const path=resolve(root,url.pathname==='/'?'index.html':'.'+url.pathname);if(!path.startsWith(root+'/'))throw Error();
    const stat=await lstat(path);if(!stat.isFile()||stat.isSymbolicLink())throw Error();
    res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'} as Record<string,string>)[extname(path)]??'application/octet-stream');res.end(await readFile(path));
  }catch{res.statusCode=403;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({message:'요청을 확인해 주세요.'}));}
}).listen(3000,'0.0.0.0');
