import type {AccountState,AccountUser,AccountDiagnostic,AccountDiagnosticEvent,AccountStage,AccountDiagnosticCode} from '../account-protocol.js';
import {validateSchool,type SchoolInfo} from '../school-protocol.js';
import {AccountVault,type AccountEntries} from './account-vault.js';
import {accountFetch,type AccountConfig} from './account-network.js';
import {createAccountClient,type AccountClient} from './account-sdk.js';
import {AccountLoopback,type AccountReturn} from './account-loopback.js';
type Ports={vault:AccountVault;config:AccountConfig|null;fetch:typeof fetch;open:(url:string)=>Promise<void>;client?:typeof createAccountClient;loopback?:()=>AccountLoopback;now?:()=>number;logoutDeadlineMs?:number;diagnostic?:(event:AccountDiagnosticEvent)=>void|Promise<void>};
const LOGOUT_DEADLINE_MS=10000;
class AccountDeadlineError extends Error{}
async function withDeadline<T>(operation:Promise<T>,milliseconds=LOGOUT_DEADLINE_MS):Promise<T>{
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{return await Promise.race([operation,new Promise<never>((_resolve,reject)=>{timer=setTimeout(()=>reject(new AccountDeadlineError()),milliseconds);})]);}
 finally{clearTimeout(timer);}
}
const userDto=(value:unknown):AccountUser=>{const u=value as {id:unknown;email?:unknown;user_metadata?:Record<string,unknown>};if(!u||typeof u.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(u.id))throw Error();const label=(v:unknown)=>typeof v==='string'&&v.length<=256&&!/[\x00-\x1f\x7f]/.test(v)?v:null;return {id:u.id,email:label(u.email),displayName:label(u.user_metadata?.full_name??u.user_metadata?.name)};};
export class AccountService{
 private calendarListeners=new Set<()=>void>();
 private diagnostic:AccountDiagnostic={stage:'idle',code:'NONE',callbackReceived:false,sessionStored:false,verified:false};
 private diagnosticQueue:Promise<void>=Promise.resolve();private revalidation:Promise<void>|undefined;
 private note(stage:AccountStage,code:AccountDiagnosticCode,flags:Partial<Pick<AccountDiagnostic,'callbackReceived'|'sessionStored'|'verified'>>={}){
  if(this.disposed)return;this.diagnostic={...this.diagnostic,...flags,stage,code};this.state={...this.state,diagnostic:{...this.diagnostic}};
  const event={...this.diagnostic,at:new Date().toISOString()};
  if(this.ports.diagnostic)this.diagnosticQueue=this.diagnosticQueue.then(()=>this.ports.diagnostic!(event)).then(()=>{},()=>{});
 }

 private state:AccountState;private epoch=0;private client:AccountClient|null=null;private items:AccountEntries={};private revocationItems:AccountEntries|undefined;private network:AbortController|null=null;private revocation:AbortController|null=null;private loopback:AccountLoopback|null=null;private timer:ReturnType<typeof setTimeout>|undefined;private initial:Promise<void>|undefined;private pending:Promise<void>|undefined;private logoutJob:Promise<void>|undefined;private disposed=false;
 constructor(private ports:Ports){this.state={status:'signedOut',configured:!!ports.config,secureStorage:ports.vault.available,revision:0,user:null,school:null,schoolStatus:'none',message:!ports.config?'기존 Supabase 공개 클라이언트 빌드 설정이 필요합니다.':!ports.vault.available?'Windows 보안 저장소를 사용할 수 없습니다.':''};}
 private publish(patch:Partial<AccountState>){const previous=this.state;this.state={...this.state,...patch,revision:this.state.revision+1};
  // School/display updates and a successful same-user token refresh must not discard an open calendar draft.
  if(previous.status!==this.state.status||previous.user?.id!==this.state.user?.id)for(const listener of this.calendarListeners){try{listener();}catch{}}
 }
 private fresh(ticket:number){if(this.disposed||ticket!==this.epoch)throw Error('Canceled account operation');}
 private reset(){this.epoch++;clearTimeout(this.timer);this.loopback?.close();this.loopback=null;this.network?.abort();this.network=null;this.revocation?.abort();this.revocation=null;void this.client?.stop();this.client=null;this.items={};this.revocationItems=undefined;}
 private async makeClient(){const ticket=this.epoch;try{this.items=await this.ports.vault.read();}catch{if(ticket===this.epoch)this.note('storage','SECURE_STORAGE_FAILED');throw Error('Account storage unavailable');}this.fresh(ticket);
  if(Object.keys(this.items).some(key=>key.endsWith('-auth-token')))this.note('verification','NONE',{sessionStored:true});this.network=new AbortController();
  const storage={getItem:async(key:string)=>{this.fresh(ticket);return this.items[key]??null;},setItem:async(key:string,value:string)=>{this.fresh(ticket);const next={...this.items,[key]:value};try{await this.ports.vault.write(next,()=>this.fresh(ticket));}catch{if(ticket===this.epoch)this.note('storage','SECURE_STORAGE_FAILED');throw Error('Account storage unavailable');}this.fresh(ticket);this.items=next;if(key.endsWith('-auth-token'))this.note('verification','NONE',{sessionStored:true});},removeItem:async(key:string)=>{this.fresh(ticket);const next={...this.items};delete next[key];try{await this.ports.vault.write(next,()=>this.fresh(ticket));}catch{if(ticket===this.epoch)this.note('storage','SECURE_STORAGE_FAILED');throw Error('Account storage unavailable');}this.fresh(ticket);this.items=next;}};
  this.client=(this.ports.client??createAccountClient)(this.ports.config!,storage,accountFetch(this.ports.config!,this.ports.fetch,this.network.signal));return this.client;
 }
 async initialize(){this.initial??=(async()=>{const ticket=this.epoch;if(!this.ports.config||!this.ports.vault.available)return;try{await this.makeClient();await this.check();}catch{if(!this.disposed&&ticket===this.epoch)this.publish({status:'storageError',user:null,school:null,message:'저장된 계정 연결을 복원하지 못했습니다. 기존 암호화 파일은 자동 초기화하지 않습니다.'});}})();await this.initial;}
 async status(){await this.initialize();return structuredClone(this.state);}
 private async check(){const ticket=this.epoch,client=this.client;if(!client)return;this.note('verification','NONE',{verified:false});try{const session=await client.session();this.fresh(ticket);if(session.error)throw session.error;if(!session.data.session){this.note('verification',this.diagnostic.callbackReceived||this.diagnostic.sessionStored?'SESSION_MISSING':'NONE');this.publish({status:'signedOut',user:null,school:null,schoolStatus:'none',message:''});return;}
  if(!Number.isFinite(session.data.session.expires_at)||session.data.session.expires_at!*1000<=(this.ports.now??Date.now)())throw {status:401};
  const verified=await client.user();this.fresh(ticket);if(verified.error||!verified.data.user)throw verified.error;const user=userDto(verified.data.user);if(user.id!==session.data.session.user.id)throw Error();
  this.note('ready','SIGNED_IN',{verified:true});
  this.publish({status:'signedIn',user,school:null,schoolStatus:'none',message:'BOGUNON 계정을 확인했습니다. 학교 업무 시스템 로그인과 별개입니다.'});
  try{const result=await client.school(user.id);this.fresh(ticket);if(this.state.user?.id!==user.id)throw Error();
  if(result.error){this.note('school','SCHOOL_QUERY_FAILED');this.publish({school:null,schoolStatus:'error',message:'계정은 연결됐지만 등록 학교 조회에 실패했습니다. 기존 로컬 학교는 유지됩니다.'});}
  else if(!result.data)this.publish({school:null,schoolStatus:'none',message:'계정에 등록된 학교가 없습니다. NEIS 검색으로 선택할 수 있습니다.'});
  else{try{const r=result.data,school=validateSchool({officeCode:r.neis_office_code?.trim(),schoolCode:r.neis_school_code?.trim(),schoolName:r.neis_school_name?.trim(),officeName:r.neis_office_name?.trim()});this.publish({school,schoolStatus:'ready'});}catch{this.publish({school:null,schoolStatus:'incomplete',message:'계정의 학교 코드·교육청 정보가 불완전하거나 미지원입니다. 로컬 설정을 유지하고 NEIS 검색을 사용하세요.'});}}
  }catch{this.fresh(ticket);this.note('school','SCHOOL_QUERY_FAILED');this.publish({school:null,schoolStatus:'error',message:'계정은 연결됐지만 등록 학교 조회에 실패했습니다. 기존 로컬 학교는 유지됩니다.'});}
  const delay=Math.max(1000,(session.data.session.expires_at! *1000)-(this.ports.now??Date.now)()-60000);clearTimeout(this.timer);this.timer=setTimeout(()=>{this.pending=this.renew();void this.pending;},Math.min(delay,2147483647));this.timer.unref?.();
 }catch(error){if(ticket===this.epoch&&!this.disposed){clearTimeout(this.timer);const status=(error as {status?:number})?.status;this.note('verification',status===499?'NETWORK_UNAVAILABLE':status===400||status===401||status===403?'SESSION_EXPIRED':'SESSION_VERIFY_FAILED',{verified:false});this.publish({status:status===400||status===401||status===403?'expired':'temporaryError',user:null,school:null,schoolStatus:'none',message:'계정 세션을 확인하지 못했습니다. 만료·연결 오류 시 새로 확인하거나 다시 로그인해 주세요. 기존 로컬 데이터는 유지됩니다.'});}}}
 private async renew(){const ticket=this.epoch;try{const result=await this.client?.refresh();this.fresh(ticket);if(result?.error)throw result.error;await this.check();}catch(error){if(ticket===this.epoch&&!this.disposed)this.publish({status:(error as {status?:number})?.status===499?'temporaryError':'expired',user:null,school:null,schoolStatus:'none',message:'세션 갱신에 실패했습니다. 연결을 다시 확인하거나 로그인해 주세요.'});}}
 async refresh(){await this.initialize();if(this.state.status==='signingIn'||this.state.status==='signingOut')return this.status();this.revalidation??=this.check().finally(()=>{this.revalidation=undefined;});await this.revalidation;return structuredClone(this.state);}
 async signIn(){await this.initialize();await this.logoutJob;if(!this.ports.config||!this.ports.vault.available||this.state.status==='signingIn'||this.state.status==='storageError')return structuredClone(this.state);
  await this.signOut();if((this.state as AccountState).status==='storageError')return structuredClone(this.state);const ticket=this.epoch;this.note('browser','NONE',{callbackReceived:false,sessionStored:false,verified:false});this.publish({status:'signingIn',user:null,school:null,schoolStatus:'none',message:'기본 브라우저에서 Google 계정을 선택하세요. 운영 Supabase의 loopback callback 허용 설정이 필요할 수 있습니다.'});
  try{const client=await this.makeClient();this.loopback=(this.ports.loopback??(()=>new AccountLoopback()))();const redirect=await this.loopback.start(value=>{this.pending=this.complete(value,ticket);void this.pending;},()=>{if(ticket===this.epoch){this.note('callback','CALLBACK_TIMEOUT');void this.cancel();}});this.fresh(ticket);const start=await client.start(redirect);this.fresh(ticket);if(start.error||!start.data.url||!start.data.flowId)throw Error();const url=new URL(start.data.url),back=new URL(url.searchParams.get('redirect_to')??'');
   if(url.username||url.password||url.hash||url.port||new Set(url.searchParams.keys()).size!==url.searchParams.size||[...url.searchParams.keys()].some(key=>!['provider','redirect_to','code_challenge','code_challenge_method','prompt','skip_http_redirect'].includes(key))||url.origin!==this.ports.config.origin||url.pathname!=='/auth/v1/authorize'||url.searchParams.get('provider')!=='google'||url.searchParams.get('code_challenge_method')?.toLowerCase()!=='s256'||!/^[A-Za-z0-9_-]{43}$/.test(url.searchParams.get('code_challenge')??'')||back.origin+back.pathname!==redirect||back.searchParams.get('sb_flow_id')!==start.data.flowId||back.searchParams.size!==1||back.hash)throw Error();
   this.loopback.arm(start.data.flowId);await this.ports.open(url.href);this.fresh(ticket);
  }catch{if(ticket===this.epoch)await this.cancel('로그인 페이지를 안전하게 열지 못했습니다. 공개 설정·공식 callback 허용 목록·기본 브라우저를 확인하세요.');}return structuredClone(this.state);
 }
 private async complete(value:AccountReturn,ticket:number){
  try{
   this.fresh(ticket);this.note('callback','NONE',{callbackReceived:true});
   if(value.error||!value.code){this.note('callback',value.cancelled?'LOGIN_CANCELLED':'CALLBACK_REJECTED');await this.cancel();return;}
   this.note('exchange','NONE');
   const result=await this.client!.exchange(value.code,value.flowId);this.fresh(ticket);
   if(result.error)throw result.error;
   await this.check();
  }catch(error){if(ticket===this.epoch){
   if(this.diagnostic.code!=='SECURE_STORAGE_FAILED')this.note('exchange',(error as {status?:number})?.status===499?'NETWORK_UNAVAILABLE':'SESSION_EXCHANGE_FAILED');
   await this.cancel('로그인 응답은 받았지만 계정 세션 교환 또는 보안 저장을 완료하지 못했습니다. 연결 진단 단계를 확인해 주세요.');
  }}
 }
 async cancel(message='계정 로그인을 취소했거나 대기 시간이 만료됐습니다. 기존 로컬 학교와 업무는 유지됩니다.'){
  if(this.state.status!=='signingIn')return structuredClone(this.state);this.reset();try{await this.ports.vault.write({});this.publish({status:'signedOut',user:null,school:null,schoolStatus:'none',message});}catch{this.publish({status:'storageError',user:null,school:null,schoolStatus:'none',message:'이 PC의 로그인 임시 정보를 지우지 못했습니다. 연결 해제를 다시 시도하세요.'});}return structuredClone(this.state);
 }
 async signOut(){await this.initialize();if(this.logoutJob){await this.logoutJob;return structuredClone(this.state);}const previous={...(this.revocationItems??this.items)},wasSignedIn=!!this.state.user||Object.keys(previous).length>0,deadline=this.ports.logoutDeadlineMs??LOGOUT_DEADLINE_MS;this.reset();this.note('idle','NONE',{callbackReceived:false,sessionStored:false,verified:false});this.revocationItems=Object.keys(previous).length>0?previous:undefined;this.publish({status:'signingOut',user:null,school:null,schoolStatus:'none',message:'이 PC의 보안 저장소와 서버 세션 연결을 해제하는 중입니다.'});
  this.logoutJob=(async()=>{try{await withDeadline(this.ports.vault.write({}),deadline);}catch{this.items={...previous};this.publish({status:'storageError',message:'보안 저장소에서 세션 삭제를 확인하지 못했습니다. 앱은 계속 사용할 수 있으며 로그아웃을 다시 시도해 주세요.'});return;}
   if(!wasSignedIn||!this.ports.config){this.revocationItems=undefined;this.publish({status:'signedOut',message:'이 PC에서 로그아웃했습니다. 확인해 적용한 로컬 학교·주소·업무는 유지됩니다.'});return;}
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),deadline);this.revocation=controller;
   const memory={...previous},client=(this.ports.client??createAccountClient)(this.ports.config,{getItem:async k=>memory[k]??null,setItem:async(k,v)=>{memory[k]=v;},removeItem:async k=>{delete memory[k];}},async(input,init)=>{const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;if(new URL(url).pathname!=='/auth/v1/logout')throw Error();return accountFetch(this.ports.config!,this.ports.fetch,controller.signal)(input,init);});
   try{const result=await withDeadline(client.logout(),deadline);if(result.error)throw result.error;this.revocationItems=undefined;this.publish({status:'signedOut',message:'이 PC와 서버 세션에서 로그아웃했습니다. 확인해 적용한 로컬 학교·주소·업무는 유지됩니다.'});}
   catch{if(!this.disposed)this.publish({status:'temporaryError',message:'이 PC의 로그인 정보는 삭제했지만 서버 세션 폐기는 확인하지 못했습니다. 네트워크를 확인한 뒤 로그아웃을 다시 시도할 수 있습니다.'});}
   finally{void client.stop().catch(()=>{});clearTimeout(timer);if(this.revocation===controller)this.revocation=null;}
  })();try{await this.logoutJob;}finally{this.logoutJob=undefined;}return structuredClone(this.state);
 }
 recordWorkspaceConnection(outcome:'ready'|'denied'|'failed'){if(this.state.status==='signedIn')this.note(outcome==='denied'?'membership':'grant',outcome==='ready'?'WORKSPACE_READY':outcome==='denied'?'SCHOOL_ACCESS_DENIED':'GRANT_FAILED');}
 subscribeCalendar(listener:()=>void){this.calendarListeners.add(listener);return()=>this.calendarListeners.delete(listener);}
 async calendarStatus(){await this.initialize();return {configured:this.state.configured,status:this.state.status,identity:this.state.status==='signedIn'&&this.state.user?{accountId:this.state.user.id,epoch:this.epoch}:null};}
 async withCalendarSession<T>(identity:{accountId:string;epoch:number},action:(context:{userId:string;accessToken:string;signal:AbortSignal})=>Promise<T>):Promise<T>{
  await this.initialize();
  const deny=()=>Object.assign(Error('BOGUNON 계정 연결을 다시 확인해 주세요.'),{code:401});
  if(identity.epoch!==this.epoch||this.state.status!=='signedIn'||this.state.user?.id!==identity.accountId||!this.client||!this.network)throw deny();
  const ticket=this.epoch,client=this.client;
  let session=await client.session();this.fresh(ticket);
  if(session.error||!session.data.session)throw deny();
  if((session.data.session.expires_at??0)*1000<=(this.ports.now??Date.now)()+30000){
   await this.renew();this.fresh(ticket);session=await client.session();this.fresh(ticket);
  }
  const current=session.data.session;
  const verified=await client.user();this.fresh(ticket);
  if(session.error||!current||!Number.isFinite(current.expires_at)||verified.error||!verified.data.user||current.user.id!==identity.accountId||
   userDto(verified.data.user).id!==identity.accountId||this.state.status!=='signedIn'||
   (current.expires_at??0)*1000<=(this.ports.now??Date.now)()||typeof current.access_token!=='string'||!current.access_token||this.network.signal.aborted)throw deny();
  const reply=await action({userId:identity.accountId,accessToken:current.access_token,signal:this.network.signal});
  this.fresh(ticket);if(this.state.user?.id!==identity.accountId||this.state.status!=='signedIn')throw deny();
  return reply;
 }
 schoolSnapshot(revision:number){if(this.state.status!=='signedIn'||this.state.revision!==revision||!this.state.user||!this.state.school)throw Error('Account school is not current');return {userId:this.state.user.id,school:structuredClone(this.state.school)};}
 guardSchool(revision:number,userId:string,school:SchoolInfo){const current=this.schoolSnapshot(revision);if(current.userId!==userId||JSON.stringify(current.school)!==JSON.stringify(school))throw Error();}
 suspend(){if(this.disposed)return;this.reset();this.initial=undefined;this.publish({status:'signedOut',user:null,school:null,schoolStatus:'none',message:'화면 연결이 바뀌어 계정 상태를 다시 확인합니다.'});}
 dispose(){this.disposed=true;this.calendarListeners.clear();this.reset();this.state={...this.state,user:null,school:null,status:'signedOut'};}
 async flush(){try{await withDeadline((async()=>{await Promise.allSettled([this.pending,this.logoutJob,this.ports.vault.flush()]);await this.diagnosticQueue;})(),this.ports.logoutDeadlineMs??LOGOUT_DEADLINE_MS);}catch(error){if(!(error instanceof AccountDeadlineError))throw error;}}
}
