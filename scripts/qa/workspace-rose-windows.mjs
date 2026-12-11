import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
const baseline=false,out=process.env.RC_EVIDENCE,root=join(process.env.RC_PRIVATE,'rose-ui'),run=randomUUID(),profile=join(root,'profile');
const settings=join(profile,'test-runs',run,'user-data','poc-settings');
for(const p of [settings,join(root,'appdata'),join(root,'local'),join(root,'temp')])await mkdir(p,{recursive:true});
await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null}));
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'local'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:process.env.RC_PRIVATE,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:run,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});

const result={classification:'WINDOWS GUI: Rose presentation only, actual Electron with synthetic purpose data; no Hosted auth/write',productSource:process.env.RC_PRODUCT_SHA,controllerSha:process.env.GITHUB_SHA,steps:[],hosted:'NOT RUN',osDpi125:'NOT RUN',osDpi150:'NOT RUN'};
let app,page;
const record=name=>result.steps.push({name,status:'PASS'});
const shot=name=>page.screenshot({path:join(out,'ROSE-'+name+'.png')});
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

 install('p2:instructor-files:stampRead',()=>({ok:true,status:'ready',data:null}));
 globalThis.__rose={mode:'signedOut'};
 install('p2:desktop-workspace:status',()=>({transport:'desktop-api',configured:true,mode:globalThis.__rose.mode==='temporaryError'?'unavailable':'production',connected:globalThis.__rose.mode==='connected',accountStatus:globalThis.__rose.mode==='connected'?'signedIn':globalThis.__rose.mode,userId:'44444444-4444-4444-8444-444444444444',generation:0,message:globalThis.__rose.mode==='temporaryError'?'합성 연결 오류':'',access:{schools:[],capabilities:[]}}));
 install('p2:desktop-workspace:school:signIn',()=>{globalThis.__rose.signInCalls=(globalThis.__rose.signInCalls??0)+1;return state();});
 const ins='88888888-8888-4888-8888-888888888888',period='99999999-9999-4999-8999-999999999999';
 install('p2:desktop-workspace:instructor:read',i=>{
 const month=i.month,person={id:ins,name:'합성 UI 강사',subject:'보건업무 지원',weeklyHours:14,hourlyRate:30000,monthlyInsurance:45000,weeklyHourLimit:14.5,monthlyHourLimit:59,totalBudget:200000,operationStartDate:month+'-01',operationEndDate:month+'-28'};
 const logs=[8,9,10,11].map((day,n)=>({id:'a'+n,instructorId:ins,date:month+'-'+String(day).padStart(2,'0'),startTime:'09:00',endTime:'12:00',note:null}));
 return {phase:'ready',board:{school:i.school,role:'SCHOOL_ADMIN',month,version:2,name:person.name,instructor:person,instructors:[person],budgetPeriod:{id:period,startDate:month+'-01',endDate:month+'-28',totalBudget:200000},budgetPeriods:[],settlements:[],logs,schedule:logs.map(l=>({...l,hours:3})),plannedLogs:[],plannedSchedule:[]}};
 });
 install('p2:desktop-workspace:extra:summary',i=>({ok:true,value:{summary:{rows:[{month:i.month,instructorId:ins,name:'합성 UI 강사',actualHours:12,plannedHours:2,wages:360000,insurance:45000,total:405000,cumulative:405000,remaining:-205000}],totalBudget:200000,actualTotal:405000,plannedTotal:60000,remaining:-205000,expectedRemaining:-265000,usageRate:202.5},additional:{feasibleHours:0,reason:'합성 예산 부족'}}}));
 install('p2:desktop-workspace:extra:conditions',()=>({ok:true,value:{version:2,conditions:[]}}));
 install('p2:desktop-workspace:extra:academicStatus',()=>({ok:true,value:{available:false,version:1,fingerprint:'a'.repeat(64),periods:[],contracts:[]}}));
 });



 const initial=page.getByRole('dialog',{name:'학교 초기 설정',exact:true});await expect(initial).toBeVisible();await initial.getByRole('button',{name:'나중에 설정',exact:true}).click();
 await page.locator('.dock [data-dock-item="toolbox"]').click();await page.locator('.ux09-toolbox').getByRole('button',{name:/우리 보건실/}).click();
 const shared=page.getByRole('dialog',{name:'우리 보건실',exact:true});
 const mode=async value=>{await app.evaluate(({BrowserWindow},mode)=>{globalThis.__rose.mode=mode;BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/')).webContents.send('p2:desktop-workspace:changed');},value);};
 const resize=async(width,height)=>{const w=await app.browserWindow(page);await w.evaluate((w,b)=>{w.unmaximize();w.setBounds({x:0,y:0,...b});},{width,height});};
 const layout=async()=>{const g=await shared.locator('.mint-content').evaluate(el=>({horizontal:el.scrollWidth>el.clientWidth+1,outer:el.parentElement.scrollHeight>el.parentElement.clientHeight+1}));expect(g.horizontal).toBe(false);expect(g.outer).toBe(false);};
 const contrast=async locator=>locator.evaluate(el=>{const rgb=v=>v.match(/[\d.]+/g).slice(0,3).map(Number),lum=a=>{const b=a.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return b[0]*.2126+b[1]*.7152+b[2]*.0722;};const c=getComputedStyle(el),a=lum(rgb(c.color)),b=lum(rgb(c.backgroundColor));return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
 await expect(shared.getByRole('heading',{name:'BOGUNON 계정 연결이 필요합니다',exact:true})).toBeVisible();await expect(shared.locator('.school-preview-grid article')).toHaveCount(8);expect(await shared.getByRole('navigation',{name:'학교 공동 업무 메뉴'}).count()).toBe(0);
 const primary=shared.getByRole('button',{name:'BOGUNON 계정 연결',exact:true});
 for(const [width,height]of [[1280,800],[900,680]]){await resize(width,height);await primary.scrollIntoViewIfNeeded();await expect(primary).toBeVisible();expect(await contrast(primary)).toBeGreaterThanOrEqual(4.5);await layout();await shot('disconnected-'+width);const b=(await page.screenshot({type:'jpeg',quality:60})).toString('base64');for(let n=0;n<b.length;n+=8000)console.log('ROSE_PREVIEW_disconnected_'+width+' '+b.slice(n,n+8000));await shared.locator('.mint-content').evaluate(el=>el.scrollTop=el.scrollHeight);await expect(shared.getByRole('button',{name:/학교·계정 관리 WEB/})).toBeInViewport();await shot('disconnected-bottom-'+width);}
 await primary.click();expect(await app.evaluate(()=>globalThis.__rose.signInCalls)).toBe(1);
 for(const [value,text]of [['signingIn','계정 연결 중'],['expired','세션이 만료되었습니다'],['temporaryError','계정 연결을 확인하지 못했습니다'],['signedIn','계정 연결됨 · 학교 연결 확인 필요']]){await mode(value);await expect(shared.getByText(text,{exact:true})).toBeVisible();expect(await shared.getByRole('navigation',{name:'학교 공동 업무 메뉴'}).count()).toBe(0);}
 record('Real status presentation, 8 non-interactive previews, connection action, contrast and disconnected access gate');
 await mode('connected');const nav=shared.getByRole('navigation',{name:'학교 공동 업무 메뉴'});await expect(nav.getByRole('button')).toHaveCount(9);
 for(const [width,height]of [[1280,800],[900,680]]){
 await resize(width,height);await nav.getByRole('button',{name:'보건실 홈',exact:true}).click();
 expect(await contrast(nav.getByRole('button',{name:'보건실 홈',exact:true}))).toBeGreaterThanOrEqual(4.5);
 await layout();await shot('home-'+width);
 const shell=await shared.locator('.desk-school-rose').evaluate(el=>({header:el.querySelector('.mint-header').getBoundingClientRect().height,school:el.querySelector('.mint-schoolbar').getBoundingClientRect().height,nav:el.querySelector('.mint-nav').getBoundingClientRect().height}));result.steps.push({name:width+' compact fixed chrome',status:'PASS',heights:shell});
 for(const name of ['공유 일정','공동 업무','인수인계','물품 관리','의약품 관리','행사 보건지원','AED 및 안전점검','보건지원강사 관리']){
 await nav.getByRole('button',{name,exact:true}).click();await page.waitForTimeout(180);await layout();
 if(name==='보건지원강사 관리'){
 await expect(shared.getByRole('progressbar',{name:'월별 근무시간',exact:true})).toBeVisible();
 await expect(shared.getByRole('table',{name:'선택 강사의 최근 근무기록',exact:true})).toBeVisible();
 await expect(shared.getByText('예산 부족액',{exact:true})).toBeVisible();await expect(shared.getByText('计划 기준 부족액'.replace('计划','계획'),{exact:true})).toBeVisible();
 for(const tab of ['대시보드','근무기록','월별 정산','지급명세서·출력','설정']){
 await shared.getByRole('navigation',{name:'강사 관리 메뉴'}).getByRole('button',{name:tab,exact:true}).click();await page.waitForTimeout(120);await layout();await shot('instructor-'+width+'-'+tab);
 }
 await shared.getByRole('navigation',{name:'강사 관리 메뉴'}).getByRole('button',{name:'대시보드',exact:true}).click();await shared.locator('.mint-content').evaluate(el=>el.scrollTop=0);
 const hours=await shared.getByRole('progressbar',{name:'월별 근무시간',exact:true}).boundingBox();expect(hours.y).toBeLessThan(height-100);
 const b=(await page.screenshot({type:'jpeg',quality:60})).toString('base64');for(let n=0;n<b.length;n+=8000)console.log('ROSE_PREVIEW_instructor_'+width+' '+b.slice(n,n+8000));
 await shared.getByText('최근 근무기록',{exact:true}).scrollIntoViewIfNeeded();await shot('instructor-records-'+width);
 await shared.getByText('계획 기준 부족액',{exact:true}).scrollIntoViewIfNeeded();await shot('instructor-budget-'+width);
 const budget=(await page.screenshot({type:'jpeg',quality:60})).toString('base64');for(let n=0;n<budget.length;n+=8000)console.log('ROSE_PREVIEW_budget_'+width+' '+budget.slice(n,n+8000));
 }else await shot('tool-'+width+'-'+name);
 }
 record(width+'x'+height+' Rose home/9 menus and 5 instructor tabs; no outer/horizontal overflow');
 }
 const back=shared.getByRole('button',{name:'보건 업무로',exact:true});await back.focus();await page.keyboard.press('Tab');expect(await shared.evaluate(el=>el.contains(document.activeElement))).toBe(true);await page.keyboard.press('Escape');await expect(shared).toHaveCount(0);record('Keyboard focus remains in dialog and Escape restores DESK');result.status='PASS';
}catch(error){result.status='FAIL';result.error=String(error.stack||error).slice(0,2500);if(page){await shot('FAIL').catch(()=>{});console.log('ROSE_SAFE_DOM '+(await page.locator('body').innerText()).slice(-12000));}process.exitCode=1;}
finally{if(app){try{await app.close();result.normalClose=true;}catch{result.normalClose=false;process.exitCode=1;}}await writeFile(join(out,'ROSE-WINDOWS.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));}
