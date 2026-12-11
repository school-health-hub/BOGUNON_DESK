import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const {chromium}=await import(pathToFileURL(process.env.DESIGN_PLAYWRIGHT).href);
const out=resolve(process.env.DESIGN_OUTPUT),html=await readFile('docs/design/desktop-widget-refinement/c.html','utf8'),font=await readFile('src/newsletter/rendering/fonts/PretendardVariable.woff2');
await mkdir(out,{recursive:true});
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(path==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);}else if(path==='/src/newsletter/rendering/fonts/PretendardVariable.woff2'){res.writeHead(200,{'Content-Type':'font/woff2'});res.end(font);}else{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={classification:'CLOUD CHROMIUM DESIGN PROPOSALS ONLY — NOT WINDOWS / NOT ELECTRON QA',baseSource:'479f086ee08df64c43bc7d116e8c577bff214a61',controller:process.env.GITHUB_SHA,fixtureDate:'2026-12-14',synthetic:true,dpr:1,browserScale:'100%',osDpi:'NOT RUN',productModified:false,packaging:'NOT RUN',checks:[],files:[]};
const images={},crops={};
try{
 for(const [width,height]of [[1440,900],[1024,720]]){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'ko-KR',colorScheme:'light'});
 for(const variant of ['C'])for(const state of ['populated','empty']){
 const page=await context.newPage();const unexpected=[];page.on('request',r=>{if(!r.url().startsWith(url))unexpected.push(r.url());});
 await page.goto(url+'/?variant='+variant+'&state='+state);await page.waitForFunction(()=>window.__designReady);await page.evaluate(()=>document.fonts.ready);
 const g=await page.evaluate(()=>{
 const bounds=el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};
 return{widgets:[...document.querySelectorAll('.widget')].map(el=>({id:el.dataset.widget,...bounds(el),overflow:el.scrollHeight>el.clientHeight+1})),dock:bounds(document.querySelector('.dock')),launcher:bounds(document.querySelector('.launcher')),font:document.fonts.check('14px Pretendard','보건실'),days:document.querySelectorAll('.day').length,today:document.querySelectorAll('.day.today').length,tasks:document.querySelectorAll('.task-row').length,done:document.querySelectorAll('.task-row.done').length,horizontal:document.body.scrollWidth>innerWidth,more:[...document.querySelectorAll('.more')].map(x=>x.textContent)};
 });
 const name=variant+'-'+state+'-'+width+'x'+height+'.png';const png=await page.screenshot({path:join(out,name)});images[name]=png;
 console.log('DESIGN_GEOMETRY '+JSON.stringify({variant,state,width,height,...g}));
 const overlaps=(a,b)=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y;
 assert.equal(g.font,true,'Existing Pretendard must load');assert.equal(g.horizontal,false);assert.equal(g.widgets.length,4);assert.equal(g.days,35);assert.equal(g.today,1);assert.equal(g.tasks,state==='empty'?0:6);assert.equal(g.done,state==='empty'?0:2);assert.equal(unexpected.length,0,'No external API/assets');
 if(state==='populated')assert.deepEqual(g.more,['+2']);
 for(let i=0;i<g.widgets.length;i++){const a=g.widgets[i];assert(a.x>=0&&a.y>=0&&a.right<=width&&a.bottom<=height,'widget inside viewport '+a.id);assert.equal(a.overflow,false,'widget clipped '+a.id);assert(!overlaps(a,g.dock),'Dock collision '+a.id);assert(!overlaps(a,g.launcher),'Launcher collision '+a.id);for(let j=i+1;j<g.widgets.length;j++)assert(!overlaps(a,g.widgets[j]),'Widget collision');}
 assert.equal(g.launcher.w,196);assert.equal(g.launcher.h,40);
 report.checks.push({variant,state,viewport:{width,height},status:'PASS',geometry:g});
 if(width===1440){crops[state]={};for(const id of ['clock','summary','calendar','tasks'])crops[state][id]=(await page.locator('[data-widget="'+id+'"]').screenshot()).toString('base64');}
 if(state==='populated'){const dense=await page.evaluate(()=>{const list=document.querySelector('.task-list'),heading=document.querySelector('.tasks .heading'),y=heading.getBoundingClientRect().y;const rows=[...list.children];for(const row of rows)list.append(row.cloneNode(true));list.scrollTop=list.scrollHeight;const a=list.getBoundingClientRect(),b=list.lastElementChild.getBoundingClientRect();return{count:list.children.length,scroll:list.scrollHeight>list.clientHeight,lastReachable:b.bottom<=a.bottom+1,headerStable:heading.getBoundingClientRect().y===y};});assert.equal(dense.count,12);assert(dense.scroll&&dense.lastReachable&&dense.headerStable);report.checks.push({variant,state:'12-task-scroll-stress',viewport:{width,height},status:'PASS',...dense});}
 await page.close();
 }
 await context.close();
 }
 const context=await browser.newContext({viewport:{width:1440,height:1800},deviceScaleFactor:1});const page=await context.newPage();
 await page.setContent('<style>html,body{margin:0}img{display:block;width:1440px;height:900px}</style>'+['populated','empty'].map(state=>'<img src="data:image/png;base64,'+images['C-'+state+'-1440x900.png'].toString('base64')+'">').join(''));await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));images['C-COMPARE-1440x1800.png']=await page.screenshot({path:join(out,'C-COMPARE-1440x1800.png')});
 await page.setViewportSize({width:900,height:1000});
 const fontData=font.toString('base64'),img=(state,id)=>'<img src="data:image/png;base64,'+crops[state][id]+'">';
 await page.setContent('<style>@font-face{font-family:P;src:url(data:font/woff2;base64,'+fontData+')}*{box-sizing:border-box}body{margin:0;padding:26px;background:#f7f1f4;color:#343044;font-family:P,sans-serif}h1{font-size:28px;margin:0 0 10px}p{font-size:16px;margin:0 0 24px;color:#62576a;line-height:1.6}h2{font-size:19px;margin:0 0 12px}.row{display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:start;margin-bottom:26px}.sample{min-width:0}.sample img{width:100%;display:block;border-radius:22px}.label{font-size:16px;margin:0 0 10px;font-weight:650}.calendar{max-width:620px;margin:0 auto 26px}.calendar img{width:100%;display:block;border-radius:25px}.notice{font-size:14px;border-top:1px solid #d9c8d1;padding-top:12px;line-height:1.8}</style><h1>C · Modern Rose Workspace</h1><p>Cloud 브라우저 디자인 시안 · 합성 데이터 · 실제 Windows 실행 아님<br>모바일용 세부 확대입니다. 실크기와 배치는 1440×900 원본을 확인하세요.</p><div class="row"><div class="sample"><div class="label">디지털 시계 · B 기준</div>'+img('populated','clock')+'</div><div class="sample"><div class="label">오늘의 보건실 · B 기준</div>'+img('populated','summary')+'</div></div><h2>월간 달력 · A의 주별 구분선과 일정 색상</h2><div class="calendar">'+img('populated','calendar')+'</div><h2>오늘의 보건업무 · 등록 / 빈 상태 비교</h2><div class="row"><div class="sample"><div class="label">업무 6개 · 완료 2개</div>'+img('populated','tasks')+'</div><div class="sample"><div class="label">빈 상태 · 컴팩트 크기 예시</div>'+img('empty','tasks')+'</div></div><h2>오늘의 보건실 · 빈 상태</h2><div class="calendar">'+img('empty','summary')+'</div><div class="notice">시계·요약·업무: B안 / 달력 구분선·일정 색상: A안 / 공통 라운딩·타이포그래피: B안<br>빈 상태의 높이는 수동 컴팩트 크기 예시입니다. 기존 사용자 배치를 자동 변경하지 않습니다.<br>기존 A/B·제품 코드·학교 주소·인증·데이터·Dock·Compact Launcher 변경 없음. 제품 적용·패키징은 승인 대기.</div>');
 await page.evaluate(()=>document.fonts.ready);await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));images['C-MOBILE-DETAILS.png']=await page.screenshot({path:join(out,'C-MOBILE-DETAILS.png'),fullPage:true});
 await context.close();report.status='PASS';
}catch(error){report.status='FAIL';report.error=String(error.stack||error);throw error;}
finally{await browser.close();await new Promise(r=>server.close(r));for(const [name,png]of Object.entries(images)){const sha256=createHash('sha256').update(png).digest('hex');report.files.push({name,bytes:png.length,sha256});}await writeFile(join(out,'DESIGN-RESULT.json'),JSON.stringify(report,null,2));await writeFile(join(out,'SHA256SUMS.txt'),report.files.map(f=>f.sha256+'  '+f.name).join('\n')+'\n');console.log('DESIGN_RESULT '+JSON.stringify(report));for(const [name,png]of Object.entries(images)){const b=png.toString('base64');for(let i=0;i<b.length;i+=10000)console.log('DESIGN_PNG '+name+' '+b.slice(i,i+10000));}}
