import {runWidgetEditorChecks} from './b20-widget-editor-renderer.mjs';
import {chromium,expect} from '@playwright/test';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join,resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';
import * as crypto from 'node:crypto';
import ts from 'typescript';
const out=resolve(process.env.MRC_EVIDENCE),root=resolve('build/electron-p0-app/renderer');await mkdir(out,{recursive:true});
async function sourceModule(path,deps={}){const exports={};const js=ts.transpileModule(await readFile(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;new Function('require','exports',js)(name=>{if(name in deps)return deps[name];throw Error('Unexpected QA source import '+name);},exports);return exports;}
const protocol=await sourceModule('electron-p0/desktop-surface-protocol.ts');
const layouts=await sourceModule('src/dashboard/layouts.ts',{'./types':{WIDGET_LAYOUT_VERSION:1}});
const domain=await sourceModule('electron-p0/main/desktop-surface-domain.ts',{'node:crypto':crypto,'../desktop-surface-protocol.js':protocol});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=resolve(root,'.'+pathname);if(!file.startsWith(root+'/')&&!file.startsWith(root+'\\'))throw Error('path');const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});
const widgetEditorOnly=process.argv.includes('--widget-editor');
const result={classification:'BUILT PRODUCT PALETTE REACT RENDERER / CLOUD CHROMIUM / SYNTHETIC PRELOAD BRIDGES — NOT NATIVE WINDOWS ELECTRON',source:process.env.MRC_SOURCE,controller:process.env.GITHUB_SHA,osDpi125:'NOT RUN',osDpi150:'NOT RUN',hostedOAuth:'NOT RUN',packaging:'NOT RUN',checks:[],files:[]};
const pngs={};let activePage;
const record=(name,detail={})=>result.checks.push({name,status:'PASS',...detail});
async function capture(page,name){const b=await page.screenshot({path:join(out,name+'.png')});pngs[name+'.png']=b;}
async function fixture(width,height,state,widgetFixture){
 const base=layouts.createDefaultDashboardLayout(),seed=domain.reconcileDesktopProfiles({version:2,mode:'palette',profiles:{},dockProfileKey:null},[{id:1,label:'Cloud QA',primary:true,workArea:{x:0,y:0,width,height},scaleFactor:1}],base,'2026-12-14T00:41:26.000Z');
 const surface=[...seed.displayProfiles.values()][0];surface.profiles=[{profileKey:surface.profileKey,label:'Cloud QA',connected:true,ownedWidgetIds:surface.ownedWidgetIds}];
 if(widgetFixture==='sparse'){
  surface.layout={...surface.layout,widgets:surface.layout.widgets.map(widget=>{
   if(widget.type==='school-systems')return {...widget,visible:true,settings:{launcherPosition:{x:.3,y:.05}}};
   if(widget.type==='clock')return {...widget,x:0,y:4,w:4,h:2,visible:true};
   if(widget.type==='quick-memo')return {...widget,x:0,y:2,w:4,h:2,visible:false};
   return {...widget,visible:false};
  })};
  surface.ownedWidgetIds=[...new Set([...surface.ownedWidgetIds,'widget-quick-memo'])];
  surface.profiles[0].ownedWidgetIds=surface.ownedWidgetIds;
 }
 return {surface,widgetFixture,settings:{version:1,dashboard:base,dock:{version:2,items:['home','online-health-room','bogunon','toolbox','work-folder','quick-memo','settings'].map(id=>({id,visible:true}))}},state};
}
async function open(width,height,state,widgetFixture){
 const context=await browser.newContext({viewport:{width,height},locale:'ko-KR',timezoneId:'Asia/Seoul',deviceScaleFactor:1});
 if(widgetEditorOnly)await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
 const page=await context.newPage();activePage=page;await page.clock.setFixedTime(new Date('2026-12-14T00:41:26.000Z'));
 await page.addInitScript(f=>{
 const menuObservers=new Set();
 const NativeMutationObserver=window.MutationObserver;
 window.MutationObserver=class extends NativeMutationObserver{
  observe(target,options){
   if(target.hasAttribute?.('data-widget-id')&&options.attributeFilter?.length===1&&options.attributeFilter[0]==='style')menuObservers.add(this);
   return super.observe(target,options);
  }
  disconnect(){menuObservers.delete(this);super.disconnect();}
 };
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
 window.__mrcQA={calls:[],hitRegions:[],surface,tasks,events,menuObserverCount:()=>menuObservers.size,replaceTasks:rows=>{put('qa-tasks',{...tasks(),revision:tasks().revision+1,tasks:rows});taskListeners.forEach(fn=>fn());}};
 const call=(name)=>window.__mrcQA.calls.push(name);
 let checkpoint;
 window.electronPalette={readSettings:async()=>f.settings,readSurface:async()=>surface(),readOnlineHealthRoom:async()=>({enabled:true,url:'https://example.invalid/qa'}),
 writeLayout:async layout=>{call('writeLayout');put('qa-surface',{...surface(),layout});surfaceListeners.forEach(fn=>fn());return surface();},
 beginEdit:async()=>{checkpoint=structuredClone(surface());},finishEdit:async commit=>{if(!commit&&checkpoint)put('qa-surface',checkpoint);checkpoint=undefined;return surface();},
 onSurfaceChanged:fn=>{surfaceListeners.add(fn);return()=>surfaceListeners.delete(fn);},onSettingsActive:()=>()=>{},
 setHitRegions:async regions=>{window.__mrcQA.hitRegions=regions;},setInteractive:async()=>{},ready:async()=>{},
 openWorkspace:async()=>call('openWorkspace'),openBogunon:async()=>true,openWorkFolder:async()=>'opened',openSettings:async()=>call('openSettings'),openTool:async id=>call('openTool:'+id),
 readMemo:()=>ok({version:1,text:'합성 메모',revision:0}),writeMemo:input=>ok(input),
 updateWidget:async ({action,widgetId})=>{
  if(f.widgetFixture==='sparse'&&['show','hide'].includes(action)){
   const current=surface();
   put('qa-surface',{...current,layout:{...current.layout,widgets:current.layout.widgets.map(widget=>widget.id===widgetId?{...widget,visible:action==='show'}:widget)}});
  }
  return surface();
 },applyStarter:async()=>surface(),setDockMonitor:async()=>surface()};
 window.electronPaletteTasks={load:()=>ok({document:tasks(),recovered:false}),save:async(doc,revision)=>{if(revision!==tasks().revision)return {ok:false,error:{code:'CONFLICT',message:'합성 revision 충돌'}};call('task-save');put('qa-tasks',{...doc,revision:revision+1});return {ok:true,data:{document:tasks(),recovered:false}};},onChange:fn=>{taskListeners.add(fn);return()=>taskListeners.delete(fn);}};
 window.electronPaletteCalendarEvents={load:()=>ok({document:events(),recovered:false}),save:async input=>{const current=events();call('event-save');const row={...input.event,createdAt:current.events.find(e=>e.id===input.event.id)?.createdAt??stamp,updatedAt:stamp};put('qa-events',{...current,revision:current.revision+1,events:[...current.events.filter(e=>e.id!==row.id),row]});return {ok:true,data:{document:events(),recovered:false}};},remove:async input=>{const current=events();call('event-remove');put('qa-events',{...current,revision:current.revision+1,events:current.events.filter(e=>e.id!==input.id)});return {ok:true,data:{document:events(),recovered:false}};},onChange:fn=>{eventListeners.add(fn);return()=>eventListeners.delete(fn);}};
 window.electronSchoolShortcuts={load:()=>ok({schoolName:'합성 학교',revision:0,environment:'school',visibility:{portal:true,neis:true,edufine:true,evpn:false},available:{portal:true,neis:true,edufine:true,evpn:false},readonly:false}),onChange:()=>()=>{},open:system=>{call('school-open:'+system);return ok({status:'launched'});}};
 const status=async()=>({phase:'connected',email:null,reason:null});
 window.electronGoogleCalendar={status,refreshStatus:status,connect:status,cancel:status,disconnect:status,reconnect:status,switchAccount:status};
 window.electronGoogleCalendarRead={calendars:async()=>({accountId:'synthetic-google',data:[{id:'qa-calendar',title:'합성 QA Calendar',timeZone:'Asia/Seoul',color:'#557b91',accessRole:'owner'}],loadedAt:stamp}),events:async()=>({accountId:'synthetic-google',data:google,loadedAt:stamp}),event:async()=>({accountId:'synthetic-google',data:google[0]??null})};
 window.electronBogunonCalendar={status:()=>ok({configured:true,status:'signedIn',identity:{accountId:owner,epoch:1}}),list:()=>ok(bogunon),onChange:()=>()=>{},onData:()=>()=>{},write:async()=>({ok:false,code:403,message:'합성 Renderer QA에서는 운영 쓰기 없음'})};
 },await fixture(width,height,state,widgetFixture));
 const unexpected=[];page.on('request',r=>{if(!r.url().startsWith(origin))unexpected.push(r.url());});page.on('pageerror',e=>{result.runtimeErrors??=[];result.runtimeErrors.push(String(e).slice(0,500));});
 await page.goto(origin+'/palette/index.html');await page.addStyleTag({content:'html::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(ellipse at 11% 7%,#fdfaf4 0,transparent 48%),radial-gradient(ellipse at 16% 80%,#e1e8e4 0,transparent 56%),linear-gradient(128deg,#eee9e4,#e3d9dd 66%,#d6c9d0)}html::after{content:"Cloud Product Renderer · 합성 Preload / 합성 배경 · Windows Electron 아님";position:fixed;bottom:14px;left:18px;max-width:250px;color:#62576a;font:12px sans-serif;pointer-events:none}'});await page.locator('.mrc-clock').waitFor();await page.evaluate(()=>document.fonts.ready);if(!widgetFixture){await expect(page.locator('[data-summary-events]')).toHaveText(state==='empty'?'0':'3');await expect(page.locator('.mrc-task-list li')).toHaveCount(state==='empty'?0:6);}
 return {context,page,unexpected};
}
async function geometry(page){
 const g=await page.evaluate(()=>{const rect=el=>{const b=el.getBoundingClientRect();return{x:b.x,y:b.y,right:b.right,bottom:b.bottom,w:b.width,h:b.height};};return {cards:[...document.querySelectorAll('[data-widget-type]')].map(el=>({...rect(el),type:el.dataset.widgetType})),dock:rect(document.querySelector('.palette-dock-region')),width:innerWidth,height:innerHeight,horizontal:document.documentElement.scrollWidth>innerWidth,background:getComputedStyle(document.body).backgroundColor,scopes:[...document.querySelectorAll('.mrc-widget')].map(el=>({cls:el.className,overflow:el.scrollHeight>el.clientHeight+1}))};});
 const overlap=(a,b)=>a.x<b.right-1&&a.right>b.x+1&&a.y<b.bottom-1&&a.bottom>b.y+1;
 expect(g.horizontal).toBe(false);expect(g.background).toBe('rgba(0, 0, 0, 0)');expect(g.cards).toHaveLength(4);
 for(let i=0;i<g.cards.length;i++){const a=g.cards[i];expect(a.x).toBeGreaterThanOrEqual(0);expect(a.y).toBeGreaterThanOrEqual(0);expect(a.right).toBeLessThanOrEqual(g.width+1);expect(a.bottom).toBeLessThanOrEqual(g.height+1);expect(overlap(a,g.dock)).toBe(false);for(let j=i+1;j<g.cards.length;j++)expect(overlap(a,g.cards[j])).toBe(false);}
 console.log('MRC_GEOMETRY '+JSON.stringify(g));for(const s of g.scopes)expect(s.overflow,'unexpected outer widget scroll '+s.cls).toBe(false);
 return g;
}
try{
 if(widgetEditorOnly){await runWidgetEditorChecks({open,capture,record});}
 else{
 for(const [width,height]of [[1440,900],[1024,720]])for(const state of ['populated','empty']){
 const {context,page,unexpected}=await open(width,height,state);const g=await geometry(page);expect(unexpected).toEqual([]);expect(await page.evaluate(()=>window.__mrcQA.calls.filter(x=>x==='writeLayout'))).toEqual([]);
 if(state==='populated')await expect(page.locator('.mrc-event').first()).toBeVisible();await capture(page,'C-PRODUCT-'+state+'-'+width);
 record('Actual built Palette '+state+' '+width+'x'+height,{geometry:g});
 if(state==='populated'&&width===1440){
 await page.locator('.mrc-summary').getByRole('button',{name:'오늘 일정 목록',exact:true}).click();const day=page.locator('.palette-day-overlay .rose-dialog');await expect(day.getByRole('button',{name:/교직원 안전교육/})).toBeVisible();await expect(day.getByRole('button',{name:/건강검진 결과 확인/})).toBeVisible();await expect(day.getByRole('button',{name:/보건교육 협의/})).toBeVisible();await capture(page,'C-PRODUCT-day-panel');
 await day.getByRole('button',{name:'일정 추가',exact:true}).click();await day.getByLabel('일정 제목',{exact:true}).fill('C Renderer 검증 일정');await day.getByRole('button',{name:'일정 저장',exact:true}).click();await expect(page.locator('[data-summary-events]')).toHaveText('4');
 await day.getByRole('button',{name:/C Renderer 검증 일정/}).click();await day.getByRole('button',{name:'일정 수정',exact:true}).click();await day.getByLabel('일정 제목',{exact:true}).fill('C Renderer 검증 일정 수정');await day.getByRole('button',{name:'일정 저장',exact:true}).click();await day.getByRole('button',{name:/C Renderer 검증 일정 수정/}).click();await day.getByRole('button',{name:'일정 삭제',exact:true}).click();await page.locator('.work-confirmation .rose-dialog').getByRole('button',{name:'일정 삭제',exact:true}).click();await expect(page.locator('[data-summary-events]')).toHaveText('3');
 await day.getByRole('button',{name:/교직원 안전교육/}).click();await expect(day.getByRole('heading',{name:'교직원 안전교육 · Google',exact:true})).toBeVisible();await capture(page,'C-PRODUCT-google-editor-route');await page.keyboard.press('Escape');
 record('Existing local Calendar create/edit/delete refreshes C counts; Google editor route retained (synthetic bridges only)');

 const check=page.getByRole('checkbox',{name:'보건실 운영 보고 초안 정리 완료 처리',exact:true});await check.click();await expect(page.locator('[data-summary-remaining]')).toHaveText('3');await expect(page.getByRole('checkbox',{name:'보건실 운영 보고 초안 정리 완료 해제',exact:true})).toBeVisible();await page.getByRole('checkbox',{name:'보건실 운영 보고 초안 정리 완료 해제',exact:true}).click();await expect(page.locator('[data-summary-remaining]')).toHaveText('4');
 await page.locator('.mrc-tasks').getByRole('button',{name:'할 일 추가',exact:true}).click();const task=page.getByRole('dialog',{name:'할 일 추가',exact:true});await task.getByLabel('업무 제목').fill('C Renderer 합성 추가 업무');await task.getByRole('button',{name:'할 일 저장',exact:true}).click();await expect(page.locator('.mrc-task-list li')).toHaveCount(7);await expect(page.locator('[data-summary-remaining]')).toHaveText('5');record('Live provider task create/complete/uncomplete and summary refresh; existing calendar day panel shows all three sources');
 // Only a new synthetic task was added. Actual auth/servers were not used.
 }
 if(state==='populated'){
 await page.evaluate(()=>{const q=window.__mrcQA,original=q.tasks().tasks;const rows=Array.from({length:20},(_,i)=>({...original[i%original.length],id:'12345678-1234-4123-8123-'+String(i+1).padStart(12,'0'),title:'긴 합성 업무 '+(i+1)+' · 보건업무 검토 및 일정 확인',completed:false}));q.replaceTasks(rows);});
 await expect(page.locator('.mrc-task-list li')).toHaveCount(20);const header=await page.locator('.mrc-tasks>.panel__header').boundingBox();await page.locator('.mrc-task-list').evaluate(el=>{el.scrollTop=el.scrollHeight;});await expect(page.locator('.mrc-task-list li').last().locator('.mrc-task-title')).toBeInViewport();expect((await page.locator('.mrc-tasks>.panel__header').boundingBox()).y).toBe(header.y);await capture(page,'C-PRODUCT-long-list-'+width);record('20 real provider tasks, last entry reachable with fixed add/progress '+width);
 }
 await context.close();
 }
 const {context,page}=await open(1440,900,'populated');const saved=await page.evaluate(()=>window.__mrcQA.surface().layout);await page.getByRole('button',{name:'위젯 편집',exact:true}).click();await page.getByRole('button',{name:'날짜·시계 이동',exact:true}).waitFor();await capture(page,'C-PRODUCT-edit');
 const clock=page.locator('[data-widget-type="clock"]'),handle=await clock.getByRole('button',{name:'날짜·시계 이동',exact:true}).boundingBox();await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);await page.mouse.down();await page.mouse.move(handle.x-170,handle.y+handle.height/2,{steps:12});await page.mouse.up();await expect.poll(()=>page.evaluate(()=>window.__mrcQA.calls.filter(x=>x==='writeLayout').length)).toBeGreaterThan(0);await page.getByRole('button',{name:'취소',exact:true}).click();expect(await page.evaluate(()=>window.__mrcQA.surface().layout)).toEqual(saved);
 await page.getByRole('button',{name:'위젯 편집',exact:true}).click();const drag=await clock.getByRole('button',{name:'날짜·시계 이동',exact:true}).boundingBox();await page.mouse.move(drag.x+drag.width/2,drag.y+drag.height/2);await page.mouse.down();await page.mouse.move(drag.x-170,drag.y+drag.height/2,{steps:12});await page.mouse.up();await page.waitForTimeout(150);await page.getByRole('button',{name:'완료',exact:true}).click();const before=await clock.boundingBox(),layout=await page.evaluate(()=>window.__mrcQA.surface().layout);expect(layout.gridProfile).toBe('modern-rose-c');await page.reload();await page.locator('.mrc-clock').waitFor();const after=await clock.boundingBox();expect(Math.abs(before.x-after.x)).toBeLessThanOrEqual(1);expect(await page.evaluate(()=>window.__mrcQA.surface().layout)).toEqual(layout);await capture(page,'C-PRODUCT-custom-restored');record('Actual RGL mouse drag, cancel checkpoint, edit save and reload restore without density jump');await context.close();
 }
 expect(result.runtimeErrors??[]).toEqual([]);
 result.status='PASS';
}catch(error){result.status='FAIL';result.error=String(error.stack||error).slice(0,4000);if(activePage&&!activePage.isClosed()){await capture(activePage,'C-PRODUCT-FAIL').catch(()=>{});console.log('MRC_SAFE_DOM '+(await activePage.locator('body').innerText()).slice(-12000));}process.exitCode=1;}
finally{await browser.close();await new Promise(r=>server.close(r));for(const [name,png]of Object.entries(pngs)){result.files.push({name,bytes:png.length,sha256:createHash('sha256').update(png).digest('hex')});}await writeFile(join(out,'MRC-RENDERER.json'),JSON.stringify(result,null,2));await writeFile(join(out,'SHA256SUMS.txt'),result.files.map(f=>f.sha256+'  '+f.name).join('\n')+'\n');console.log('MRC_RESULT '+JSON.stringify(result));if(!widgetEditorOnly)for(const [name,png]of Object.entries(pngs)){const b=png.toString('base64');for(let n=0;n<b.length;n+=10000)console.log('MRC_PNG '+name+' '+b.slice(n,n+10000));}}
