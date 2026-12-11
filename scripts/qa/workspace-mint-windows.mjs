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

const result={classification:'WINDOWS GUI: actual Electron; synthetic purpose IPC school data, no operating authentication',productSource:process.env.RC_PRODUCT_SHA,controllerSha:process.env.GITHUB_SHA,steps:[],hosted:'NOT RUN',osDpi125:'NOT RUN',osDpi150:'NOT RUN'};
let app,page;
const record=name=>result.steps.push({name,status:'PASS'});
const shot=name=>page.screenshot({path:join(out,'MINT-'+name+'.png')});
try{
 app=await _electron.launch({executablePath:(await import('electron')).default,args:[resolve('build/electron-p0-app')],env,chromiumSandbox:true,timeout:60000});
 page=await app.firstWindow();await page.waitForFunction(()=>!!window.electronP0);
 expect((await page.evaluate(()=>window.electronP0.info())).sourceSha).toBe(result.productSource);
 await app.evaluate(({BrowserWindow,ipcMain})=>{
 const win=BrowserWindow.getAllWindows().find(w=>!w.webContents.getURL().includes('/palette/'));if(!win)throw Error('Main window missing');win.show();win.focus();
 const id='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',member='33333333-3333-4333-8333-333333333333';
 globalThis.__mint={selected:null,schools:[id],calls:[],fail:false};
 const state=()=>{const q=globalThis.__mint;return {workspace:{phase:q.selected?'approved':'authenticated_unselected',context:q.selected?{schoolId:q.selected,role:'HEALTH_TEACHER',epoch:2,version:1,memberCode:'QA',membershipId:member}:undefined},selected:q.selected,directory:[],self:{memberships:q.schools.map(s=>({school_id:s,school_name:s===id?'합성 민트학교':'합성 두번째학교',membership_id:member,member_code:'QA',role:'HEALTH_TEACHER',status:'active',epoch:2,version:1})),space_requests:[]},transfers:[]};};
 const install=(channel,handler)=>{ipcMain.removeHandler(channel);ipcMain.handle(channel,(e,...args)=>{if(e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('QA sender denied');globalThis.__mint.calls.push(channel);return handler(...args);});};
 install('p2:desktop-workspace:status',()=>({transport:'desktop-api',configured:true,mode:'production',connected:true,accountStatus:'signedIn',userId:'44444444-4444-4444-8444-444444444444',generation:0,message:'',access:{schools:[],capabilities:[]}}));
 for(const method of ['state','refresh'])install('p2:desktop-workspace:school:'+method,()=>state());
 install('p2:desktop-workspace:school:selectSchool',i=>{if(!globalThis.__mint.schools.includes(i.school))throw Error('school denied');globalThis.__mint.selected=i.school;return state();});
 install('p2:desktop-workspace:activity:selectSchool',i=>{
 if(globalThis.__mint.fail)throw Error('Synthetic network failure');
 const school=i.school,d=new Date();d.setDate(d.getDate()+1);const end=new Date(d.getTime()+3600000);
 return {phase:'ready',school_id:school,month:i.month,context:{membership_id:member,epoch:2,role:'HEALTH_TEACHER',members:[],can_create_handover:true},
 events:[{event_id:'e',school_id:school,title:school===id?'합성 보건교육 일정':'두번째 학교 일정',start_at:d.toISOString(),end_at:end.toISOString(),all_day:false,status:'SCHEDULED'}],
 notes:[{handover_id:'n',title:'합성 전달사항 확인',status:'OPEN',ack_required:true,acknowledged:false,targets:[{membership_id:member,epoch:2,active:true,acknowledged:false}]}],
 tasks:[{task_id:'t',title:'합성 건강 업무 담당',status:'TODO',archived_at:null,due_date:null,assignees:[{membership_id:member,epoch:2,active:true}]}]};
 });
 for(const method of ['selectSchool','refresh'])install('p2:desktop-workspace:tasks:'+method,i=>({phase:'ready',school_id:i.school??globalThis.__mint.selected,school_name:'합성 학교',status:'',sort:'DUE',scope:'ALL',archives:false,board:{tasks:[],members:[],self:{membership_id:member,epoch:2,role:'HEALTH_TEACHER'},limit:100}}));
 for(const method of ['selectSchool','refresh'])install('p2:desktop-workspace:inventory:'+method,i=>({phase:'ready',school_id:i.school??globalThis.__mint.selected,school_name:'합성 학교',context:{role:'HEALTH_TEACHER',manage:true,receive:true,use:true,adjust:true,dispose:true,today:'2026-12-11',soon_days:30},items:[],locations:[],lots:[],movements:[]}));
 for(const method of ['conditions','summary','insurance','academicStatus','academicSave'])install('p2:desktop-workspace:extra:'+method,()=>({ok:false,error:{code:'CLOSED',message:'합성 QA: 추가 운영 연결 없음'}}));
 install('p2:desktop-workspace:instructor:read',i=>({phase:'ready',board:{school:i.school,role:'HEALTH_TEACHER',month:i.month,schedule:[],name:'합성',instructor:null,logs:[],version:1}}));
 });
 const initial=page.getByRole('dialog',{name:'학교 초기 설정',exact:true});await expect(initial).toBeVisible({timeout:15000});await initial.getByRole('button',{name:'나중에 설정',exact:true}).click();
 const open=async()=>{await page.locator('.dock [data-dock-item="toolbox"]').click();await page.locator('.ux09-toolbox').getByRole('button',{name:/우리 보건실/}).click();};
 await open();
 const shared=page.getByRole('dialog',{name:'우리 보건실',exact:true}),home=shared.locator('.mint-home');
 await expect(home.getByText('합성 전달사항 확인',{exact:true})).toBeVisible();
 await expect(shared.getByText('합성 민트학교',{exact:true})).toBeVisible();
 expect(await shared.evaluate(el=>!!el.closest('[inert]'))).toBe(false);
 expect(await app.evaluate(()=>globalThis.__mint.calls.filter(x=>x.endsWith('school:selectSchool')).length)).toBe(1);
 record('Dock direct IPC + single active school auto selection + live synthetic activity summaries');
 const nav=shared.getByRole('navigation',{name:'학교 공동 업무 메뉴'});expect(await nav.getByRole('button').count()).toBe(6);
 for(const [width,height]of [[1280,800],[900,680]]){
 const w=await app.browserWindow(page);await w.evaluate((w,b)=>{w.unmaximize();w.setBounds({x:0,y:0,...b});},{width,height});
 await expect(home).toBeVisible();await expect(shared.locator('.mint-role')).toBeVisible();await expect(shared.locator('.mint-connection')).toBeVisible();await page.waitForTimeout(150);
 const geometry=await shared.evaluate(el=>{const content=el.querySelector('.mint-content'),shell=el.querySelector('.desk-school-mint'),nav=el.querySelector('.mint-nav');return {horizontal:content.scrollWidth>content.clientWidth+1,shellOverflow:shell.scrollHeight>shell.clientHeight+1,navOverflow:nav.scrollWidth>nav.clientWidth+1,viewport:innerHeight,content:content.getBoundingClientRect().toJSON()};});
 expect(geometry.horizontal).toBe(false);expect(geometry.shellOverflow).toBe(false);expect(geometry.navOverflow).toBe(false);
 const appearance=await nav.getByRole('button',{name:'보건실 홈',exact:true}).evaluate(el=>({background:getComputedStyle(el).backgroundColor,color:getComputedStyle(el).color}));expect(appearance.background).toBe('rgb(45, 137, 116)');expect(appearance.color).toBe('rgb(255, 255, 255)');
 await shot(width+'x'+height);
 if(width===1280){const preview=(await page.screenshot({type:'jpeg',quality:55})).toString('base64');for(let i=0;i<preview.length;i+=8000)console.log('MINT_PREVIEW '+preview.slice(i,i+8000));}result.steps.push({name:width+'x'+height+' single content scroll, no shell/horizontal overflow',status:'PASS',geometry});
 await shared.locator('.mint-content').evaluate(el=>el.scrollTop=el.scrollHeight);await expect(shared.locator('.mint-footer button')).toBeInViewport();await shot(width+'x'+height+'-bottom');await shared.locator('.mint-content').evaluate(el=>el.scrollTop=0);

 for(const name of ['공유 일정','공동 업무','인수인계','물품 관리','보건지원강사 관리']){
 await nav.getByRole('button',{name,exact:true}).click();await expect(nav.getByRole('button',{name,exact:true})).toHaveAttribute('aria-pressed','true');await page.waitForTimeout(150);
 const overflow=await shared.locator('.mint-content').evaluate(el=>({x:el.scrollWidth>el.clientWidth+1,outer:el.parentElement.scrollHeight>el.parentElement.clientHeight+1}));
 expect(overflow.x).toBe(false);expect(overflow.outer).toBe(false);await shot(width+'x'+height+'-'+name);record(width+'x'+height+' '+name+' menu and no nested shell overflow');
 }
 await nav.getByRole('button',{name:'보건실 홈',exact:true}).click();await expect(home).toBeVisible();
 }
 await shared.getByRole('button',{name:'보건 업무로',exact:true}).click();await expect(shared).toHaveCount(0);
 await app.evaluate(()=>{globalThis.__mint.schools.push('22222222-2222-4222-8222-222222222222');});
 await open();const select=shared.getByLabel('소속 학교',{exact:true});await expect(select).toBeVisible();
 await select.selectOption('22222222-2222-4222-8222-222222222222');await expect(home.getByText('두번째 학교 일정',{exact:true})).toBeVisible();
 await expect(home.getByText('합성 보건교육 일정',{exact:true})).toHaveCount(0);
 await shot('school-switch');record('School switch clears previous school home before displaying the new read');
 await shared.getByRole('button',{name:'보건 업무로',exact:true}).click();
 await app.evaluate(()=>{globalThis.__mint.selected=null;});
 await open();await expect(select).toHaveValue('22222222-2222-4222-8222-222222222222');await expect(home.getByText('두번째 학교 일정',{exact:true})).toBeVisible();record('Reopening restores last active school via existing school-select IPC');
 await app.evaluate(()=>{globalThis.__mint.fail=true;});
 await home.getByRole('button',{name:'최신 내용',exact:true}).click();await expect(home.getByText(/최신 공동 자료를 불러오지/)).toBeVisible();await expect(home.getByText('조회 확인 필요').first()).toBeVisible();await shot('read-failure');record('Network failure is distinct from zero and no stale prior activity is retained');
 await shared.getByRole('button',{name:'보건 업무로',exact:true}).click();expect(await page.locator('#root').evaluate(el=>el.inert)).toBe(false);record('Back restores interactive personal DESK');
 result.status='PASS';
}catch(error){result.status='FAIL';result.error=String(error.stack||error).slice(0,2500);if(page)await shot('FAIL').catch(()=>{});process.exitCode=1;}
finally{if(app){try{await app.close();result.normalClose=true;}catch{result.normalClose=false;process.exitCode=1;}}await writeFile(join(out,'MINT-WINDOWS.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));}
