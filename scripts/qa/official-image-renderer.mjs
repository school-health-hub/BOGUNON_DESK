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

const sourcePage=await browser.newPage({viewport:{width:650,height:420}});await sourcePage.setContent('<main style="font:18px Arial;background:white;padding:20px"><h2>합성 공문 · 업무 처리 안내</h2><p>시행 기관: 합성 교육청</p><p>대상: 보건교사</p><p>자료 제출 2026-12-18</p><p>회의 참석 12월 20일</p><p>SYNTHETIC NOTICE Submit report 2026-12-18</p><p>개인정보 없음 · QA 전용</p></main>');const sourceBytes=await sourcePage.screenshot();await writeFile(join(out,'SYNTHETIC-OCR-INPUT.png'),sourceBytes);const sourceImage='data:image/png;base64,'+sourceBytes.toString('base64');await sourcePage.close();
const result={classification:'ACTUAL BUILT PRODUCT REACT RENDERER / SYNTHETIC PRELOAD / CLOUD CHROME — NOT WINDOWS ELECTRON',source:process.env.MRC_SOURCE,baseline:process.env.QA_PHASE==='before',checks:[],runtimeErrors:[],files:[],windowsNative:'NOT RUN',serverAuth:'NOT RUN'};
if(process.env.MRC_REUSE_RESULT){const previous=JSON.parse(await readFile(join(out,'RESULT.json'),'utf8'));result.checks=previous.checks.map(c=>({...c,evidenceSource:c.evidenceSource??previous.source,inherited:true}));result.files=[...previous.files];result.reusedFrom={source:previous.source,controller:'5c917c082bf3a87febbf1e777bc87e6e3aff5758',reason:'FINAL VISUAL POLISH: only named module headers and working states recaptured; approved desktop/settings/Dock retained'};}
const contexts=[];let activePage;
async function fixture(width,height,state){
 const base=layouts.createDefaultDashboardLayout(),seed=domain.reconcileDesktopProfiles({version:2,mode:'palette',profiles:{},dockProfileKey:null},[{id:1,label:'Cloud QA',primary:true,workArea:{x:0,y:0,width,height},scaleFactor:1}],base,'2026-12-14T00:41:26.000Z');
 const surface=[...seed.displayProfiles.values()][0];surface.profiles=[{profileKey:surface.profileKey,label:'Cloud QA',connected:true,ownedWidgetIds:surface.ownedWidgetIds}];
 return {image:sourceImage,surface,settings:{version:1,dashboard:base,dock:{version:2,items:['home','online-health-room','bogunon','toolbox','work-folder','quick-memo','settings'].map(id=>({id,visible:true}))}},state};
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
 let openTool,openSettings,closeTool;
 const p0={info:async()=>({appId:'kr.sungandi.schoolhealthdesk.electronp0',productName:'BOGUNON DESK',version:'2.0.0-beta.17',userData:'[synthetic QA profile]',sourceSha:f.source,electron:'Cloud Chromium (NOT Electron)',onboardingComplete:true}),readSettings:async()=>f.settings,writeSettings:async()=>{},onlineHealthRoom:{read:async()=>({enabled:false,url:''}),onChanged:noop,save:async v=>v,open:async()=>'disabled'},
 onOpenTool:fn=>{openTool=fn;return()=>{openTool=undefined}},onOpenSettings:fn=>{openSettings=fn;return()=>{openSettings=undefined}},onToolCloseRequested:fn=>{closeTool=fn;return()=>{closeTool=undefined}},onSettingsCloseRequested:noop,onAppQuitRequested:noop,toolRendererReady:async()=>{},toolReady:async()=>{},toolDismissed:async()=>{},settingsReady:async()=>{},settingsDismissed:async()=>{},appQuitReady:async()=>{},
 desktopSurface:{read:async()=>({version:2,mode:'palette',displays:[],profiles:[]}),status:async()=>({mode:'palette',displays:[],profiles:[]}),setMode:async()=>{},onChanged:noop},windowsStartup:async()=>({available:true,enabled:false,writable:false}),readLifecycle:async()=>({closeBehavior:'quit'}),updates:{status:async()=>updates,onState:noop}};
 const account={status:()=>ok({status:f.state==='error'?'storageError':'signedOut',configured:true,secureStorage:true,revision:1,user:null,school:null,schoolStatus:'none',message:f.state==='error'?'합성 암호화 파일 읽기 오류 · 원본 유지':''}),refresh:()=>account.status(),onReview:noop};
 const work={tasks:window.electronPaletteTasks,events:window.electronPaletteCalendarEvents,
 memo:{read:()=>ok({version:1,text:f.state==='empty'?'':'합성 메모\n보건교육 안내문 확인\n검진 결과 제출 기한 확인'}),write:d=>ok(d)},
 school:{load:()=>ok({document:{version:1,revision:1,school:{officeCode:'B10',officeName:'서울특별시교육청',schoolCode:'1000001',schoolName:'합성 보건학교'}},recovered:false,bogunon:'unavailable'}),cancel:()=>ok(null),search:fail},account,
 workFolders:{load:()=>ok({revision:1,recovered:false,favorites:f.state==='empty'?[]:[{id:uuid(501),name:'합성 업무 자료',path:'[QA 외부 폴더]'}]}),pick:()=>ok(null),open:fail},
 inventory:{load:()=>ok({document:{version:1,updatedAt:stamp,items:f.state==='empty'?[]:[{itemId:uuid(601),name:'합성 응급처치 키트',baseUnit:'개',recommendedStock:10}],lots:f.state==='empty'?[]:[{lotId:uuid(602),itemId:uuid(601),balance:6,expirationDate:'2027-12-31',status:'usable'}],movements:[]},recovered:false}),save:fail},
 officialImages:{take:()=>work.officialImages.pick(),pick:()=>ok({token:'official-synthetic',sources:[{id:'p1',order:1,name:'synthetic.png',width:650,height:420,thumbnail:f.image,sha256:'synthetic',warning:null}]}),paste:()=>work.officialImages.pick(),prepare:async input=>{window.__officialMaskRequest=input;const image=new Image();image.src=f.image;await image.decode();const canvas=document.createElement('canvas');canvas.width=650;canvas.height=420;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);ctx.fillStyle='black';for(const b of input.pages[0].boxes)ctx.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1]);return ok({revision:'masked-fixture',pages:[{id:'p1',dataUrl:canvas.toDataURL(),sha256:'synthetic-masked'}]});},analyze:()=>ok({revision:'masked-fixture',text:'제목: 합성 공문\n시행 기관: 합성 교육청\n대상: 보건교사\n자료 제출 2026-12-18\n회의 참석 12월 20일'}),cancel:()=>ok(null),clear:()=>ok(null)},
 officialDocument:{pick:()=>ok(null),cancel:()=>ok(null),save:fail},
 ai:{status:()=>ok({connected:false,provider:null,model:null,models:[],textModel:null,imageModel:null,textModels:[],imageModels:[],stored:false,secureStorage:true,busy:false,chatGptSupported:true}),cancel:()=>ok(null)},
 chatgpt:{status:()=>ok({supported:true,phase:'ready',identity:null,models:[{id:'synthetic-text-model'}],model:'synthetic-text-model',busy:false,planUsageEnabled:true,notice:'합성 AI 응답, 실호출 아님'}),generate:input=>{window.__officialOutbound=input.prompt;call('synthetic-ai-text');if(input.prompt.includes('data:image'))throw Error('Image must not be sent');return ok({text:JSON.stringify({title:'합성 공문',issuer:'합성 교육청',target:'보건교사',summary:'자료 제출과 회의 참석',checks:'회의 연도 확인',tasks:[{title:'합성 자료 제출',deadline:'2026-12-18',evidence:'자료 제출 2026-12-18',destination:'업무 담당',method:'전자문서',uncertain:''},{title:'합성 회의 참석',deadline:'12월 20일',evidence:'회의 참석 12월 20일',destination:'',method:'',uncertain:'연도 확인 필요'}]})});},cancel:()=>ok(null)},
 purchase:{settings:{load:()=>ok({document:{version:1,revision:0,draftTemplates:[],importTemplates:[],outputColumns:['number','name','specification','quantity','unitPrice','amount','note']},recovered:false})},images:{cancel:()=>ok(null)},copy:()=>ok(null)},
 educationVideo:{load:()=>ok({library:{version:1,items:[]},recovered:false}),compat:{loadV2:()=>ok({library:{version:2,entries:[]},fingerprint:'synthetic',recovered:false})},searchProvider:undefined},
 finance:{status:()=>ok({available:true,reason:''}),load:()=>ok({identity:{schemaVersion:2,datasetId:uuid(701),revision:1,history:[uuid(701)]},income:[]}),close:()=>ok(null)},
 newsletter:{projects:{list:()=>ok([])},ai:{loadProjectAssets:()=>ok([])},saveJson:fail,exportOutput:fail},
 recordHelper:{pick:()=>ok({reports:Array.from({length:12},(_,i)=>({sourceName:'synthetic-'+(i+1)+'.docx',format:'docx',text:'합성 학생 '+(i+1)+'의 보건교육 활동 보고입니다. 실제 개인정보가 없는 검수 자료입니다.\n'.repeat(20)})),failures:[]}),cancel:()=>ok(null),clear:()=>ok(null),cancelAi:()=>ok(null),cancelImport:()=>ok(null)},fileDrop:{status:()=>ok(null),onOffer:noop,onDelivery:noop,onChanged:noop,cancel:()=>ok(null)}
 };
 const id='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',member='33333333-3333-4333-8333-333333333333';
 globalThis.__mint={role:'SCHOOL_ADMIN',selected:null,schools:[id],calls:[],fail:false};
 const state=()=>{const q=globalThis.__mint;return {workspace:{phase:q.selected?'approved':'authenticated_unselected',context:q.selected?{schoolId:q.selected,role:(globalThis.__mint.role??'HEALTH_TEACHER'),epoch:2,version:1,memberCode:'QA',membershipId:member,permissions:['inventory.read']}:undefined},selected:q.selected,directory:[],self:{memberships:q.schools.map(s=>({school_id:s,school_name:s===id?'합성 민트학교':'합성 두번째학교',membership_id:member,member_code:'QA',role:(globalThis.__mint.role??'HEALTH_TEACHER'),status:'active',epoch:2,version:1})),space_requests:[]},transfers:[]};};
 const routes=new Map();const install=(channel,handler)=>routes.set(channel,handler);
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
 const schemas={HEALTH_METHODS:['status','read'],healthInputs:{status:{parse:x=>x},read:{parse:x=>x}}};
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
 globalThis.__rose.mode=f.state==='empty'?'signedOut':'connected';
 const methods={"school":["state","signIn","signOut","findSchool","selectSchool","refresh","requestJoin","requestSpace","withdraw","decideJoin","setRole","setMembership","setExpiry","leave","proposeAdmin","acceptAdmin","verifyAdminMfa","cancelAdminMfa"],"tasks":["selectSchool","refresh","getTask","createTask","editTask","assignTask","changeStatus","closeTask","history"],"activity":["selectSchool","refresh","getEvent","saveEvent","cancelEvent","eventHistory","getHandover","createHandover","editHandover","acknowledge","completeHandover","handoverHistory"],"inventory":["selectSchool","refresh","getItem","createItem","editItem","saveLocation","receive","use","adjust","dispose","setLotState"],"instructor":["read","settings","save","remove","import","replace","settlement","budget","link","history"]},invoke=async(channel,input={})=>{const fn=routes.get(channel);if(!fn)throw Error('Synthetic UI fixture does not implement '+channel);return fn(input);};
 window.electronWorkspaceDesktop={status:()=>invoke('p2:desktop-workspace:status'),onChanged:noop,switchAccount:fail,...Object.fromEntries(Object.entries(methods).map(([group,names])=>[group,Object.fromEntries(names.map(method=>[method,(input={})=>invoke('p2:desktop-workspace:'+group+':'+method,input)]))])),extras:Object.fromEntries(['conditions','summary','insurance','academicStatus','academicSave'].map(method=>[method,input=>invoke('p2:desktop-workspace:extra:'+method,input)])),health:Object.fromEntries(['status','read'].map(method=>[method,input=>invoke('p2:desktop-workspace:health:'+method,input)]))};
 window.electronWorkspaceWeb={open:async()=>({opened:false})};

 window.electronP0=p0;window.electronWork=work;
 window.__qa={closeTool:()=>{if(!closeTool)throw Error('Synthetic tool close listener unavailable');closeTool();},tool:id=>{if(!openTool)throw Error('Tool listener unavailable');openTool(id,['purchase-helper','official-document','official-capture','inventory-local','education-video','newsletter','record-helper','work-folder','school-health-room','local-tasks'].includes(id));},settings:()=>{if(!openSettings)throw Error('Settings listener unavailable');openSettings(true);}};

 },{...await fixture(width,height,state),source:process.env.MRC_SOURCE});
 await page.goto(origin+(palette?'/palette/index.html':'/index.html'));await page.waitForFunction(palette=>palette?!!document.querySelector('.mrc-clock'):!!document.querySelector('.workspace-shell'),palette);
 await page.evaluate(()=>document.fonts.ready);
 return page;
}
async function shot(page,name,detail){
 await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:join(out,name+'.png')});
 const quality=await page.evaluate(()=>({headers:[...document.querySelectorAll('.purchase-helper-panel__header,.od-header,.finance-hero,.ev-header,.inventory-header')].filter(e=>e.checkVisibility()).map(e=>({class:e.className,height:e.getBoundingClientRect().height,background:getComputedStyle(e).backgroundColor,image:getComputedStyle(e).backgroundImage})),horizontalOverflow:document.documentElement.scrollWidth>innerWidth,dialogs:document.querySelectorAll('[role=dialog]').length,text:document.body.innerText.slice(0,260)}));
 result.checks=result.checks.filter(c=>c.name!==name);result.checks.push({name,status:'CAPTURED—VISUAL REVIEW REQUIRED',evidenceSource:result.source,detail,...quality});if(!result.files.includes(name+'.png'))result.files.push(name+'.png');
}
async function scene(name,width,height,action,{state='populated',palette=false}={}){
 if(process.env.MRC_REUSE_RESULT&&!/^(tool-(purchase-helper|official-document|finance|education-video|inventory-local)|purchase-filled|official-long-input|finance-|inventory-native)/.test(name))return;
 let page;try{page=await open(width,height,state,palette);if(action)await action(page);await page.locator('body').evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await shot(page,name,{width,height,state});}
 catch(e){result.checks=result.checks.filter(c=>c.name!==name);result.checks.push({name,status:'NOT RUN',reason:String(e).slice(0,350)});const failed=page??activePage;if(failed&&!failed.isClosed()){await failed.screenshot({path:join(out,'BLOCKED-'+name+'.png')}).catch(()=>{});console.log('QA_SYNTHETIC_DIAGNOSTIC '+(await failed.locator('body').innerText()).slice(0,800));}}
 finally{if(page)await page.context().close();else if(activePage&&!activePage.isClosed())await activePage.context().close();console.log(JSON.stringify(result.checks.at(-1)));}
}
const tool=id=>async p=>{await p.waitForFunction(()=>!!window.__qa);await p.evaluate(id=>window.__qa.tool(id),id);const selectors={'purchase-helper':'.purchase-helper-panel','official-document':'[data-workspace="official"] .od-header','inventory-local':'[data-workspace="inventory"]','education-video':'[data-workspace="finder"]','newsletter':'[data-workspace="newsletter"]','record-helper':'.record-helper-panel','work-folder':'[role="dialog"]','finance':'.finance-screen','school-health-room':'.desk-school-rose','local-tasks':'[role="dialog"]','local-calendar':'[role="dialog"]'};await p.locator(selectors[id]).first().waitFor();await p.waitForFunction(()=>![...document.querySelectorAll('[role=status]')].some(e=>e.checkVisibility()&&/불러오는 중|확인하는 중/.test(e.textContent||'')));
 if(!result.baseline){
  if(id==='official-document'){expect((await p.locator('.od-header').boundingBox()).height).toBeLessThan(110);}
  if(id==='finance'){const h=p.locator('.finance-hero h1');await expect(h).toBeFocused();expect((await p.locator('.finance-hero').boundingBox()).height).toBeLessThan(130);await expect(p.getByRole('button',{name:'보건 업무로',exact:true})).toBeVisible();}
  if(id==='education-video')expect(await p.locator('.ev-header').getByRole('button',{name:'보건 업무로'}).count()).toBe(0);
  if(id==='inventory-local')expect(await p.locator('.inventory-header').getByRole('button',{name:'대시보드로'}).count()).toBe(0);
 }
};

async function purchaseEntry(p){
 await tool('purchase-helper')(p);
 for(const name of ['품목 추가','새 작업','가져오기 설정']){
  const button=p.getByRole('button',{name,exact:true});await expect(button).toBeInViewport();
  const exposed=await button.evaluate(el=>{const r=el.getBoundingClientRect();const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return top===el||el.contains(top);});
  expect(exposed).toBe(true);
 }
 await p.getByRole('button',{name:'품목 추가',exact:true}).click();
 const input=p.getByLabel('1행 품명',{exact:true});await input.scrollIntoViewIfNeeded();await input.fill('합성 검수 소모품');await input.press('Enter');await expect(input).toBeInViewport();
 if(!result.baseline){
  const paint=await p.locator('.purchase-helper-panel__header').evaluate(el=>{const s=getComputedStyle(el);return {image:s.backgroundImage,color:s.backgroundColor,opacity:s.opacity,filter:s.backdropFilter};});
  expect(paint.image).toBe('none');expect(paint.opacity).toBe('1');expect(paint.filter).toBe('none');expect(paint.color).toMatch(/^rgb\(/);
 }
}


try{

 if(process.env.MRC_VISUAL_POLISH==='1'){
  for(const [width,height] of [[1280,800],[900,680]]){
   const p=await open(width,height,'empty',true);
   await p.evaluate(()=>window.__mrcQA.replaceTasks([{id:'50000000-0000-4000-8000-000000000001',title:'합성 검수 자료 제출',scheduledDate:'2026-12-14',dueDate:'2026-12-18',completed:false,priority:'high',category:'교육',dday:true,details:{destination:'합성 교육청 담당부서',method:'자료집계시스템',materials:'합성 통계 자료',content:'결과를 확인하고 제출합니다.',evidence:'개인정보 없는 합성 근거',urgent:false}}]));
   const cal=p.locator('.calendar-capture-host');
   await cal.getByRole('checkbox',{name:'합성 검수 자료 제출 완료 처리',exact:true}).first().waitFor();
   const title=cal.locator('.mrc-calendar-task .mrc-event').first();
   const quality=await title.evaluate(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return {width:r.width,height:r.height,wrap:s.whiteSpace,clamp:s.webkitLineClamp,font:s.fontSize};});
   expect(quality.clamp).toBe('2');expect(quality.wrap).not.toBe('nowrap');expect(quality.width).toBeGreaterThan(20);expect(quality.height).toBeLessThanOrEqual(24);
   await shot(p,'P01-calendar-readable-'+width,{width,height,state:'same synthetic saved task as previous gallery; fixed user widget geometry',textQuality:quality});
   await cal.getByRole('checkbox',{name:'합성 검수 자료 제출 완료 처리',exact:true}).first().click();
   await cal.getByRole('checkbox',{name:'합성 검수 자료 제출 완료 해제',exact:true}).first().waitFor();
   await shot(p,'P02-calendar-completed-'+width,{width,height,state:'original completion, strike and same widget geometry'});
   await p.getByLabel('달력 완료 업무 숨기기',{exact:true}).check();
   expect(await cal.getByRole('checkbox',{name:'합성 검수 자료 제출 완료 해제',exact:true}).count()).toBe(0);
   await p.getByLabel('달력 완료 업무 숨기기',{exact:true}).uncheck();
   await p.locator('.mrc-task-list').getByRole('button',{name:'합성 검수 자료 제출 상세보기',exact:true}).click();
   await p.locator('.task-submission-fields').waitFor();
   expect(await p.locator('.task-submission-fields input').count()).toBe(2);expect(await p.locator('.task-submission-fields textarea').count()).toBe(2);
   await expect(p.getByLabel('로컬 업무 날짜',{exact:true})).toHaveAttribute('type','date');
   await p.getByRole('heading',{name:'공문 업무 정보',exact:true}).scrollIntoViewIfNeeded();
   await shot(p,'P03-short-submission-details-'+width,{width,height,state:'two single-line submission fields and two short text areas; unchanged metadata'});
   await p.context().close();
   const q=await open(width,height,'empty');await q.evaluate(()=>window.__qa.tool('official-capture'));
   await q.getByText('이미지 1 · 650 × 420',{exact:true}).waitFor();
   await expect(q.getByRole('button',{name:'공문 이미지 선택',exact:true})).toBeHidden();
   expect(await q.getByRole('button',{name:'이미지 1 앞으로',exact:true}).count()).toBe(0);
   await shot(q,'P04-quick-seeded-single-'+width,{width,height,state:'transferred single image; change/picker controls in collapsed details'});
   await q.getByRole('button',{name:'가림 적용본 확인',exact:true}).click();
   await q.getByAltText('가림 적용본 1').waitFor();
   await expect(q.getByRole('button',{name:'확인한 이미지 로컬 OCR',exact:true})).toBeDisabled();
   await q.getByRole('checkbox',{name:'가림 적용본과 순서를 확인했습니다',exact:true}).check();
   await expect(q.getByRole('button',{name:'확인한 이미지 로컬 OCR',exact:true})).toBeEnabled();
   await shot(q,'P05-quick-privacy-review-'+width,{width,height,state:'existing masked preview and explicit OCR review; no AI call'});
   await q.context().close();
   const multi=await open(width,height,'empty');
   await multi.evaluate(()=>{const api=window.electronWork.officialImages,pick=api.pick;api.take=async()=>{const r=await pick();return {...r,data:{...r.data,sources:[r.data.sources[0],{...r.data.sources[0],id:'p2',order:2}]}};};window.__qa.tool('official-capture');});
   await multi.getByText('이미지 2 · 650 × 420',{exact:true}).waitFor();
   await expect(multi.getByRole('button',{name:'이미지 1 뒤로',exact:true})).toBeEnabled();
   await multi.getByRole('button',{name:'이미지 2 앞으로',exact:true}).scrollIntoViewIfNeeded();
   await shot(multi,'P06-quick-multiple-controls-'+width,{width,height,state:'multiple-page ordering/removal preserved; synthetic images only'});
   await multi.context().close();
  }
 }else{

 for(const [width,height]of [[1280,800],[900,680]]){
  const p=await open(width,height,'empty');await tool('official-document')(p);
  await p.getByRole('button',{name:'공문 핵심정리',exact:true}).click();
  const images=p.getByRole('region',{name:'공문 캡처 이미지'});
  await images.scrollIntoViewIfNeeded();await shot(p,'01-before-'+width,{width,height,state:'before image'});
  await images.getByRole('button',{name:'공문 이미지 선택',exact:true}).click();
  await p.getByText('이미지 1 · 650 × 420',{exact:true}).waitFor();
  const svg=images.getByRole('img',{name:'이미지 1 개인정보 가림',exact:true});await svg.scrollIntoViewIfNeeded();
  const points=await svg.evaluate(el=>{const m=el.getScreenCTM();return [[400,320],[620,370]].map(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(m);return {x:p.x,y:p.y};});});
  await p.mouse.move(points[0].x,points[0].y);await p.mouse.down();await p.mouse.move(points[1].x,points[1].y);await p.mouse.up();
  await p.getByRole('button',{name:'가림 적용본 확인',exact:true}).click();
  const drawn=await p.evaluate(()=>window.__officialMaskRequest.pages[0].boxes.at(-1));[400,320,620,370].forEach((n,i)=>expect(Math.abs(drawn[i]-n)).toBeLessThanOrEqual(1));await p.getByAltText('가림 적용본 1').waitFor();
  await p.getByAltText('가림 적용본 1').scrollIntoViewIfNeeded();await shot(p,'02-input-masked-'+width,{width,height,state:'masked derived image'});
  await p.getByRole('checkbox',{name:'가림 적용본과 순서를 확인했습니다',exact:true}).check();
  await p.getByRole('button',{name:'확인한 이미지 로컬 OCR',exact:true}).click();
  await expect(p.getByLabel('받은 공문 원문',{exact:true})).toHaveValue(/자료 제출 2026-12-18/);
  await p.locator('summary').filter({hasText:'AI 초안·수정·요약'}).click();const ai=p.getByRole('region',{name:'공문 AI 작업'});await ai.scrollIntoViewIfNeeded();
  await p.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();
  const consent=p.getByRole('dialog',{name:'공문 AI 전송 확인',exact:true});await consent.waitFor();
  const ocr=consent.getByLabel('공문 OCR 텍스트 확인',{exact:true});await expect(ocr).not.toHaveValue(/JSON/);
  const reviewed=(await ocr.inputValue())+'\n검토: 합성 문서 확인 완료';await ocr.fill(reviewed);
  const full=consent.getByLabel('AI 서비스로 전송될 내용 전체',{exact:true});
  const outbound=await full.inputValue();expect(outbound).toContain(reviewed);expect(outbound).not.toContain('data:image');
  await consent.locator('summary').filter({hasText:'전체 전송 내용'}).click();await expect(full).toBeVisible();
  await consent.locator('summary').filter({hasText:'전체 전송 내용'}).click();await expect(full).not.toBeVisible();
  await shot(p,'03-outbound-text-review-'+width,{width,height,state:'text-only consent'});
  await consent.getByRole('button',{name:'확인 후 전송',exact:true}).click();await p.getByText('요약 결과 · 교사 검토용',{exact:true}).waitFor();expect(await p.evaluate(()=>window.__officialOutbound)).toBe(outbound);
  await p.getByLabel('공문 이미지 분석 결과',{exact:true}).scrollIntoViewIfNeeded();await shot(p,'04-analysis-'+width,{width,height,state:'synthetic AI structured result'});
  await p.getByRole('button',{name:'요약 업무 후보 검토',exact:true}).click();
  const review=p.getByRole('region',{name:'요약 업무 검토',exact:true});await review.scrollIntoViewIfNeeded();
  const fields=review.locator('fieldset');await expect(fields).toHaveCount(2);
  await expect(fields.nth(0).getByLabel('마감일',{exact:true})).toHaveValue('2026-12-18');
  await expect(fields.nth(1).getByLabel('마감일',{exact:true})).toHaveValue('');
  await expect(review.locator('.od-task-details').first()).not.toHaveAttribute('open','');await expect(review.getByText('0건 선택',{exact:true})).toBeVisible();
  await fields.nth(0).getByLabel('이 업무를 검토하고 선택',{exact:true}).check();
  await expect(review.getByText('1건 선택',{exact:true})).toBeVisible();
  await fields.nth(0).getByLabel('업무 제목',{exact:true}).fill('합성 검수 자료 제출');
  const details=fields.nth(0).locator('.od-task-details');await details.locator('summary').click();
  await fields.nth(0).getByLabel('분류',{exact:true}).selectOption('교육');await fields.nth(0).getByLabel('중요도',{exact:true}).selectOption('high');
  await shot(p,'05c-details-expanded-'+width,{width,height,state:'editable classification, priority and evidence'});
  await details.locator('summary').click();
  await shot(p,'05-task-review-'+width,{width,height,state:'separate dates and explicit selection'});
  await fields.nth(1).scrollIntoViewIfNeeded();await shot(p,'05b-uncertain-date-'+width,{width,height,state:'missing year left blank'});
  await review.getByRole('button',{name:'선택한 업무 등록',exact:true}).click();
  const save=p.getByRole('dialog',{name:'업무 후보 등록',exact:true});await save.getByRole('button',{name:'등록',exact:true}).click();
  await p.getByText('선택한 업무가 등록되었습니다. 달력과 오늘의 보건업무에 반영했습니다.',{exact:true}).waitFor();
  expect(await p.evaluate(()=>window.__mrcQA.tasks().tasks.length)).toBe(1);
  expect(await p.evaluate(()=>window.__mrcQA.tasks().tasks[0].category)).toBe('교육');expect(await p.evaluate(()=>window.__mrcQA.tasks().tasks[0].priority)).toBe('high');
  expect(await p.evaluate(()=>window.__mrcQA.calls.filter(c=>c==='task-save').length)).toBe(1);
  await shot(p,'06-saved-'+width,{width,height,state:'one selected local task, no calendar API'});
  await p.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();
  const replace=p.getByRole('dialog',{name:'공문 업무 후보',exact:true});await replace.getByRole('button',{name:'취소',exact:true}).click();
  await expect(review).toBeVisible();await expect(fields.nth(0).getByLabel('업무 제목',{exact:true})).toHaveValue('합성 검수 자료 제출');
  await p.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();await replace.getByRole('button',{name:'다시 분석',exact:true}).click();
  await p.getByRole('dialog',{name:'공문 AI 전송 확인',exact:true}).getByRole('button',{name:'취소',exact:true}).click();
  expect(await p.getByRole('region',{name:'요약 업무 검토',exact:true}).count()).toBe(0);
  expect(await p.evaluate(()=>window.__mrcQA.tasks().tasks.length)).toBe(1);
  expect(await p.evaluate(()=>window.__mrcQA.calls.filter(c=>c==='synthetic-ai-text').length)).toBe(1);
  await p.goto(origin+'/palette/index.html');await p.locator('.mrc-clock').waitFor();
  await p.getByText('합성 검수 자료 제출',{exact:false}).first().waitFor();
  await shot(p,'07-desktop-projection-'+width,{width,height,state:'actual product widgets with persisted synthetic task'});
  // One logical task, two date projections: completion travels through the existing task provider.
  const calendar=p.locator('.calendar-capture-host');
  await calendar.getByRole('checkbox',{name:/합성 검수 자료 제출 완료 처리/}).first().click();
  await expect(calendar.getByRole('checkbox',{name:/합성 검수 자료 제출 완료 해제/}).first()).toHaveAttribute('aria-checked','true');
  expect(await p.evaluate(()=>window.__mrcQA.tasks().tasks[0].completed)).toBe(true);
  await shot(p,'08-calendar-completed-'+width,{width,height,state:'same Task completion; no external event mutation'});
  await p.getByRole('checkbox',{name:'달력 완료 업무 숨기기',exact:true}).check();
  expect(await calendar.getByRole('checkbox',{name:/합성 검수 자료 제출 완료 해제/}).count()).toBe(0);
  await p.getByRole('checkbox',{name:'달력 완료 업무 숨기기',exact:true}).uncheck();
  await calendar.getByRole('checkbox',{name:/합성 검수 자료 제출 완료 해제/}).first().click();
  await p.reload();await p.locator('.mrc-clock').waitFor();
  await expect(p.locator('.calendar-capture-host').getByRole('checkbox',{name:/합성 검수 자료 제출 완료 처리/}).first()).toHaveAttribute('aria-checked','false');
  await shot(p,'09-calendar-restored-'+width,{width,height,state:'persisted task restored; unfinished deadline preserved'});
  await p.evaluate(()=>{
   const base=window.__mrcQA.tasks().tasks[0],details={destination:'합성 교육청 담당부서',method:'자료집계시스템',materials:'합성 통계 자료',content:'결과를 확인하고 제출합니다.',evidence:'개인정보 없는 합성 근거',urgent:false};
   const make=(n,title,scheduledDate,dueDate,urgent=false)=>({...base,id:'10000000-0000-4000-8000-'+String(n).padStart(12,'0'),title,scheduledDate,dueDate,completed:false,details:{...details,urgent}});
   window.__mrcQA.replaceTasks([base,make(1,'합성 오늘 마감 업무','2026-12-10','2026-12-14'),make(2,'합성 긴급 확인 업무','2026-12-20','2026-12-21',true),make(3,'합성 기한 초과 업무','2026-12-10','2026-12-13'),make(4,'합성 미래 마감 업무','2026-12-19','2026-12-21')]);
  });
  await p.locator('.mrc-task-list').getByRole('button',{name:'합성 오늘 마감 업무 상세보기',exact:true}).waitFor();
  await expect(p.locator('.mrc-task-list').getByRole('button',{name:'합성 긴급 확인 업무 상세보기',exact:true})).toBeVisible();
  await expect(p.locator('.mrc-task-list').getByRole('button',{name:'합성 기한 초과 업무 상세보기',exact:true})).toBeVisible();
  expect(await p.locator('.mrc-task-list').getByRole('button',{name:'합성 미래 마감 업무 상세보기',exact:true}).count()).toBe(0);
  await shot(p,'12-priority-and-future-tasks-'+width,{width,height,state:'today due, explicit urgent and unfinished overdue; future only in calendar/DDay'});
  await p.locator('.mrc-task-list').getByRole('button',{name:'합성 오늘 마감 업무 상세보기',exact:true}).click();
  await p.getByRole('heading',{name:'공문 업무 정보',exact:true}).waitFor();
  await shot(p,'13-submission-details-'+width,{width,height,state:'persisted destination, method and materials on existing task editor'});
  await p.getByRole('button',{name:'할 일 관리 닫기',exact:true}).click();
  await p.evaluate(()=>{const rows=window.__mrcQA.tasks().tasks;const base=rows[0];base.calendarLink={target:{service:'google',accountId:'synthetic-google',calendarId:'qa-calendar'},requestId:base.id.replace(/-/g,''),date:base.dueDate,title:base.title,description:'합성 제출 정보만 전송',state:'pending',eventId:null};window.__mrcQA.replaceTasks(rows);});
  await p.locator('.mrc-task-list').getByRole('button',{name:'합성 검수 자료 제출 상세보기',exact:true}).click();
  await p.getByRole('button',{name:'Calendar 연동만 다시 시도',exact:true}).click();
  await p.getByRole('status').filter({hasText:'Calendar 연동을 완료하지 못했습니다. 로컬 업무는 유지됩니다.'}).waitFor();
  expect(await p.evaluate(()=>window.__mrcQA.tasks().tasks.length)).toBe(5);
  await shot(p,'14-calendar-link-failure-'+width,{width,height,state:'missing synthetic write bridge; local task retained; retry does not create another task'});
  await p.getByRole('button',{name:'할 일 관리 닫기',exact:true}).click();
  // DataTransfer is a browser fixture. Native Windows file drag/drop remains NOT RUN.
  await p.locator('.calendar-capture-host').evaluate(el=>{const d=new DataTransfer();d.items.add(new File(['fixture'], 'synthetic.png',{type:'image/png'}));el.dispatchEvent(new DragEvent('dragenter',{bubbles:true,dataTransfer:d}));});
  await p.getByRole('status').filter({hasText:'공문 이미지를 놓으면'}).waitFor();
  await shot(p,'10-calendar-image-drop-'+width,{width,height,state:'synthetic DataTransfer on actual calendar; not native Windows drag'});
  await p.context().close();
  const quick=await open(width,height,'empty');await quick.evaluate(()=>window.__qa.tool('official-capture'));
  await quick.getByRole('dialog',{name:'공문으로 업무 만들기',exact:true}).waitFor();
  await quick.getByText('이미지 1 · 650 × 420',{exact:true}).waitFor();
  await shot(quick,'11-quick-capture-'+width,{width,height,state:'actual shared image workflow, seeded image, synthetic preload'});
  await quick.getByRole('button',{name:'가림 적용본 확인',exact:true}).click();
  await quick.getByRole('checkbox',{name:'가림 적용본과 순서를 확인했습니다',exact:true}).check();
  await quick.getByRole('button',{name:'확인한 이미지 로컬 OCR',exact:true}).click();
  await expect(quick.getByLabel('내용 확인 · OCR 텍스트',{exact:true})).toHaveValue(/자료 제출/);
  await quick.getByRole('button',{name:'전송 전 내용 검토',exact:true}).click();
  await quick.getByRole('dialog',{name:'공문 AI 전송 확인',exact:true}).getByRole('button',{name:'확인 후 전송',exact:true}).click();
  await quick.getByRole('button',{name:'업무 확인',exact:true}).click();
  const quickReview=quick.getByRole('region',{name:'요약 업무 검토',exact:true});
  await expect(quickReview.locator('fieldset')).toHaveCount(2);
  await quickReview.locator('fieldset').first().scrollIntoViewIfNeeded();
  await shot(quick,'15-quick-multiple-work-review-'+width,{width,height,state:'shared AI response fixture; unselected candidates; separate dates and submission information'});
  await quickReview.locator('fieldset').first().getByLabel('이 업무를 검토하고 선택',{exact:true}).check();
  await quickReview.getByRole('button',{name:'선택한 업무 등록',exact:true}).click();
  await quick.getByRole('dialog',{name:'업무 후보 등록',exact:true}).getByRole('button',{name:'등록',exact:true}).click();
  await quick.getByText('선택한 업무가 등록되었습니다. 달력과 오늘의 보건업무에 반영했습니다.',{exact:true}).waitFor();
  expect(await quick.evaluate(()=>window.__mrcQA.tasks().tasks.length)).toBe(1);
  await shot(quick,'16-quick-single-work-saved-'+width,{width,height,state:'one selected task saved once; no external default selected'});
  await quick.context().close();
 }
 }
}finally{
 await writeFile(join(out,'RESULT.json'),JSON.stringify(result,null,2));
 await writeFile(join(out,'SHA256SUMS.txt'),'');for(const file of result.files){const b=await readFile(join(out,file));await writeFile(join(out,'SHA256SUMS.txt'),createHash('sha256').update(b).digest('hex')+'  '+file+'\n',{flag:'a'});}
 await browser.close();await new Promise(r=>server.close(r));
 if(result.runtimeErrors.length)process.exitCode=1;
 console.log(JSON.stringify({source:result.source,captured:result.files.length,errors:result.runtimeErrors}));
}
