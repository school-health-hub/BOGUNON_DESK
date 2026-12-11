import {chromium,expect} from '@playwright/test';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';
import * as crypto from 'node:crypto';
import ts from 'typescript';
const out=resolve(process.env.MRC_EVIDENCE),root=resolve(process.env.RENDERER_ROOT||'build/electron-p0-app/renderer');await mkdir(out,{recursive:true});
async function sourceModule(path,deps={}){const exports={};const js=ts.transpileModule(await readFile(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;new Function('require','exports',js)(name=>{if(name in deps)return deps[name];throw Error('Unexpected QA source import '+name);},exports);return exports;}
const protocol=await sourceModule('electron-p0/desktop-surface-protocol.ts');
const layouts=await sourceModule('src/dashboard/layouts.ts',{'./types':{WIDGET_LAYOUT_VERSION:1}});
const domain=await sourceModule('electron-p0/main/desktop-surface-domain.ts',{'node:crypto':crypto,'../desktop-surface-protocol.js':protocol});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=resolve(root,'.'+pathname);if(!file.startsWith(root+'/')&&!file.startsWith(root+'\\'))throw Error('path');const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});

const result={classification:'ACTUAL BUILT PRODUCT REACT RENDERER / SYNTHETIC PRELOAD / CLOUD CHROME — NOT WINDOWS ELECTRON',source:process.env.MRC_SOURCE,baseline:process.env.QA_PHASE==='before',checks:[],runtimeErrors:[],files:[],windowsNative:'NOT RUN',serverAuth:'NOT RUN'};
const contexts=[];let activePage;
async function fixture(width,height,state){
 const base=layouts.createDefaultDashboardLayout(),seed=domain.reconcileDesktopProfiles({version:2,mode:'palette',profiles:{},dockProfileKey:null},[{id:1,label:'Cloud QA',primary:true,workArea:{x:0,y:0,width,height},scaleFactor:1}],base,'2026-12-14T00:41:26.000Z');
 const surface=[...seed.displayProfiles.values()][0];surface.profiles=[{profileKey:surface.profileKey,label:'Cloud QA',connected:true,ownedWidgetIds:surface.ownedWidgetIds}];
 return {surface,settings:{version:1,dashboard:base,dock:{version:2,items:['home','online-health-room','bogunon','toolbox','work-folder','quick-memo','settings'].map(id=>({id,visible:true}))}},state};
}

async function open(width,height,state='populated',palette=false){
 const context=await browser.newContext({viewport:{width,height},locale:'ko-KR',timezoneId:'Asia/Seoul'});contexts.push(context);
 await context.route('**/*',route=>{const u=route.request().url();return u.startsWith(origin)||u.startsWith('data:')||u.startsWith('blob:')?route.continue():route.abort('blockedbyclient');});
 const page=await context.newPage();page.setDefaultTimeout(8000);activePage=page;page.on('pageerror',e=>result.runtimeErrors.push(String(e).slice(0,300)));await page.clock.setFixedTime(new Date('2026-12-14T00:41:26.000Z'));
 await page.addInitScript(f=>{
 const stamp='2026-12-14T00:41:26.000Z',uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),owner=uuid(99);
 const read=(key,value)=>JSON.parse(sessionStorage.getItem(key)??JSON.stringify(value)),put=(key,value)=>sessionStorage.setItem(key,JSON.stringify(value));
 const titles=['보건실 운영 보고 초안 정리','건강검진 미회신 확인','응급키트 소모품 목록 점검','겨울방학 건강 안내문 검토','12월 의약품 유효기간 확인','보건교육 일정 공유'];
 const initialTasks={version:1,revision:0,tasks:f.state==='empty'?[]:titles.map((title,i)=>({id:uuid(i+1),title,scheduledDate:'2026-12-14',dueDate:i===0?'2026-12-18':null,completed:i>=4,priority:i===0?'high':'normal',category:['보고','검진','검진','교육','검진','교육'][i],dday:i===0}))};
 const dates=[2,4,7,9,11,14,16,18,22,23,28];
 const initialEvents={version:1,revision:0,timeZone:'Asia/Seoul',events:f.state==='empty'?[]:dates.map((d,i)=>({id:uuid(i+20),title:d===14?'건강검진 결과 확인':['심폐소생술 교육','학생 건강검진','겨울철 감염병 안내','보건교육 협의','응급키트 점검','건강검진 결과 확인','겨울방학 건강 안내','보건실 운영 보고','학생 응급처치 교육','의약품 기한 점검','겨울방학 보건계획'][i],startDate:'2026-12-'+String(d).padStart(2,'0'),endDate:'2026-12-'+String(d).padStart(2,'0'),startTime:null,endTime:null,allDay:true,description:'개인정보 없는 합성 일정',location:'',category:['교육','검진','보고','교육','검진','검진','보고','보고','교육','검진','행사'][i],createdAt:stamp,updatedAt:stamp}))};
 const google=f.state==='empty'?[]:[{source:'GOOGLE_CALENDAR',accountId:'synthetic-google',calendarId:'qa-calendar',eventId:'google-qa-event',title:'교직원 안전교육',color:'#557b91',timeZone:'Asia/Seoul',timing:{allDay:true,start:'2026-12-14',endExclusive:'2026-12-15'},etag:'qa-etag'}];
 const bogunon=f.state==='empty'?[]:[{id:uuid(88),user_id:owner,title:'보건교육 협의',area:'healthWork',start_date:'2026-12-14',end_date:'2026-12-14',is_all_day:true,start_time:null,end_time:null,location:null,description:null,memo:null,updated_at:stamp,recurrence_frequency:null,recurrence_source_id:null,project_id:null,practical_schedule_id:null,event_type:null}];
 const ok=data=>Promise.resolve({ok:true,data});
 const surfaceListeners=new Set(),taskListeners=new Set(),eventListeners=new Set();
 const surface=()=>read('qa-surface',f.surface),tasks=()=>read('qa-tasks',initialTasks),events=()=>read('qa-events',initialEvents);
 window.__mrcQA={calls:[],surface,tasks,events,replaceTasks:rows=>{put('qa-tasks',{...tasks(),revision:tasks().revision+1,tasks:rows});taskListeners.forEach(fn=>fn());}};
 const call=(name)=>window.__mrcQA.calls.push(name);
 let checkpoint;
 window.electronPalette={readSettings:async()=>f.settings,readSurface:async()=>surface(),readOnlineHealthRoom:async()=>({enabled:true,url:'https://example.invalid/qa'}),
 writeLayout:async layout=>{call('writeLayout');put('qa-surface',{...surface(),layout});return surface();},
 beginEdit:async()=>{checkpoint=structuredClone(surface());},finishEdit:async commit=>{if(!commit&&checkpoint)put('qa-surface',checkpoint);checkpoint=undefined;return surface();},
 onSurfaceChanged:fn=>{surfaceListeners.add(fn);return()=>surfaceListeners.delete(fn);},onSettingsActive:()=>()=>{},
 setHitRegions:async()=>{},setInteractive:async()=>{},ready:async()=>{},
 openWorkspace:async()=>call('openWorkspace'),openBogunon:async()=>true,openWorkFolder:async()=>'opened',openSettings:async()=>call('openSettings'),openTool:async id=>call('openTool:'+id),
 readMemo:()=>ok({version:1,text:'합성 메모',revision:0}),writeMemo:input=>ok(input),
 updateWidget:async()=>surface(),applyStarter:async()=>surface(),setDockMonitor:async()=>surface()};
 window.electronPaletteTasks={load:()=>ok({document:tasks(),recovered:false}),save:async(doc,revision)=>{if(revision!==tasks().revision)return {ok:false,error:{code:'CONFLICT',message:'합성 revision 충돌'}};call('task-save');put('qa-tasks',{...doc,revision:revision+1});return {ok:true,data:{document:tasks(),recovered:false}};},onChange:fn=>{taskListeners.add(fn);return()=>taskListeners.delete(fn);}};
 window.electronPaletteCalendarEvents={load:()=>ok({document:events(),recovered:false}),save:async input=>{const current=events();call('event-save');const row={...input.event,createdAt:current.events.find(e=>e.id===input.event.id)?.createdAt??stamp,updatedAt:stamp};put('qa-events',{...current,revision:current.revision+1,events:[...current.events.filter(e=>e.id!==row.id),row]});return {ok:true,data:{document:events(),recovered:false}};},remove:async input=>{const current=events();call('event-remove');put('qa-events',{...current,revision:current.revision+1,events:current.events.filter(e=>e.id!==input.id)});return {ok:true,data:{document:events(),recovered:false}};},onChange:fn=>{eventListeners.add(fn);return()=>eventListeners.delete(fn);}};
 window.electronSchoolShortcuts={load:()=>ok({schoolName:'합성 학교',revision:0,environment:'school',visibility:{portal:true,neis:true,edufine:true,evpn:false},available:{portal:true,neis:true,edufine:true,evpn:false},readonly:false}),onChange:()=>()=>{},open:()=>ok({status:'opened'})};
 const status=async()=>({phase:'connected',email:null,reason:null});
 window.electronGoogleCalendar={status,refreshStatus:status,connect:status,cancel:status,disconnect:status,reconnect:status,switchAccount:status};
 window.electronGoogleCalendarRead={calendars:async()=>({accountId:'synthetic-google',data:[{id:'qa-calendar',title:'합성 QA Calendar',timeZone:'Asia/Seoul',color:'#557b91',accessRole:'owner'}],loadedAt:stamp}),events:async()=>({accountId:'synthetic-google',data:google,loadedAt:stamp}),event:async()=>({accountId:'synthetic-google',data:google[0]??null})};
 window.electronBogunonCalendar={status:()=>ok({configured:true,status:'signedIn',identity:{accountId:owner,epoch:1}}),list:()=>ok(bogunon),onChange:()=>()=>{},onData:()=>()=>{},write:async()=>({ok:false,code:403,message:'합성 Renderer QA에서는 운영 쓰기 없음'})};

 const fail=()=>Promise.resolve({ok:false,error:{code:'FORBIDDEN',message:'Cloud 합성 검수: 이 작업은 실제 서비스/OS 없이 실행하지 않습니다.',retryable:false}});
 const noop=()=>()=>{},updates={phase:'current',currentVersion:'2.0.0-beta.16',available:null};
 let openTool,openSettings;
 const p0={info:async()=>({appId:'kr.sungandi.schoolhealthdesk.electronp0',productName:'BOGUNON DESK',version:'2.0.0-beta.16',userData:'[synthetic QA profile]',sourceSha:f.source,electron:'Cloud Chromium (NOT Electron)',onboardingComplete:true}),readSettings:async()=>f.settings,writeSettings:async()=>{},onlineHealthRoom:{read:async()=>({enabled:false,url:''}),onChanged:noop,save:async v=>v,open:async()=>'disabled'},
 onOpenTool:fn=>{openTool=fn;return()=>{openTool=undefined}},onOpenSettings:fn=>{openSettings=fn;return()=>{openSettings=undefined}},onToolCloseRequested:noop,onSettingsCloseRequested:noop,onAppQuitRequested:noop,toolRendererReady:async()=>{},toolReady:async()=>{},toolDismissed:async()=>{},settingsReady:async()=>{},settingsDismissed:async()=>{},appQuitReady:async()=>{},
 desktopSurface:{read:async()=>({version:2,mode:'palette',displays:[],profiles:[]}),status:async()=>({mode:'palette',displays:[],profiles:[]}),setMode:async()=>{},onChanged:noop},windowsStartup:async()=>({available:true,enabled:false,writable:false}),readLifecycle:async()=>({closeBehavior:'quit'}),updates:{status:async()=>updates,onState:noop}};
 const account={status:()=>ok({status:f.state==='error'?'storageError':'signedOut',configured:true,secureStorage:true,revision:1,user:null,school:null,schoolStatus:'none',message:f.state==='error'?'합성 암호화 파일 읽기 오류 · 원본 유지':''}),refresh:()=>account.status(),onReview:noop};
 const work={tasks:window.electronPaletteTasks,events:window.electronPaletteCalendarEvents,
 memo:{read:()=>ok({version:1,text:f.state==='empty'?'':'합성 메모\n보건교육 안내문 확인\n검진 결과 제출 기한 확인'}),write:d=>ok(d)},
 school:{load:()=>ok({document:{version:1,revision:1,school:{officeCode:'B10',officeName:'서울특별시교육청',schoolCode:'1000001',schoolName:'합성 보건학교'}},recovered:false,bogunon:'unavailable'}),cancel:()=>ok(null),search:fail},account,
 workFolders:{load:()=>ok({revision:1,recovered:false,favorites:f.state==='empty'?[]:[{id:uuid(501),name:'합성 업무 자료',path:'[QA 외부 폴더]'}]}),pick:()=>ok(null),open:fail},
 inventory:{load:()=>ok({document:{version:1,updatedAt:stamp,items:f.state==='empty'?[]:[{itemId:uuid(601),name:'합성 응급처치 키트',baseUnit:'개',recommendedStock:10}],lots:f.state==='empty'?[]:[{lotId:uuid(602),itemId:uuid(601),balance:6,expirationDate:'2027-12-31',status:'usable'}],movements:[]},recovered:false}),save:fail},
 officialDocument:{pick:()=>ok(null),cancel:()=>ok(null),save:fail},
 ai:{status:()=>ok({connected:false,provider:null,model:null,models:[],textModel:null,imageModel:null,textModels:[],imageModels:[],stored:false,secureStorage:true,busy:false,chatGptSupported:true}),cancel:()=>ok(null)},
 chatgpt:{status:()=>ok({phase:'disconnected',identity:null,models:[],model:null,busy:false,planUsageEnabled:false,notice:'Cloud 합성 연결 상태 · 실제 계정 없음'}),cancel:()=>ok(null)},
 purchase:{settings:undefined,images:{},copy:()=>ok(null)},
 educationVideo:{load:()=>ok({library:{version:1,items:[]},recovered:false}),compat:{loadV2:()=>ok({library:{version:2,entries:[]},fingerprint:'synthetic',recovered:false})},searchProvider:undefined},
 finance:{status:()=>ok({available:true,reason:''}),load:()=>ok({identity:{schemaVersion:2,datasetId:uuid(701),revision:1,history:[uuid(701)]},income:[]}),close:()=>ok(null)},
 newsletter:{projects:{list:()=>ok([])},ai:{loadProjectAssets:()=>ok([])},saveJson:fail,exportOutput:fail},
 recordHelper:{cancel:()=>ok(null)},fileDrop:{onOffer:noop,onDelivery:noop,onChanged:noop,cancel:()=>ok(null)}
 };
 window.electronP0=p0;window.electronWork=work;
 window.__qa={tool:id=>{if(!openTool)throw Error('Tool listener unavailable');openTool(id,true);},settings:()=>{if(!openSettings)throw Error('Settings listener unavailable');openSettings(true);}};

 },{...await fixture(width,height,state),source:process.env.MRC_SOURCE});
 await page.goto(origin+(palette?'/palette/index.html':'/index.html'));await page.waitForFunction(()=>document.body.innerText.length>100);
 await page.evaluate(()=>document.fonts.ready);
 return page;
}
async function shot(page,name,detail){
 await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:join(out,name+'.png')});
 const quality=await page.evaluate(()=>({horizontalOverflow:document.documentElement.scrollWidth>innerWidth,dialogs:document.querySelectorAll('[role=dialog]').length,text:document.body.innerText.slice(0,260)}));
 result.checks.push({name,status:'CAPTURED—VISUAL REVIEW REQUIRED',detail,...quality});result.files.push(name+'.png');
}
async function scene(name,width,height,action,{state='populated',palette=false}={}){
 let page;try{page=await open(width,height,state,palette);if(action)await action(page);await page.locator('body').evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await shot(page,name,{width,height,state});}
 catch(e){result.checks.push({name,status:'NOT RUN',reason:String(e).slice(0,350)});if(page)await page.screenshot({path:join(out,'BLOCKED-'+name+'.png')}).catch(()=>{});}
 finally{if(page)await page.context().close();}
}
const tool=id=>async p=>{await p.waitForFunction(()=>!!window.__qa);await p.evaluate(id=>window.__qa.tool(id),id);await p.waitForFunction(()=>document.querySelector('[role=dialog],.td2-workspace,.purchase-helper-panel,.record-helper-panel'));};
try{
 for(const [w,h] of [[1280,800],[900,680]]){
  await scene('home-'+w,w,h);
  for(const category of ['화면','위젯','Dock','업무 폴더','온라인 보건실','Desktop Palette','앱 정보','시작 및 종료','학교 프로필','캘린더 연결','AI 연결']){
   await scene('settings-'+['화면','위젯','Dock','업무 폴더','온라인 보건실','Desktop Palette','앱 정보','시작 및 종료','학교 프로필','캘린더 연결','AI 연결'].indexOf(category)+'-'+w,w,h,async p=>{await p.waitForFunction(()=>!!window.__qa);await p.evaluate(()=>window.__qa.settings());const nav=p.getByRole('navigation',{name:'설정 카테고리'});await nav.getByRole('button',{name:category,exact:true}).click();await p.getByRole('region',{name:category,exact:true}).waitFor();});
  }
 }
 for(const id of ['purchase-helper','official-document','inventory-local','education-video','newsletter','record-helper','work-folder','finance','school-health-room','local-tasks','local-calendar']){
  await scene('tool-'+id+'-1280',1280,800,tool(id));
  await scene('tool-'+id+'-900',900,680,tool(id),{state:'empty'});
 }
 await scene('settings-storage-read-error',900,680,async p=>{await p.waitForFunction(()=>!!window.__qa);await p.evaluate(()=>window.__qa.settings());await p.getByRole('navigation',{name:'설정 카테고리'}).getByRole('button',{name:'학교 프로필',exact:true}).click();await p.getByText('저장된 계정 연결을 읽지 못함',{exact:false}).first().waitFor();},{state:'error'});
 for(const state of ['populated','empty'])await scene('desktop-'+state,1440,900,null,{state,palette:true});
}finally{
 await writeFile(join(out,'RESULT.json'),JSON.stringify(result,null,2));
 for(const file of result.files){const b=await readFile(join(out,file));await writeFile(join(out,'SHA256SUMS.txt'),createHash('sha256').update(b).digest('hex')+'  '+file+'\n',{flag:'a'});}
 await browser.close();await new Promise(r=>server.close(r));
 console.log(JSON.stringify({source:result.source,captured:result.files.length,notRun:result.checks.filter(c=>c.status==='NOT RUN'),errors:result.runtimeErrors}));
}
