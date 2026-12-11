import {DesktopHostedRuntime} from '../main/workspace-desktop';
import {createAccountClient} from '../main/account-sdk';
import {safeAccountDiagnostic,accountDiagnosticWriter} from '../main/account-diagnostics';
import {it,expect,vi,afterEach} from 'vitest';import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {AccountVault} from '../main/account-vault';import {AccountService} from '../main/account-service';import {AccountLoopback,parseAccountReturn,type AccountReturn} from '../main/account-loopback';import {accountFetch,allowedAccountRequest,parseAccountConfig,SCHOOL_COLUMNS} from '../main/account-network';import {createAccountHandlers} from '../main/account-ipc';import {SchoolProfileStore} from '../main/school-profile';import {SCHOOL_INFO_SELECT_COLUMNS} from '../../src/school-info/schoolInfoRepository';import production from '../../config/production-supabase.json';
vi.mock('../../src/auth/supabaseClient',()=>({getSupabaseClient:vi.fn()}));
const id1='11111111-1111-4111-8111-111111111111',id2='22222222-2222-4222-8222-222222222222',config={origin:production.origin,publishableKey:'sb_publishable_synthetic_account_fixture'},school={officeCode:'B10',officeName:'서울특별시교육청',schoolCode:'1000001',schoolName:'합성학교'},roots:string[]=[],services:AccountService[]=[];
afterEach(async()=>{services.splice(0).forEach(s=>s.dispose());vi.useRealTimers();vi.restoreAllMocks();for(const root of roots.splice(0))await rm(root,{recursive:true,force:true});});
export class FakeLoopback extends AccountLoopback{callback!:(v:AccountReturn)=>void;expired!:()=>void;flow='';closed=false;override async start(cb:(v:AccountReturn)=>void,expired:()=>void){this.callback=cb;this.expired=expired;return 'http://127.0.0.1:43871/auth/callback/synthetic';}override arm(flow:string){this.flow=flow;}override close(){this.closed=true;}fire(){this.callback({flowId:this.flow,code:'synthetic-auth-code',error:false});}}
async function setup(logoutDeadlineMs=10000){const root=await mkdtemp(join(tmpdir(),'bogunon-account-'));roots.push(root);const key=randomBytes(32),cipher={available:true,encrypt:(text:string)=>{const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);const bytes=Buffer.concat([c.update(text),c.final()]);return Buffer.concat([iv,c.getAuthTag(),bytes]);},decrypt:(bytes:Buffer)=>{const d=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));d.setAuthTag(bytes.subarray(12,28));return Buffer.concat([d.update(bytes.subarray(28)),d.final()]).toString();}},vault=new AccountVault(join(root,'account'),cipher);let userId=id1,refreshes=0,schoolError=false;
 const session=()=>{const payload=Buffer.from(JSON.stringify({sub:userId,exp:Math.floor(Date.now()/1000)+3600,iat:Math.floor(Date.now()/1000),role:'authenticated'})).toString('base64url');return {access_token:Buffer.from('{"alg":"HS256"}').toString('base64url')+'.'+payload+'.synthetic_signature',refresh_token:'SYNTHETIC_PRIVATE_REFRESH_'+refreshes,expires_in:3600,token_type:'bearer',user:{id:userId,email:'synthetic@example.test',user_metadata:{full_name:'합성 사용자'}}};};
 const fetcher=vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{const u=new URL(String(input));if(u.pathname==='/auth/v1/token'){if(u.searchParams.get('grant_type')==='refresh_token')refreshes++;else{const body=JSON.parse(String(init?.body));expect(body.auth_code).toBe('synthetic-auth-code');expect(body.code_verifier.length).toBeGreaterThanOrEqual(43);}return Response.json(session());}if(u.pathname==='/auth/v1/user')return Response.json(session().user);if(u.pathname==='/auth/v1/logout')return new Response(null,{status:204});if(u.pathname==='/rest/v1/user_settings'){expect(u.searchParams.get('user_id')).toBe('eq.'+userId);return schoolError?Response.json({message:'SYNTHETIC_PRIVATE_SERVER_ERROR'},{status:403}):Response.json([{neis_office_code:school.officeCode,neis_office_name:school.officeName,neis_school_code:school.schoolCode,neis_school_name:school.schoolName}]);}throw Error('Unexpected outbound request');});
 let loop=new FakeLoopback();const open=vi.fn(async(_url:string)=>{}),ports={vault,config,fetch:fetcher as typeof fetch,open,loopback:()=>{loop=new FakeLoopback();return loop;},logoutDeadlineMs},service=new AccountService(ports);services.push(service);
 return {root,vault,cipher,fetcher,open,ports,service,loop:()=>loop,changeUser:()=>{userId=id2;},failSchool:()=>{schoolError=true;}};
}
async function login(h:Awaited<ReturnType<typeof setup>>){const state=await h.service.signIn();expect(state.status).toBe('signingIn');expect(new URL(h.open.mock.calls.at(-1)![0]!).searchParams.get('code_challenge_method')?.toLowerCase()).toBe('s256');h.loop().fire();await vi.waitFor(async()=>expect((await h.service.status()).schoolStatus).toBe('ready'));}
it('reuses original production config and school query contract, permits only fixed authenticated API requests',()=>{
 expect(SCHOOL_COLUMNS).toBe(SCHOOL_INFO_SELECT_COLUMNS);expect(parseAccountConfig(config)).toEqual(config);expect(parseAccountConfig({...config,publishableKey:' '+config.publishableKey+' '})).toEqual(config);for(const value of [{...config,publishableKey:'sb_secret_synthetic'},{...config,origin:'http://evil.test'},{...config,origin:config.origin+'/wrong'}])expect(parseAccountConfig(value)).toBeNull();
 const url=config.origin+'/rest/v1/user_settings?select='+SCHOOL_COLUMNS+'&user_id=eq.'+id1;expect(allowedAccountRequest(url,'GET',config.origin)).toBe(true);for(const [u,m] of [[url,'POST'],[url+'&password=x','GET'],[url.replace('user_settings','profiles'),'GET'],[url.replace(config.origin,'https://evil.test'),'GET'],[config.origin+'/auth/v1/token?grant_type=password','POST']])expect(allowedAccountRequest(u,m,config.origin)).toBe(false);
});
it('uses real SDK PKCE, verifies the user, exposes only DTOs, encrypts and restores a fresh Electron session without touching Tauri data',async()=>{
 const h=await setup();await writeFile(join(h.root,'tauri-sentinel.bin'),'ORIGINAL TAURI');expect((await h.service.status()).status).toBe('signedOut');expect(h.fetcher).not.toHaveBeenCalled();await login(h);const state=await h.service.status();expect(state.user?.id).toBe(id1);expect(state.school).toEqual(school);expect(JSON.stringify(state)).not.toMatch(/access_token|refresh_token|SYNTHETIC_PRIVATE_REFRESH|code_verifier/);const bytes=await readFile(join(h.root,'account','session.bin'));expect(bytes.toString()).not.toContain('SYNTHETIC_PRIVATE_REFRESH');
 h.service.dispose();const restored=new AccountService({...h.ports,vault:new AccountVault(join(h.root,'account'),h.cipher)});services.push(restored);expect((await restored.status()).user?.id).toBe(id1);expect((await restored.status()).school).toEqual(school);expect(await readFile(join(h.root,'tauri-sentinel.bin'),'utf8')).toBe('ORIGINAL TAURI');
});
it('clears previous account server state on switch/logout, preserves local school, and blocks stale school snapshots',async()=>{
 const h=await setup();await login(h);const before=await h.service.status(),local=new SchoolProfileStore(join(h.root,'school'));await local.save(school,0);h.changeUser();const pending=await h.service.signIn();expect(pending.user).toBeNull();expect(pending.school).toBeNull();expect(()=>h.service.schoolSnapshot(before.revision)).toThrow();h.loop().fire();await vi.waitFor(async()=>expect((await h.service.status()).user?.id).toBe(id2));await h.service.signOut();expect(await h.service.status()).toMatchObject({status:'signedOut',user:null,school:null});expect(await h.vault.read()).toEqual({});expect((await local.load()).document.school).toEqual(school);
});
it('settles logout when Supabase revocation never returns and reports the unverified server session',async()=>{
 const h=await setup();await login(h);h.ports.logoutDeadlineMs=20;
 let entered=()=>{};const requested=new Promise<void>(resolve=>{entered=resolve;});
 const normal=h.fetcher.getMockImplementation()!;h.fetcher.mockImplementation(async(input,init)=>{if(new URL(String(input)).pathname==='/auth/v1/logout'){entered();return new Promise<Response>(()=>{});}return normal(input,init);});
 vi.useFakeTimers({toFake:['setTimeout','clearTimeout'],shouldClearNativeTimers:true});
 const pending=h.service.signOut();await requested;expect(await h.vault.read()).toEqual({});
 await vi.advanceTimersByTimeAsync(20);const result=await pending;expect(result).toMatchObject({status:'temporaryError',user:null,school:null});expect(result.message).toMatch(/서버 세션 폐기는 확인하지 못했습니다/);expect(await h.vault.read()).toEqual({});
});
it('reports a rejected Supabase revocation without restoring local credentials',async()=>{
 const h=await setup();await login(h);const normal=h.fetcher.getMockImplementation()!;let reject=true;h.fetcher.mockImplementation(async(input,init)=>new URL(String(input)).pathname==='/auth/v1/logout'&&reject?Response.json({message:'synthetic rejection'},{status:500}):normal(input,init));const result=await h.service.signOut();expect(result).toMatchObject({status:'temporaryError',user:null,school:null});expect(result.message).toMatch(/서버 세션 폐기는 확인하지 못했습니다/);expect(await h.vault.read()).toEqual({});reject=false;expect(await h.service.signOut()).toMatchObject({status:'signedOut'});expect(h.fetcher.mock.calls.filter(([input])=>new URL(String(input)).pathname==='/auth/v1/logout')).toHaveLength(2);
});
it('settles logout when secure storage does not return and keeps the result honest',async()=>{
 const h=await setup();await login(h);h.ports.logoutDeadlineMs=20;vi.spyOn(h.vault,'write').mockImplementationOnce(()=>new Promise<void>(()=>{}));const result=await h.service.signOut();expect(result).toMatchObject({status:'storageError'});expect(result.message).toMatch(/보안 저장소/);vi.spyOn(h.vault,'flush').mockImplementationOnce(()=>new Promise<void>(()=>{}));await expect(h.service.flush()).resolves.toBeUndefined();
});
it('handles cancel/timeout and late login replies without restoring a discarded account',async()=>{
 const h=await setup();await h.service.signIn();const old=h.loop();await h.service.cancel();old.fire();await Promise.resolve();expect((await h.service.status()).status).toBe('signedOut');expect(await h.vault.read()).toEqual({});expect(h.fetcher).not.toHaveBeenCalled();await h.service.signIn();h.loop().expired();await vi.waitFor(async()=>expect((await h.service.status()).status).toBe('signedOut'));expect(h.loop().closed).toBe(true);
});
it('preserves corrupted vault files, fails closed without encryption, and reports failed logout deletion honestly',async()=>{
 const h=await setup();await writeFile(join(h.root,'broken.bin'),'synthetic');await h.vault.write({});await writeFile(join(h.root,'account','session.bin'),'SYNTHETIC CORRUPT');expect((await h.service.status()).status).toBe('storageError');expect(await readFile(join(h.root,'account','session.bin'),'utf8')).toBe('SYNTHETIC CORRUPT');
 const disabled=new AccountService({...h.ports,vault:new AccountVault(join(h.root,'no-secure'),{...h.cipher,available:false})});services.push(disabled);expect((await disabled.signIn()).secureStorage).toBe(false);expect(h.open).not.toHaveBeenCalled();await h.service.signOut();await login(h);vi.spyOn(h.vault,'write').mockRejectedValueOnce(Error('SYNTHETIC PRIVATE ERROR'));expect((await h.service.signOut()).status).toBe('storageError');expect((await h.service.status()).user).toBeNull();
});
it('keeps account login distinct from a failed school lookup and never returns provider diagnostics',async()=>{
 const h=await setup();h.failSchool();await h.service.signIn();h.loop().fire();await vi.waitFor(async()=>expect((await h.service.status()).schoolStatus).toBe('error'));const state=await h.service.status();expect(state.status).toBe('signedIn');expect(state.school).toBeNull();expect(JSON.stringify(state)).not.toContain('SYNTHETIC_PRIVATE_SERVER_ERROR');
});
it('renews through the existing SDK and clears accessible account/school state on expiry errors',async()=>{
 const h=await setup();h.service.dispose();h.service=new AccountService({...h.ports,now:()=>Date.now()+3540000});services.push(h.service);vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});await login(h);const count=h.fetcher.mock.calls.filter(([url])=>String(url).includes('grant_type=refresh_token')).length;await vi.advanceTimersByTimeAsync(1001);await h.service.flush();expect(h.fetcher.mock.calls.filter(([url])=>String(url).includes('grant_type=refresh_token')).length).toBeGreaterThan(count);h.fetcher.mockResolvedValueOnce(Response.json({message:'synthetic expired'},{status:401}));const state=await h.service.refresh();expect(state.status).toBe('expired');expect(state.user).toBeNull();expect(state.school).toBeNull();expect(()=>h.service.schoolSnapshot(state.revision)).toThrow();
});
it('requires current authenticated state and native confirmation before applying the existing school DTO; logout invalidates pending application',async()=>{
 const h=await setup(),store=new SchoolProfileStore(join(h.root,'local-school')),frame={},contents={mainFrame:frame,getURL:()=> 'file:///synthetic'},event={sender:contents,senderFrame:frame},review=vi.fn(async()=>true),handlers=createAccountHandlers(contents,contents.getURL(),h.service,store,review);await login(h);let state=await h.service.status();
 expect(await handlers.applySchool({...event,senderFrame:{}},{accountRevision:state.revision,expectedSchoolRevision:0})).toMatchObject({ok:false});expect(await handlers.applySchool(event,{accountRevision:state.revision,expectedSchoolRevision:0,password:'synthetic'})).toMatchObject({ok:false});expect((await store.load()).document.school).toBeNull();review.mockResolvedValueOnce(false);expect(await handlers.applySchool(event,{accountRevision:state.revision,expectedSchoolRevision:0})).toEqual({ok:true,data:null});expect((await store.load()).document.school).toBeNull();
 expect(await handlers.applySchool(event,{accountRevision:state.revision,expectedSchoolRevision:0})).toMatchObject({ok:true,data:{document:{school}}});expect(review).toHaveBeenCalledWith('applySchool',expect.any(String),expect.any(String));expect((await store.load()).document.school).toEqual(school);state=await h.service.status();review.mockImplementationOnce(async()=>{await h.service.signOut();return true;});expect(await handlers.applySchool(event,{accountRevision:state.revision,expectedSchoolRevision:1})).toMatchObject({ok:false});expect((await store.load()).document.school).toEqual(school);handlers.dispose();
});
it('rejects forged/duplicate/wrong-flow callback parameters and uses a real loopback listener with cleanup',async()=>{
 const expected='http://127.0.0.1:43210/auth/callback/random',flow='synthetic_flow_id';for(const url of [expected+'?code=x&sb_flow_id=wrong',expected+'?code=x&code=y&sb_flow_id='+flow,expected+'?access_token=secret&sb_flow_id='+flow,expected.replace('127.0.0.1','localhost')+'?code=x&sb_flow_id='+flow])expect(parseAccountReturn(url,expected,flow)).toBeNull();expect(parseAccountReturn(expected+'?code=x&sb_flow_id='+flow,expected,flow)?.code).toBe('x');const loop=new AccountLoopback(),callback=vi.fn();try{const redirect=await loop.start(callback,()=>{});loop.arm(flow);expect(new URL(redirect).hostname).toBe('127.0.0.1');const wrong=await fetch(redirect+'?code=x&sb_flow_id=wrong');expect(wrong.status).toBe(400);expect(callback).not.toHaveBeenCalled();const response=await fetch(redirect+'?code=x&sb_flow_id='+flow);expect(response.ok).toBe(true);await vi.waitFor(()=>expect(callback).toHaveBeenCalledOnce());await expect(fetch(redirect)).rejects.toThrow();}finally{loop.close();}
});
it('blocks redirects/overlarge responses and cancels timed requests without revealing upstream contents',async()=>{
 const abort=new AbortController(),mock=vi.fn(async()=>Response.json({private:'not exposed'})),guarded=accountFetch(config,mock as typeof fetch,abort.signal);await expect(guarded('https://evil.test/')).rejects.toThrow();expect(mock).not.toHaveBeenCalled();const redirected=Response.json({});Object.defineProperty(redirected,'redirected',{value:true});await expect(accountFetch(config,async()=>redirected,abort.signal)(config.origin+'/auth/v1/user')).rejects.toThrow('Account network request failed');await expect(accountFetch(config,async()=>new Response('x'.repeat(262145)),abort.signal)(config.origin+'/auth/v1/user')).rejects.toThrow();abort.abort();await expect(guarded(config.origin+'/auth/v1/user')).rejects.toThrow();
});
it('discards an in-flight verified-user reply after logout and prevents old credentials from reappearing on disk',async()=>{
 const h=await setup(),normal=h.fetcher.getMockImplementation()!;let release!:(v:Response)=>void;h.fetcher.mockImplementation(async(input,init)=>new URL(String(input)).pathname==='/auth/v1/user'?new Promise(resolve=>{release=resolve;}):normal(input,init));await h.service.signIn();h.loop().fire();await vi.waitFor(()=>expect(release).toBeTypeOf('function'));await h.service.signOut();release(Response.json({id:id1,email:'old@example.test',user_metadata:{name:'OLD USER'}}));await h.service.flush();expect((await h.service.status()).user).toBeNull();expect((await h.service.status()).school).toBeNull();expect(await h.vault.read()).toEqual({});
});
it('keeps the original local school file if account-school persistence fails',async()=>{
 const h=await setup();await login(h);const root=join(h.root,'school'),normal=new SchoolProfileStore(root);await normal.save({...school,schoolName:'보존할 기존 학교'},0);const before=await readFile(join(root,'school.json')),failing=new SchoolProfileStore(root,async()=>{throw Error('synthetic write denied');}),frame={},contents={mainFrame:frame,getURL:()=> 'file:///synthetic'},event={sender:contents,senderFrame:frame},handlers=createAccountHandlers(contents,contents.getURL(),h.service,failing,async()=>true),state=await h.service.status();expect(await handlers.applySchool(event,{accountRevision:state.revision,expectedSchoolRevision:1})).toMatchObject({ok:false});expect(await readFile(join(root,'school.json'))).toEqual(before);handlers.dispose();
});
it('can recreate account state after renderer invalidation without treating tray hide or a blocked navigation as logout',async()=>{
 const h=await setup();await login(h);const before=await h.service.status(),bytes=await readFile(join(h.root,'account','session.bin'));h.service.suspend();expect(()=>h.service.schoolSnapshot(before.revision)).toThrow();const restored=await h.service.status();expect(restored.user?.id).toBe(id1);expect(restored.school).toEqual(school);expect(await readFile(join(h.root,'account','session.bin'))).toEqual(bytes);expect(restored.revision).toBeGreaterThan(before.revision);
});

it('calendar bridge uses a server-verified current UUID, exposes no credentials, and invalidates pending work on logout',async()=>{
 const h=await setup();await login(h);
 const status=await h.service.calendarStatus();expect(status.identity?.accountId).toBe(id1);
 expect(JSON.stringify(status)).not.toMatch(/access_token|refresh_token|synthetic_signature/);
 const identity=status.identity!;
 let finish!:(value:string)=>void;let signal:AbortSignal|undefined;
 const pending=h.service.withCalendarSession(identity,async context=>{signal=context.signal;expect(context.userId).toBe(id1);expect(context.accessToken).toContain('synthetic_signature');return new Promise<string>(resolve=>{finish=resolve;});});
 await vi.waitFor(()=>expect(finish).toBeTypeOf('function'));
 await h.service.signOut();expect(signal?.aborted).toBe(true);finish('late-result');
 await expect(pending).rejects.toThrow();
 expect((await h.service.calendarStatus()).identity).toBeNull();
 await expect(h.service.withCalendarSession(identity,async()=>true)).rejects.toMatchObject({code:401});
});
it('calendar reads reject a changed server identity instead of trusting a cached session',async()=>{
 const h=await setup();await login(h);const identity=(await h.service.calendarStatus()).identity!;
 h.changeUser();const action=vi.fn(async()=>true);
 await expect(h.service.withCalendarSession(identity,action)).rejects.toMatchObject({code:401});
 expect(action).not.toHaveBeenCalled();
});

it('same-user account verification preserves calendar drafts while logout still invalidates the identity',async()=>{
 const h=await setup();await login(h);const listener=vi.fn(),unsubscribe=h.service.subscribeCalendar(listener);
 const before=await h.service.calendarStatus();await h.service.refresh();
 expect((await h.service.calendarStatus()).identity).toEqual(before.identity);expect(listener).not.toHaveBeenCalled();
 await h.service.signOut();expect(listener).toHaveBeenCalled();unsubscribe();
});

it('recovers callback tokens after a transient user verification failure without a second login',async()=>{
 const h=await setup(),normal=h.fetcher.getMockImplementation()!;let fail=true;
 h.fetcher.mockImplementation(async(input,init)=>{if(new URL(String(input)).pathname==='/auth/v1/user'&&fail){fail=false;return Response.json({message:'PRIVATE must not escape'},{status:499});}return normal(input,init);});
 await h.service.signIn();h.loop().fire();await vi.waitFor(async()=>expect((await h.service.status()).status).toBe('temporaryError'));
 expect((await h.service.status()).diagnostic).toMatchObject({callbackReceived:true,sessionStored:true,verified:false,code:'NETWORK_UNAVAILABLE'});
 const wire=vi.fn(async()=>Response.json({ok:true,value:{protocolVersion:1,userId:id1,generation:0,schoolId:null,expiresAt:Date.now()+600000,hardExpiresAt:Date.now()+43200000,access:{schools:[],capabilities:[]},sessionToken:'dws1_'+'a'.repeat(43)}}));
 const runtime=new DesktopHostedRuntime(h.service,{version:1,enabled:true,origin:'https://bogunon.vercel.app'},wire);
 try{const status=await runtime.status();expect(status).toMatchObject({accountStatus:'signedIn',connected:true});expect(h.open).toHaveBeenCalledTimes(1);expect(h.fetcher.mock.calls.filter(([url])=>String(url).includes('grant_type=pkce'))).toHaveLength(1);expect(wire).toHaveBeenCalledOnce();expect(status.accountDiagnostic?.code).toBe('WORKSPACE_READY');}finally{await runtime.dispose();}
});
it('does not turn a verified login into a logged-out state when legacy school lookup throws',async()=>{
 const h=await setup();h.service.dispose();h.service=new AccountService({...h.ports,client:(...args)=>({...createAccountClient(...args),school:async()=>{throw Error('PRIVATE lookup failure');}})});services.push(h.service);
 await h.service.signIn();h.loop().fire();await vi.waitFor(async()=>expect((await h.service.status()).schoolStatus).toBe('error'));
 expect(await h.service.status()).toMatchObject({status:'signedIn',diagnostic:{verified:true,code:'SCHOOL_QUERY_FAILED'}});expect(JSON.stringify(await h.service.status())).not.toContain('PRIVATE lookup failure');
});
it('identifies rejected callback and failed code exchange without provider data or fabricated success',async()=>{
 const h=await setup();await h.service.signIn();h.loop().callback({flowId:h.loop().flow,error:true,cancelled:true});
 await vi.waitFor(async()=>expect((await h.service.status()).status).toBe('signedOut'));expect((await h.service.status()).diagnostic?.code).toBe('LOGIN_CANCELLED');
 const normal=h.fetcher.getMockImplementation()!;h.fetcher.mockImplementation(async(input,init)=>new URL(String(input)).pathname==='/auth/v1/token'?Response.json({message:'PRIVATE exchange error'},{status:400}):normal(input,init));
 await h.service.signIn();h.loop().fire();await vi.waitFor(async()=>expect((await h.service.status()).status).toBe('signedOut'));
 const state=await h.service.status();expect(state.diagnostic).toMatchObject({stage:'exchange',code:'SESSION_EXCHANGE_FAILED',callbackReceived:true,verified:false});expect(JSON.stringify(state)).not.toContain('PRIVATE exchange error');
});
it('separates secure-storage failure after callback from token-exchange rejection',async()=>{
 const h=await setup();await h.service.signIn();vi.spyOn(h.vault,'write').mockRejectedValueOnce(Error('PRIVATE storage failure'));h.loop().fire();
 await vi.waitFor(async()=>expect((await h.service.status()).status).toBe('signedOut'));expect((await h.service.status()).diagnostic?.code).toBe('SECURE_STORAGE_FAILED');
});
it('retains a verified account on Desktop grant denial and distinguishes school access errors',async()=>{
 const h=await setup();await login(h);
 for(const code of ['UNAUTHENTICATED','DENIED'] as const){
  const runtime=new DesktopHostedRuntime(h.service,{version:1,enabled:true,origin:'https://bogunon.vercel.app'},async()=>Response.json({ok:false,error:{code}},{status:code==='DENIED'?403:401}));
  try{const state=await runtime.status();expect(state).toMatchObject({accountStatus:'signedIn',connected:false,connectionError:code,connectionStage:code==='DENIED'?'membership':'grant'});expect((await h.service.status()).status).toBe('signedIn');expect(Object.keys(await h.vault.read()).length).toBeGreaterThan(0);}finally{await runtime.dispose();}
 }
});
it('writes only bounded credential-free diagnostic codes and refuses untrusted extra fields',async()=>{
 const h=await setup(),root=join(h.root,'diagnostic'),writer=accountDiagnosticWriter(root),safe={at:new Date().toISOString(),stage:'exchange' as const,code:'NONE' as const,callbackReceived:true,sessionStored:false,verified:false};
 expect(()=>safeAccountDiagnostic({...safe,access_token:'PRIVATE'})).toThrow();expect(()=>safeAccountDiagnostic({...safe,code:'PRIVATE_TOKEN'})).toThrow();
 for(let n=0;n<30;n++)await writer(safe);const text=await readFile(join(root,'diagnostics.json'),'utf8'),value=JSON.parse(text);expect(value.events).toHaveLength(24);for(const forbidden of ['access_token','refresh_token','code_verifier','email',id1,'PRIVATE'])expect(text).not.toContain(forbidden);
 await writeFile(join(root,'diagnostics.json'),'PRESERVE ORIGINAL');await expect(writer(safe)).rejects.toThrow();expect(await readFile(join(root,'diagnostics.json'),'utf8')).toBe('PRESERVE ORIGINAL');
});
