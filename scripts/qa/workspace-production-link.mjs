import assert from 'node:assert/strict';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {stripTypeScriptTypes} from 'node:module';
import {runInNewContext} from 'node:vm';
const base='9dad8b388803c93f4656c6a329264e48ca598180';
const productSource=execFileSync('git',['log','-1','--format=%H','--','config/workspace-desktop.json'],{encoding:'utf8'}).trim();
const changed=execFileSync('git',['diff','--name-only',base,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
assert.deepEqual(changed.filter(p=>!p.startsWith('docs/')&&!p.startsWith('scripts/qa/')&&!p.startsWith('.github/workflows/')),['config/workspace-desktop.json']);
const config=JSON.parse(await readFile('config/workspace-desktop.json','utf8'));
assert.deepEqual(config,{version:1,enabled:true,origin:'https://app.bogunon.com'});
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
for(const path of ['/api/desktop/workspace','/api/desktop/workspace/session'])check('POST allowlist '+path,()=>assert.equal(allowed('https://app.bogunon.com'+path,'POST'),true));
for(const [u,m] of [['https://app.bogunon.com/api/desktop/workspace','GET'],['http://app.bogunon.com/api/desktop/workspace','POST'],['https://example.com/api/desktop/workspace','POST'],['https://app.bogunon.com/api/desktop/workspace?x=1','POST'],['https://app.bogunon.com/api/workspace','POST']])check('Egress denial '+u+' '+m,()=>assert.equal(allowed(u,m),false));
const builder=JSON.parse(await readFile('electron-p0/builder.json','utf8'));
check('Package contains exact runtime config and protocols',()=>{for(const f of ['workspace-desktop.json','workspace-desktop-protocol.js','workspace-web-protocol.js'])assert.ok(builder.files.includes(f));});
check('Build copies root workspace config',()=>assert.ok((execFileSync('git',['show','HEAD:scripts/electron-p0/build.mjs'],{encoding:'utf8'})).includes('workspace-desktop.json')));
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
const result={classification:'GATE FOCUSED RUNTIME + PUBLIC UNAUTHENTICATED HTTP',testedCommit:process.env.GITHUB_SHA,productSource,base,productChanges:['config/workspace-desktop.json'],checks:results,productionProbes:probes,operatingAccountOrDBCalls:false,windowsGUI:'NOT RUN',directConnection:'BLOCKED: preserved app.bogunon.com HTTP307 conflicts with reviewed redirect:error transport; no token forwarded',time:new Date().toISOString()};
await writeFile('artifacts/production-link/RESULT.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
