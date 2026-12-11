import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const root=join(process.env.RC_PRIVATE,'auth-fixed'),run=randomUUID(),profile=join(root,'profile'),out=process.env.RC_EVIDENCE,settings=join(profile,'test-runs',run,'user-data','poc-settings');
for(const p of [settings,join(root,'appdata'),join(root,'local'),join(root,'temp')])await mkdir(p,{recursive:true});
await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null}));
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:process.env.RC_PRIVATE,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:run,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
let app,page;const result={source:process.env.RC_PRODUCT_SHA,classification:'Actual Windows UI + existing Main/preload + real loopback/SDK/DPAPI; Auth and BFF HTTPS protocol fixtures',hostedLogin:'NOT RUN',operatingDB:'NOT RUN'};
try{
 app=await _electron.launch({executablePath:(await import('electron')).default,args:[resolve('build/electron-p0-app')],env,chromiumSandbox:true,timeout:60000});page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronP0);
 await app.evaluate(async({app,session,safeStorage,ipcMain,BrowserWindow},root)=>{
  const path=process.getBuiltinModule('node:path'),fs=process.getBuiltinModule('node:fs/promises'),http=process.getBuiltinModule('node:http'),base=app.getAppPath(),require=process.getBuiltinModule('node:module').createRequire(path.join(base,'package.json')),load=n=>require(path.join(base,'main',n+'.js'));
  const {AccountService}=load('account-service'),{AccountVault}=load('account-vault'),{accountDiagnosticWriter}=load('account-diagnostics'),{allowedAccountRequest}=load('account-network'),{DesktopHostedRuntime,allowedDesktopRequest,registerDesktopWorkspace}=load('workspace-desktop');
  const config=JSON.parse(await fs.readFile(path.join(base,'account-config.json'),'utf8')),isolate=session.fromPartition('auth-fixed-fixture-'+Date.now()),state={opened:0,verificationFailed:0,grants:0,requests:0,blocked:0};
  let fail=true,authURL,deny=false;
  isolate.webRequest.onBeforeRequest((d,cb)=>{const allowed=allowedAccountRequest(d.url,d.method,config.origin)||allowedDesktopRequest(d.url,d.method);if(!allowed)state.blocked++;cb({cancel:!allowed});});
  const id='10000000-0000-4000-8000-000000000001',headers={'content-type':'application/json'};
  isolate.protocol.handle('https',async request=>{
   const u=new URL(request.url);state.requests++;
   if(u.origin===config.origin){
    if(u.pathname==='/auth/v1/token'){
     const data=await request.json();if(!data.auth_code||!data.code_verifier)throw Error('Fixture PKCE failed');
     const jwt=Buffer.from('{"alg":"HS256","typ":"JWT"}').toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:id,session_id:'20000000-0000-4000-8000-000000000001',role:'authenticated',aud:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.FIXTURE_SIGNATURE';
     return new Response(JSON.stringify({access_token:jwt,refresh_token:'FIXTURE_REFRESH_NOT_REAL',expires_in:3600,token_type:'bearer',user:{id}}),{headers});
    }
    if(u.pathname==='/auth/v1/user'){if(fail){fail=false;state.verificationFailed++;return new Response(JSON.stringify({message:'synthetic transient'}),{headers,status:499});}return new Response(JSON.stringify({id}),{headers});}
    if(u.pathname==='/rest/v1/user_settings')return new Response('[]',{headers});
    if(u.pathname==='/auth/v1/logout')return new Response(null,{status:204});
   }
   const body=await request.json();
   if(u.pathname==='/api/desktop/workspace/session'){state.grants++;return deny?new Response(JSON.stringify({ok:false,error:{code:'DENIED'}}),{headers,status:403}):new Response(JSON.stringify({ok:true,value:{protocolVersion:1,userId:id,generation:0,schoolId:null,expiresAt:Date.now()+600000,hardExpiresAt:Date.now()+43200000,sessionToken:'dws1_'+'a'.repeat(43),access:{schools:[],capabilities:[]}}}),{headers});}
   if(u.pathname==='/api/desktop/workspace')return new Response(JSON.stringify({ok:true,generation:0,requestId:body.requestId,value:{workspace:{phase:'signed_out'},directory:[],self:{memberships:[],space_requests:[]},transfers:[]}}),{headers});
   throw Error('Fixture route denied');
  });
  const vaultRoot=path.join(root,'synthetic-vault'),cipher={available:safeStorage.isEncryptionAvailable(),encrypt:t=>safeStorage.encryptString(t),decrypt:b=>safeStorage.decryptString(b)},vault=new AccountVault(vaultRoot,cipher),ports={vault,config,diagnostic:accountDiagnosticWriter(vaultRoot),fetch:(i,n)=>isolate.fetch(i instanceof URL?i.href:i,n),open:async value=>{state.opened++;authURL=value;}};
  const account=new AccountService(ports),runtime=new DesktopHostedRuntime(account,{version:1,enabled:true,origin:'https://bogunon.vercel.app'},(i,n)=>isolate.fetch(i instanceof URL?i.href:i,n));
  const win=BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/'));win.show();win.focus();
  const registration=registerDesktopWorkspace({handle:(name,fn)=>{ipcMain.removeHandler(name);ipcMain.handle(name,fn);},removeHandler:name=>ipcMain.removeHandler(name)},win.webContents,win.webContents.getURL(),runtime);
  globalThis.__authFixed={callback:async()=>{
   if(!authURL)throw Error('Fixture browser missing');const redirect=new URL(new URL(authURL).searchParams.get('redirect_to'));redirect.searchParams.set('code','FIXTURE_CODE_NOT_REAL');
   return new Promise((resolve,reject)=>{http.get(redirect,res=>{res.resume();res.on('end',()=>resolve(res.statusCode));}).on('error',reject);});
  },snapshot:async()=>{await account.flush();const current=await account.status(),data=JSON.parse(await fs.readFile(path.join(vaultRoot,'diagnostics.json'),'utf8')),text=JSON.stringify(data);return{...state,accountStatus:current.status,diagnosticCodes:data.events.map(v=>v.code),credentialsAbsent:!text.includes('FIXTURE_')&&!text.includes(id)&&!text.includes('access_token')&&!text.includes('code_verifier')};},finish:async()=>{
   const rejected=new DesktopHostedRuntime(account,{version:1,enabled:true,origin:'https://bogunon.vercel.app'},(i,n)=>isolate.fetch(i instanceof URL?i.href:i,n));deny=true;const status=await rejected.status();await rejected.dispose();deny=false;
   const denied={accountStatus:status.accountStatus,stage:status.connectionStage,code:status.connectionError};
   await registration.dispose();account.dispose();await account.flush();
   const restored=new AccountService({...ports,vault:new AccountVault(vaultRoot,cipher)});const snapshot=await restored.status();restored.dispose();await restored.flush();isolate.protocol.unhandle('https');return{denied,restored:snapshot.status};
  }};
 },root);
 const initial=page.getByRole('dialog',{name:'학교 초기 설정',exact:true});await expect(initial).toBeVisible();await initial.getByRole('button',{name:'나중에 설정',exact:true}).click();
 await page.locator('.dock [data-dock-item="toolbox"]').click();await page.locator('.ux09-toolbox').getByRole('button',{name:/우리 보건실/}).click();
 const dialog=page.getByRole('dialog',{name:'우리 보건실',exact:true}),button=dialog.getByRole('button',{name:'기존 BOGUNON 계정 연결',exact:true});await expect(button).toBeEnabled();await button.click();
 await expect.poll(()=>app.evaluate(()=>globalThis.__authFixed.snapshot().catch(()=>({opened:0})))).toMatchObject({opened:1});
 const callback=await app.evaluate(()=>globalThis.__authFixed.callback());expect(callback).toBe(200);
 // No retry/login/refresh click: account notification must recover and connect.
 await expect(dialog.getByLabel('소속 학교',{exact:true})).toBeVisible({timeout:15000});
 result.flow=await app.evaluate(()=>globalThis.__authFixed.snapshot());expect(result.flow).toMatchObject({opened:1,verificationFailed:1,accountStatus:'signedIn',credentialsAbsent:true,blocked:0});expect(result.flow.diagnosticCodes).toContain('NETWORK_UNAVAILABLE');expect(result.flow.diagnosticCodes).toContain('WORKSPACE_READY');
 await page.screenshot({path:join(out,'account-auto-recovered.png')});
 result.final=await app.evaluate(()=>globalThis.__authFixed.finish());expect(result.final).toEqual({denied:{accountStatus:'signedIn',stage:'membership',code:'DENIED'},restored:'signedIn'});result.status='PASS';
}catch(error){result.status='FAIL';result.error=String(error).replace(/https?:\S+/g,'[URL]').replace(/[A-Za-z0-9_]{40,}/g,'[REDACTED]').slice(0,1000);if(page)await page.screenshot({path:join(out,'auth-FAIL.png')}).catch(()=>{});process.exitCode=1;}
finally{if(app)await app.close();await writeFile(join(out,'AUTH-FIXED.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));}
