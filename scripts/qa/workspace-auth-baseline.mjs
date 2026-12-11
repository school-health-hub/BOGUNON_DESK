import {_electron} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
const root=join(process.env.RC_PRIVATE,'auth-probe'),run=randomUUID(),profile=join(root,'profile');
for(const p of [join(profile,'test-runs',run,'user-data','poc-settings'),join(root,'appdata'),join(root,'local'),join(root,'temp')])await mkdir(p,{recursive:true});
await writeFile(join(profile,'test-runs',run,'user-data','poc-settings','onboarding.json'),JSON.stringify({version:1,completed:true}));
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:process.env.RC_PRIVATE,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:run,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
let app;const result={source:'4fd8e551e3f02917e0031d11227d8ee77641f615',classification:'Actual Windows Electron network/loopback/DPAPI; HTTPS Auth+grant fixtures, no real login'};
try{
 app=await _electron.launch({executablePath:process.env.RC_APPROVED_EXE,args:[],env,chromiumSandbox:true,timeout:60000});
 const page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronP0);
 result.probe=await app.evaluate(async({app,session,safeStorage},root)=>{
  const path=process.getBuiltinModule('node:path'),url=process.getBuiltinModule('node:url'),fs=process.getBuiltinModule('node:fs/promises'),http=process.getBuiltinModule('node:http');
  const base=app.getAppPath(),require=process.getBuiltinModule('node:module').createRequire(path.join(base,'package.json')),load=name=>require(path.join(base,'main',name+'.js'));
  const {AccountService}=await load('account-service'),{AccountVault}=await load('account-vault'),{allowedAccountRequest}=await load('account-network'),{DesktopHostedRuntime,allowedDesktopRequest}=await load('workspace-desktop');
  const production=JSON.parse(await fs.readFile(path.join(base,'account-config.json'),'utf8'));
  const output={publicProbe:[],fixtureTrace:[],blocked:[],stages:[],dpapiAvailable:safeStorage.isEncryptionAvailable()};
  // Existing real Main egress, no credentials, codes only; cannot reach business DB.
  for(const suffix of ['workspace/session','workspace']){
   try{const r=await session.fromPartition('bogunon-workspace-desktop-egress').fetch('https://bogunon.vercel.app/api/desktop/'+suffix,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',credentials:'omit',redirect:'error'});const b=await r.json();output.publicProbe.push({path:suffix,httpStatus:r.status,code:typeof b.error?.code==='string'?b.error.code:'UNKNOWN'});}catch{output.publicProbe.push({path:suffix,code:'ELECTRON_TRANSPORT_FAILED'});}
  }
  const isolated=session.fromPartition('auth-probe-fixture-'+Date.now());isolated.setPermissionRequestHandler((_w,_p,cb)=>cb(false));
  isolated.webRequest.onBeforeRequest((d,cb)=>{const allow=allowedAccountRequest(d.url,d.method,production.origin)||allowedDesktopRequest(d.url,d.method);if(!allow)output.blocked.push({method:d.method,path:new URL(d.url).pathname});cb({cancel:!allow});});
  let failVerification=true;
  const id='10000000-0000-4000-8000-000000000001',sid='20000000-0000-4000-8000-000000000001',headers={'content-type':'application/json'};
  await isolated.protocol.handle('https',async request=>{
   const u=new URL(request.url);output.fixtureTrace.push({method:request.method,path:u.pathname});
   if(u.origin===production.origin){
    if(u.pathname==='/auth/v1/token'){
     const body=await request.json();if(!body.code_verifier||!body.auth_code)throw Error('FIXTURE_PKCE_MISSING');
     const jwt=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:id,session_id:sid,aud:'authenticated',role:'authenticated',iss:production.origin+'/auth/v1',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.FIXTURE_SIGNATURE';
     return new Response(JSON.stringify({access_token:jwt,refresh_token:'FIXTURE_REFRESH_NOT_REAL',expires_in:3600,token_type:'bearer',user:{id}}),{headers});
    }
    if(u.pathname==='/auth/v1/user'){if(failVerification){failVerification=false;return new Response(JSON.stringify({message:'synthetic transient verification'}),{status:499,headers});}return new Response(JSON.stringify({id}),{headers});}
    if(u.pathname==='/rest/v1/user_settings')return new Response('[]',{headers});
    if(u.pathname==='/auth/v1/logout')return new Response(null,{status:204});
   }
   if(u.origin==='https://bogunon.vercel.app'&&u.pathname==='/api/desktop/workspace/session')return new Response(JSON.stringify({ok:true,value:{protocolVersion:1,userId:id,generation:0,schoolId:null,expiresAt:Date.now()+600000,hardExpiresAt:Date.now()+43200000,access:{schools:[],capabilities:[]},sessionToken:'dws1_'+'a'.repeat(43)}}),{headers});
   throw Error('FIXTURE_ROUTE_DENIED');
  });
  const fixtureRoot=path.join(root,'fixture-vault'),vault=new AccountVault(fixtureRoot,{available:safeStorage.isEncryptionAvailable(),encrypt:text=>safeStorage.encryptString(text),decrypt:bytes=>safeStorage.decryptString(bytes)});
  let authURL,notifications=0;
  const service=new AccountService({vault,config:production,fetch:(i,n)=>isolated.fetch(i instanceof URL?i.href:i,n),open:async value=>{authURL=value;}});
  const runtime=new DesktopHostedRuntime(service,{version:1,enabled:true,origin:'https://bogunon.vercel.app'},(i,n)=>isolated.fetch(i instanceof URL?i.href:i,n));runtime.subscribe(()=>notifications++);
  try{
   output.stages.push({phase:'start',status:(await service.signIn()).status});
   if(!authURL){output.stages.push({phase:'browser',status:'NO_AUTH_URL'});return output;}
   const redirect=new URL(new URL(authURL).searchParams.get('redirect_to'));redirect.searchParams.set('code','FIXTURE_AUTH_CODE_NOT_REAL');
   const callbackStatus=await new Promise((resolve,reject)=>{http.get(redirect,res=>{res.resume();res.on('end',()=>resolve(res.statusCode));}).on('error',reject);});output.stages.push({phase:'callback',httpStatus:callbackStatus});
   for(let n=0;n<400;n++){const s=await service.status();if(s.status!=='signingIn')break;await new Promise(r=>setTimeout(r,20));}
   const state=await service.status();output.stages.push({phase:'account',status:state.status,schoolStatus:state.schoolStatus});
   output.accountNotifications=notifications;
   const connected=await runtime.status();output.stages.push({phase:'workspace',accountStatus:connected.accountStatus,connected:connected.connected,mode:connected.mode});
   const bytes=await fs.readFile(path.join(fixtureRoot,'session.bin'));output.ciphertextDoesNotContainFixtureRefresh=!bytes.toString().includes('FIXTURE_REFRESH_NOT_REAL');
  }catch{output.fixtureFailure='FIXTURE_STAGE_FAILED';}
  finally{await runtime.dispose();service.dispose();await service.flush();isolated.protocol.unhandle('https');}
  return output;
 },root);
 result.status=result.probe?.stages?.some(s=>s.phase==='account'&&s.status==='temporaryError')&&result.probe?.stages?.some(s=>s.phase==='workspace'&&s.connected===false)?'EXPECTED_BASELINE_FAILURE':'FAIL';if(result.status==='FAIL')process.exitCode=1;
}catch(error){const text=String(error);result.status='PROBE_FAILED';result.failureKind=['ERR_MODULE_NOT_FOUND','ENOENT','ENOTDIR','ReferenceError','TypeError','Protocol','protocol','Cannot find module','not defined'].find(x=>text.includes(x))??'OTHER';result.safeMessage=result.failureKind;process.exitCode=1;}
finally{if(app)await app.close();await writeFile(join(process.env.RC_EVIDENCE,'AUTH-PROBE.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));}
