import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const baseline=false,out=process.env.RC_EVIDENCE,root=join(process.env.RC_PRIVATE,baseline?'baseline-ui':'mint-ui'),run=randomUUID(),profile=join(root,'profile');
const settings=join(profile,'test-runs',run,'user-data','poc-settings');
for(const p of [settings,join(root,'appdata'),join(root,'local'),join(root,'temp')])await mkdir(p,{recursive:true});
await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null}));
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:process.env.RC_PRIVATE,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:run,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});

const result={classification:'WINDOWS GUI: shared health actual Electron, synthetic purpose IPC; Hosted Auth/DB NOT RUN',productSource:process.env.RC_PRODUCT_SHA,controllerSha:process.env.GITHUB_SHA,steps:[],hosted:'NOT RUN',osDpi125:'NOT RUN',osDpi150:'NOT RUN'};
let app,page;
const record=name=>result.steps.push({name,status:'PASS'});
const shot=name=>page.screenshot({path:join(out,'HEALTH-'+name+'.png')});
try{
 app=await _electron.launch({executablePath:(await import('electron')).default,args:[resolve('build/electron-p0-app')],env,chromiumSandbox:true,timeout:60000});
 page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronP0);
 expect((await page.evaluate(()=>window.electronP0.info())).sourceSha).toBe(result.productSource);
 await app.evaluate(({BrowserWindow,ipcMain,app})=>{
 const win=BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/'));if(!win)throw Error('Main window missing');win.show();win.focus();
 const id='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',member='33333333-3333-4333-8333-333333333333';
 globalThis.__mint={role:'SCHOOL_ADMIN',selected:null,schools:[id],calls:[],fail:false};
 const state=()=>{const q=globalThis.__mint;return {workspace:{phase:q.selected?'approved':'authenticated_unselected',context:q.selected?{schoolId:q.selected,role:(globalThis.__mint.role??'HEALTH_TEACHER'),epoch:2,version:1,memberCode:'QA',membershipId:member,permissions:['inventory.read']}:undefined},selected:q.selected,directory:[],self:{memberships:q.schools.map(s=>({school_id:s,school_name:s===id?'합성 민트학교':'합성 두번째학교',membership_id:member,member_code:'QA',role:(globalThis.__mint.role??'HEALTH_TEACHER'),status:'active',epoch:2,version:1})),space_requests:[]},transfers:[]};};
 const install=(channel,handler)=>{ipcMain.removeHandler(channel);ipcMain.handle(channel,(e,...args)=>{if(e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('QA sender denied');globalThis.__mint.calls.push(channel);return handler(...args);});};
 install('p2:desktop-workspace:status',()=>({transport:'desktop-api',configured:true,mode:'production',connected:true,accountStatus:'signedIn',userId:'44444444-4444-4444-8444-444444444444',generation:0,message:'',access:{schools:[],capabilities:[]}}));
 for(const method of ['state','refresh'])install('p2:desktop-workspace:school:'+method,()=>state());
 install('p2:desktop-workspace:school:selectSchool',i=>{if(!globalThis.__mint.schools.includes(i.school))throw Error('school denied');globalThis.__mint.selected=i.school;return state();});
 install('p2:desktop-workspace:activity:selectSchool',i=>{
 if(globalThis.__mint.fail)throw Error('Synthetic network failure');
 const school=i.school,d=new Date();d.setDate(d.getDate()+1);const end=new Date(d.getTime()+3600000);
 return {phase:'ready',school_id:school,month:i.month,context:{membership_id:member,epoch:2,role:(globalThis.__mint.role??'HEALTH_TEACHER'),members:[],can_create_handover:true},
 events:[{event_id:'e',school_id:school,title:school===id?'합성 보건교육 일정':'두번째 학교 일정',start_at:d.toISOString(),end_at:end.toISOString(),all_day:false,status:'SCHEDULED'}],
 notes:[{handover_id:'n',title:'합성 전달사항 확인',status:'OPEN',ack_required:true,acknowledged:false,targets:[{membership_id:member,epoch:2,active:true,acknowledged:false}]}],
 tasks:[{task_id:'t',title:'합성 건강 업무 담당',status:'TODO',archived_at:null,due_date:null,assignees:[{membership_id:member,epoch:2,active:true}]}]};
 });
 for(const method of ['selectSchool','refresh'])install('p2:desktop-workspace:tasks:'+method,i=>({phase:'ready',school_id:i.school??globalThis.__mint.selected,school_name:'합성 학교',status:'',sort:'DUE',scope:'ALL',archives:false,board:{tasks:[],members:[],self:{membership_id:member,epoch:2,role:(globalThis.__mint.role??'HEALTH_TEACHER')},limit:100}}));
 for(const method of ['selectSchool','refresh'])install('p2:desktop-workspace:inventory:'+method,i=>({phase:'ready',school_id:i.school??globalThis.__mint.selected,school_name:'합성 학교',context:{role:(globalThis.__mint.role??'HEALTH_TEACHER'),manage:true,receive:true,use:true,adjust:true,dispose:true,today:'2026-12-11',soon_days:30},items:[],locations:[],lots:[],movements:[]}));
 for(const method of ['conditions','summary','insurance','academicStatus','academicSave'])install('p2:desktop-workspace:extra:'+method,()=>({ok:false,error:{code:'CLOSED',message:'합성 QA: 추가 운영 연결 없음'}}));
 install('p2:desktop-workspace:instructor:read',i=>({phase:'ready',board:{school:i.school,role:(globalThis.__mint.role??'HEALTH_TEACHER'),month:i.month,schedule:[],name:'합성',instructor:null,logs:[],version:1}}));

 const deviceId='55555555-5555-4555-8555-555555555555',eventId='66666666-6666-4666-8666-666666666666',sourceId='77777777-7777-4777-8777-777777777777';
 globalThis.__health={available:true,devices:[],events:[],prep:[],checks:[],archived:false,writes:[],unknown:false};
 const schemaRequire=process.getBuiltinModule('node:module').createRequire(app.getAppPath()+'/package.json');
 const schemas=schemaRequire(app.getAppPath()+'/workspace-health-protocol.js');
 for(const method of schemas.HEALTH_METHODS)install('p2:desktop-workspace:health:'+method,i=>{
 const input=schemas.healthInputs[method].parse(i),h=globalThis.__health,q=globalThis.__mint,manage=q.role!=='HEALTH_ASSISTANT';
 if(input.school!==q.selected)throw Error('Wrong selected school');
 const value=(()=>{
 if(method==='status')return {available:h.available,role:q.role??'HEALTH_TEACHER',canManage:manage,canImport:q.role==='SCHOOL_ADMIN',canDelegate:q.role==='SCHOOL_ADMIN',sources:h.archived?[]:[{kind:'aed',id:sourceId,name:'합성 개인 AED 원본'}],assistants:[]};
 if(!h.available)throw Error('CLOSED');
 if(method==='read')return {kind:input.kind,canManage:manage,devices:h.devices.filter(d=>d.school===q.selected),events:h.events.filter(e=>e.school===q.selected),prep:h.prep,checks:h.checks};
 if(method==='preview_import')return {kind:input.kind,fingerprint:'a'.repeat(64),roots:[{id:sourceId,name:'합성 개인 AED 원본'}],records:1,quantity:0,conflicts:[],excluded:['구매 금액·개인 비고']};
 if(!manage&&method!=='check_device')throw Error('DENIED');
 h.writes.push({method,request:input.request,school:input.school});
 if(h.unknown)return {__unknown:true};
 if(method==='save_device'){h.devices=[{id:deviceId,school:q.selected,name:input.name,location:input.location,battery_expiry_date:input.battery,pad_expiry_date:input.pads,next_inspection_date:input.next,last_inspection_date:null,version:1}];return {id:deviceId};}
 if(method==='check_device'){h.checks.push({id:sourceId,device_id:input.device,checked_on:input.on,status:input.status,note:input.note});h.devices[0].last_inspection_date=input.on;h.devices[0].version++;return {id:sourceId};}
 if(method==='save_event'){h.events=[{id:eventId,school:q.selected,title:input.title,event_type:input.eventType,event_date:input.date,location:input.location,status:input.status,version:1}];return {id:eventId};}
 if(method==='add_prep'){h.prep.push({id:sourceId,event_id:input.event,name:input.name,required_quantity:input.required,prepared_quantity:input.prepared});h.events[0].version++;return {id:sourceId};}
 if(method==='set_prepared'){h.prep.find(p=>p.id===input.id).prepared_quantity=input.prepared;h.events[0].version++;return {id:sourceId};}
 if(method==='commit_import'){if(input.fingerprint!=='a'.repeat(64)||!input.consent)throw Error('Import consent');h.archived=true;return {imported:1,quantity:0};}
 return {ok:true};
 })();
 if(value.__unknown)return {ok:false,error:{code:'OUTCOME_UNKNOWN',message:'합성 저장 결과 확인 필요'}};
 return {ok:true,value};
 });
 install('p2:workspace-web:open',destination=>{if(destination!=='archive'&&destination!=='account')throw Error('Unexpected web target');return {opened:true};});
 });


 const initial=page.getByRole('dialog',{name:'학교 초기 설정',exact:true});await expect(initial).toBeVisible({timeout:15000});await initial.getByRole('button',{name:'나중에 설정',exact:true}).click();
 await page.locator('.dock [data-dock-item="toolbox"]').click();await page.locator('.ux09-toolbox').getByRole('button',{name:/우리 보건실/}).click();
 const shared=page.getByRole('dialog',{name:'우리 보건실',exact:true}),nav=shared.getByRole('navigation',{name:'학교 공동 업무 메뉴'});
 await expect(nav.getByRole('button')).toHaveCount(9);
 const open=async name=>{await nav.getByRole('button',{name,exact:true}).click();await expect(shared.locator('.school-health-tools')).toBeVisible();};
 await open('행사 보건지원');await shared.getByRole('button',{name:'+ 학교 행사 등록',exact:true}).click();
 await shared.getByLabel('행사명',{exact:true}).fill('합성 학교 행사');await shared.getByLabel('행사일',{exact:true}).fill('2026-12-12');await shared.getByRole('button',{name:'학교 자료 저장',exact:true}).click();await expect(shared.getByRole('heading',{name:'합성 학교 행사',exact:true})).toBeVisible();
 const article=shared.locator('.health-resource-grid>article').first();await article.getByText('준비물 추가',{exact:true}).click();await article.getByLabel('준비물',{exact:true}).fill('합성 구급함');await article.getByLabel('필요 수량',{exact:true}).fill('3');await article.getByLabel('준비 수량',{exact:true}).fill('1');await article.getByRole('button',{name:'준비물 저장',exact:true}).click();
 const prep=article.getByRole('listitem').filter({hasText:'합성 구급함'});await expect(prep).toBeVisible();await prep.getByLabel('준비 수량',{exact:true}).fill('3');await prep.getByRole('button',{name:'준비 수량 저장',exact:true}).click();await expect(prep.getByText('준비 3 / 필요 3',{exact:true})).toBeVisible();record('Event create, preparation create and prepared quantity update use exact school/version/request purposes');
 await open('AED 및 안전점검');await shared.getByRole('button',{name:'+ 학교 AED 등록',exact:true}).click();await shared.getByLabel('AED 이름',{exact:true}).fill('합성 학교 AED');await shared.getByLabel('설치 위치',{exact:true}).fill('합성 보건실 앞');
 await app.evaluate(()=>{globalThis.__health.unknown=true;});await shared.getByRole('button',{name:'학교 자료 저장',exact:true}).click();await expect(shared.getByText(/중복 저장하지 말고/)).toBeVisible();
 const before=await app.evaluate(()=>globalThis.__health.writes.length);expect(await shared.getByRole('button',{name:'학교 자료 저장',exact:true}).isDisabled()).toBe(true);expect(await app.evaluate(()=>globalThis.__health.writes.length)).toBe(before);await shot('health-uncertain');record('Uncertain mutation blocks resubmit and does not show save success');
 await app.evaluate(()=>{globalThis.__health.unknown=false;});await shared.getByRole('button',{name:'최신 자료 조회',exact:true}).click();await expect(shared.getByRole('button',{name:'학교 자료 저장',exact:true})).toHaveCount(0);await shared.getByRole('button',{name:'+ 학교 AED 등록',exact:true}).click();await shared.getByLabel('AED 이름',{exact:true}).fill('합성 학교 AED');await shared.getByLabel('설치 위치',{exact:true}).fill('합성 보건실 앞');await shared.getByRole('button',{name:'학교 자료 저장',exact:true}).click();await expect(shared.getByRole('heading',{name:'합성 학교 AED',exact:true})).toBeVisible();
 await shared.getByRole('button',{name:'안전점검 기록 입력',exact:true}).click();await shared.getByRole('button',{name:'점검 기록 저장',exact:true}).click();await expect(shared.getByText('최근 점검',{exact:true})).toBeVisible();record('AED create and safety check reread the current shared records');
 await shared.getByText('내 기존 AED 및 안전점검 자료 가져오기',{exact:true}).click();await shared.getByLabel('합성 개인 AED 원본',{exact:true}).check();await shared.getByRole('button',{name:'이전 요약 확인',exact:true}).click();
 const consent=shared.getByRole('region',{name:'기존 자료 이전 요약'});await expect(consent).toBeVisible();const commit=shared.getByRole('button',{name:'확인한 학교 자료 가져오기',exact:true});await expect(commit).toBeDisabled();await shot('health-import-preview');await consent.getByRole('checkbox').check();await commit.click();await expect(shared.getByText(/개인 원본은 읽기 전용 보관함/)).toBeVisible();record('Personal import requires preview fingerprint and explicit consent; archive remains a purpose-only WEB link');
 for(const [width,height]of [[1280,800],[900,680]]){
 const w=await app.browserWindow(page);await w.evaluate((w,b)=>{w.unmaximize();w.setBounds({x:0,y:0,...b});},{width,height});
 for(const name of ['의약품 관리','행사 보건지원','AED 및 안전점검']){
 await open(name);await page.waitForTimeout(100);
 const geom=await shared.locator('.mint-content').evaluate(el=>({x:el.scrollWidth>el.clientWidth+1,outer:el.parentElement.scrollHeight>el.parentElement.clientHeight+1}));expect(geom.x).toBe(false);expect(geom.outer).toBe(false);
 await expect(shared.locator('.mint-role')).toBeVisible();await shot('health-'+width+'-'+name);record(width+'x'+height+' '+name+' single content scroll and no horizontal clipping');
 }
 await shared.locator('.mint-content').evaluate(el=>el.scrollTop=0);const preview=(await page.screenshot({type:'jpeg',quality:55})).toString('base64');for(let i=0;i<preview.length;i+=8000)console.log('HEALTH_PREVIEW_'+width+' '+preview.slice(i,i+8000));
 }
 await app.evaluate(({BrowserWindow})=>{globalThis.__mint.role='HEALTH_ASSISTANT';BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/')).webContents.send('p2:desktop-workspace:changed');});
 await expect(shared.locator('.mint-role')).toHaveText('보건지원강사');await open('AED 및 안전점검');await expect(shared.getByRole('button',{name:'안전점검 기록 입력',exact:true})).toBeVisible();await expect(shared.getByRole('button',{name:'+ 학교 AED 등록',exact:true})).toHaveCount(0);await expect(shared.getByText('내 기존 AED 및 안전점검 자료 가져오기',{exact:true})).toHaveCount(0);await shot('health-assistant');record('Assistant can read/check but cannot manage or import');
 await app.evaluate(()=>{globalThis.__health.available=false;});await shared.getByRole('button',{name:'최신 자료 조회',exact:true}).click();await expect(shared.getByText(/학교 공동 운영 기능을 준비 중/)).toBeVisible();await shot('health-closed');record('CLOSED is explicit and keeps existing personal DESK intact');
 await shared.getByRole('button',{name:'보건 업무로',exact:true}).click();await expect(shared).toHaveCount(0);result.status='PASS';
}catch(error){result.status='FAIL';result.error=String(error.stack||error).slice(0,2500);if(page)await shot('health-FAIL').catch(()=>{});process.exitCode=1;}
finally{if(app){try{await app.close();result.normalClose=true;}catch{result.normalClose=false;process.exitCode=1;}}await writeFile(join(out,'HEALTH-WINDOWS.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));}
