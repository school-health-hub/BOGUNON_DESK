import assert from 'node:assert/strict';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {stripTypeScriptTypes} from 'node:module';
import {runInNewContext} from 'node:vm';
const base='10f6281418c395a533a4cc11185190f31db48c05';
const productSource=execFileSync('git',['log','-1','--format=%H','--','config/workspace-desktop.json'],{encoding:'utf8'}).trim();
const changed=execFileSync('git',['diff','--name-only',base,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
assert.deepEqual(changed.filter(p=>!p.startsWith('docs/')&&!p.startsWith('scripts/qa/')&&!p.startsWith('.github/workflows/')),['config/workspace-desktop.json','electron-p0/main/workspace-desktop-client.ts','electron-p0/main/workspace-desktop.ts','electron-p0/tests/workspace-desktop.test.ts']);
const config=JSON.parse(await readFile('config/workspace-desktop.json','utf8'));
assert.deepEqual(config,{version:1,enabled:true,origin:'https://bogunon.vercel.app'});
const source=await readFile('electron-p0/main/workspace-desktop.ts','utf8');
const parser=source.slice(source.indexOf('export interface DesktopConfig'),source.indexOf('export async function readDesktopConfig')).replaceAll('export ','');
const parse=runInNewContext(stripTypeScriptTypes(parser)+'\nparseDesktopConfig');
const results=[];
function check(name,fn){fn();results.push({name,status:'PASS'});}
check('Actual production parser accepts enabled config',()=>assert.equal(parse(config).enabled,true));
for(const [name,v] of Object.entries({missing:null,empty:{},wrongOrigin:{...config,origin:'https://example.com'},extra:{...config,token:'forbidden'},wrongVersion:{...config,version:2},wrongBoolean:{...config,enabled:'true'}}))check('Parser fails closed: '+name,()=>assert.equal(parse(v).enabled,false));
check('Explicit disabled config remains closed',()=>assert.equal(parse({...config,enabled:false}).enabled,false));
const boundary=source.slice(source.indexOf('export function allowedDesktopRequest'),source.indexOf('const blank=')).replace('export ','');
const allowed=runInNewContext(stripTypeScriptTypes(boundary)+'\nallowedDesktopRequest',{URL});
for(const path of ['/api/desktop/workspace','/api/desktop/workspace/session'])check('POST allowlist '+path,()=>assert.equal(allowed('https://bogunon.vercel.app'+path,'POST'),true));
for(const [u,m] of [['https://bogunon.vercel.app/api/desktop/workspace','GET'],['http://bogunon.vercel.app/api/desktop/workspace','POST'],['https://example.com/api/desktop/workspace','POST'],['https://bogunon.vercel.app/api/desktop/workspace?x=1','POST'],['https://bogunon.vercel.app/api/workspace','POST']])check('Egress denial '+u+' '+m,()=>assert.equal(allowed(u,m),false));
const builder=JSON.parse(await readFile('electron-p0/builder.json','utf8'));
check('Package contains exact runtime config and protocols',()=>{for(const f of ['workspace-desktop.json','workspace-desktop-protocol.js','workspace-web-protocol.js'])assert.ok(builder.files.includes(f));});
check('Build copies root workspace config',()=>assert.ok((execFileSync('git',['show','HEAD:scripts/electron-p0/build.mjs'],{encoding:'utf8'})).includes('workspace-desktop.json')));

check('Old redirected host is not an allowed API destination',()=>assert.equal(allowed('https://app.bogunon.com/api/desktop/workspace','POST'),false));
check('Old host config fails CLOSED',()=>assert.equal(parse({...config,origin:'https://app.bogunon.com'}).enabled,false));
for(const url of ['https://user:pass@bogunon.vercel.app/api/desktop/workspace','https://bogunon.vercel.app.evil.test/api/desktop/workspace','https://bogunon.vercel.app/api/desktop/workspace#fragment'])check('Reject URL authority/fragment: '+url,()=>assert.equal(allowed(url,'POST'),false));
const clientSource=await readFile('electron-p0/main/workspace-desktop-client.ts','utf8');
const {DesktopWorkspaceClient}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(clientSource,{mode:'transform'})).toString('base64'));
const user='10000000-0000-4000-8000-000000000001',school='30000000-0000-4000-8000-000000000001';
const sent=[];
const account={withSession:fn=>fn({userId:user,accessToken:'SYNTHETIC_NOT_A_REAL_TOKEN',signal:new AbortController().signal})};
const wire=async(url,init)=>{
 assert.equal(allowed(String(url),init.method),true);
 assert.equal(new URL(url).origin,'https://bogunon.vercel.app');
 assert.equal(init.redirect,'error');assert.equal(init.credentials,'omit');
 const headers=new Headers(init.headers);
 assert.equal(headers.get('cookie'),null);assert.equal(headers.get('authorization'),'Bearer SYNTHETIC_NOT_A_REAL_TOKEN');
 const body=JSON.parse(init.body);sent.push({path:new URL(url).pathname,body});
 if(body.action)return Response.json({ok:true,value:body.action==='logout'?{revoked:true}:{protocolVersion:1,userId:user,generation:0,schoolId:school,expiresAt:Date.now()+600000,hardExpiresAt:Date.now()+43200000,access:{schools:[],capabilities:[]},sessionToken:'dws1_'+'a'.repeat(43)}});
 return Response.json({ok:true,requestId:body.requestId,generation:0,value:{phase:'ready'}});
};
const client=new DesktopWorkspaceClient(account,wire);
await client.connect();
await client.command({kind:'workspace',group:'school',method:'refresh',input:{}},'20000000-0000-4000-8000-000000000001');
await client.logout();client.dispose();
check('Actual Main transport uses fixed canonical origin on exchange/command/logout',()=>assert.deepEqual(sent.map(s=>s.path),['/api/desktop/workspace/session','/api/desktop/workspace','/api/desktop/workspace/session']));
check('Actual Main keeps exchange/logout actions',()=>assert.deepEqual([sent[0].body.action,sent[2].body.action],['exchange','logout']));
for(const scenario of ['redirected-response','redirect-error']){
 let calls=0;
 const blocked=new DesktopWorkspaceClient(account,async(url,init)=>{
  calls++;assert.equal(init.redirect,'error');assert.equal(new URL(url).origin,'https://bogunon.vercel.app');
  if(scenario==='redirect-error')throw new TypeError('synthetic redirect denied');
  const response=Response.json({ok:true});Object.defineProperty(response,'redirected',{value:true});return response;
 });
 await assert.rejects(blocked.connect(),error=>error.code===(scenario==='redirect-error'?'OUTCOME_UNKNOWN':'NETWORK'));
 blocked.dispose();
 check('Actual Main blocks '+scenario+' without retry/forward',()=>assert.equal(calls,1));
}
const probes=[];
for(const origin of ['https://app.bogunon.com','https://bogunon.vercel.app'])for(const path of ['/api/desktop/workspace/session','/api/desktop/workspace']){
 const response=await fetch(origin+path,{method:'POST',headers:{'content-type':'application/json'},body:'{}',redirect:'manual',signal:AbortSignal.timeout(30000)});
 const text=await response.text();
 let code;try{const json=JSON.parse(text);code=json.code??json.error?.code??json.error;}catch{}
 const location=response.headers.get('location');
 probes.push({origin,path,method:'POST',status:response.status,code:typeof code==='string'?code:undefined,location});
 if(origin==='https://bogunon.vercel.app')assert.equal(response.status,401,'Canonical Gate must reject unauthenticated requests before DB: '+path);
 else {assert.equal(response.status,307,'Preserved domain redirect must remain unchanged');assert.equal(new URL(location).origin,'https://bogunon.vercel.app');}
}
await mkdir('artifacts/production-link',{recursive:true});
const result={classification:'GATE FOCUSED RUNTIME + PUBLIC UNAUTHENTICATED HTTP',testedCommit:process.env.GITHUB_SHA,productSource,base,productChanges:['config/workspace-desktop.json','electron-p0/main/workspace-desktop-client.ts','electron-p0/main/workspace-desktop.ts'],checks:results,productionProbes:probes,operatingAccountOrDBCalls:false,windowsGUI:'NOT RUN',directConnection:'Canonical HTTPS path verified without redirect; real account and Windows GUI NOT RUN',time:new Date().toISOString()};
await writeFile('artifacts/production-link/RESULT.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
