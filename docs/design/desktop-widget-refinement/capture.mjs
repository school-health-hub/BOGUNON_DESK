import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const {chromium}=await import(pathToFileURL(process.env.DESIGN_PLAYWRIGHT).href);
const out=resolve(process.env.DESIGN_OUTPUT),html=await readFile('docs/design/desktop-widget-refinement/index.html','utf8'),font=await readFile('src/newsletter/rendering/fonts/PretendardVariable.woff2');
await mkdir(out,{recursive:true});
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(path==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);}else if(path==='/src/newsletter/rendering/fonts/PretendardVariable.woff2'){res.writeHead(200,{'Content-Type':'font/woff2'});res.end(font);}else{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={classification:'CLOUD CHROMIUM DESIGN PROPOSALS ONLY — NOT WINDOWS / NOT ELECTRON QA',baseSource:'479f086ee08df64c43bc7d116e8c577bff214a61',controller:process.env.GITHUB_SHA,fixtureDate:'2026-12-14',synthetic:true,dpr:1,browserScale:'100%',osDpi:'NOT RUN',productModified:false,packaging:'NOT RUN',checks:[],files:[]};
const images={},crops={};
try{
 for(const [width,height]of [[1440,900],[1024,720]]){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'ko-KR',colorScheme:'light'});
 for(const variant of ['A','B'])for(const state of width===1440?['populated','empty']:['populated']){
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
 if(state==='populated')assert.deepEqual(g.more,['+2 더 보기']);
 for(let i=0;i<g.widgets.length;i++){const a=g.widgets[i];assert(a.x>=0&&a.y>=0&&a.right<=width&&a.bottom<=height,'widget inside viewport '+a.id);assert.equal(a.overflow,false,'widget clipped '+a.id);assert(!overlaps(a,g.dock),'Dock collision '+a.id);assert(!overlaps(a,g.launcher),'Launcher collision '+a.id);for(let j=i+1;j<g.widgets.length;j++)assert(!overlaps(a,g.widgets[j]),'Widget collision');}
 assert.equal(g.launcher.w,196);assert.equal(g.launcher.h,40);
 report.checks.push({variant,state,viewport:{width,height},status:'PASS',geometry:g});
 if(width===1440&&state==='populated'){crops[variant]={};for(const id of ['clock','summary','calendar','tasks'])crops[variant][id]=(await page.locator('[data-widget="'+id+'"]').screenshot()).toString('base64');}
 await page.close();
 }
 await context.close();
 }
 const context=await browser.newContext({viewport:{width:1440,height:1800},deviceScaleFactor:1});const page=await context.newPage();
 for(const state of ['populated','empty']){await page.setContent('<style>*{box-sizing:border-box}html,body{margin:0;padding:0}img{display:block;width:1440px;height:900px}</style>'+['A','B'].map(v=>'<img src="data:image/png;base64,'+images[v+'-'+state+'-1440x900.png'].toString('base64')+'">').join(''));await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));const name='COMPARE-'+state+'-1440x1800.png';images[name]=await page.screenshot({path:join(out,name)});}
 await page.setViewportSize({width:900,height:1000});const fontData=font.toString('base64');
 await page.setContent('<style>@font-face{font-family:P;src:url(data:font/woff2;base64,'+fontData+')}*{box-sizing:border-box}body{margin:0;padding:26px;background:#f7f1f4;color:#343044;font-family:P,sans-serif}h1{font-size:28px;margin:0 0 10px}p{font-size:16px;margin:0 0 22px;color:#62576a}h2{font-size:19px;margin:0 0 10px}.row{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:24px}.sample{min-width:0}.sample img{width:100%;display:block;border-radius:18px}.label{font-size:16px;margin:0 0 10px;font-weight:650}.notice{font-size:14px;padding-top:10px;border-top:1px solid #d9c8d1;line-height:1.8}</style><h1>위젯 A / B · 모바일 세부 비교</h1><p>Cloud 브라우저 시안 · 합성 데이터 · Windows 실행 화면 아님<br>각 카드를 열 너비에 맞춰 확대했습니다. 실크기 비교는 1440×900 원본을 확인하세요.</p>'+[['clock','디지털 시계'],['summary','오늘의 보건실'],['calendar','월간 달력'],['tasks','오늘의 보건업무']].map(([id,label])=>'<h2>'+label+'</h2><div class="row">'+['A','B'].map(v=>'<div class="sample"><div class="label">'+v+' · '+(v==='A'?'Compact Rose':'Modern Rose Bento')+'</div><img src="data:image/png;base64,'+crops[v][id]+'"></div>').join('')+'</div>').join('')+'<div class="notice">실제 계정·운영 자료 미사용. Google OAuth·학교 주소 자동 설정·Dock·저장 배치는 변경하지 않았습니다.<br>신규 제품 구현·Windows 패키징은 디자인 선택 이후 별도 단계입니다.</div>');
 await page.evaluate(()=>document.fonts.ready);await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));images['MOBILE-DETAILS.png']=await page.screenshot({path:join(out,'MOBILE-DETAILS.png'),fullPage:true});
 await context.close();report.status='PASS';
}catch(error){report.status='FAIL';report.error=String(error.stack||error);throw error;}
finally{await browser.close();await new Promise(r=>server.close(r));for(const [name,png]of Object.entries(images)){const sha256=createHash('sha256').update(png).digest('hex');report.files.push({name,bytes:png.length,sha256});}await writeFile(join(out,'DESIGN-RESULT.json'),JSON.stringify(report,null,2));await writeFile(join(out,'SHA256SUMS.txt'),report.files.map(f=>f.sha256+'  '+f.name).join('\n')+'\n');console.log('DESIGN_RESULT '+JSON.stringify(report));for(const [name,png]of Object.entries(images)){const b=png.toString('base64');for(let i=0;i<b.length;i+=10000)console.log('DESIGN_PNG '+name+' '+b.slice(i,i+10000));}}
