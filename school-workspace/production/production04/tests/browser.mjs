/** BROWSER + MOCK data only; never Windows/Hosted PASS. Existing component, no alternate product. */
import{createServer}from'vite';import{chromium}from'@playwright/test';import{mkdir,writeFile}from'node:fs/promises';import{resolve}from'node:path';
const output=resolve('school-workspace/production/production04/evidence/browser');await mkdir(output,{recursive:true});
const server=await createServer({root:resolve('school-workspace/production/production04/tests'),configFile:false,server:{host:'127.0.0.1',port:3971,strictPort:true,fs:{allow:[resolve('.')]}}});await server.listen();
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});const results=[];
try{for(const[width,height]of[[390,844],[900,680],[980,700]])for(const assistant of[false,true]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:3971/'+(assistant?'?assistant':''));await page.getByRole('button',{name:'최신 자료 조회'}).waitFor();
 if(assistant){await page.getByText('월간 총 근무시간: 1시간').waitFor();if(await page.getByRole('navigation',{name:'강사 관리 메뉴'}).count())throw Error('assistant_admin_ui');}
 else{await page.getByRole('button',{name:'설정',exact:true}).click();await page.getByRole('heading',{name:'강사 계정 연결'}).waitFor();}
 const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));if(size.scroll>size.width||errors.length)throw Error(JSON.stringify({size,errors}));
 if(width===390){const heights=await page.locator('.instructor-workspace button:visible').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));if(heights.some(h=>h<48))throw Error('touch_target:'+JSON.stringify(await page.locator('.instructor-workspace button:visible').evaluateAll(nodes=>nodes.filter(n=>n.getBoundingClientRect().height<48).map(n=>({text:n.textContent,height:n.getBoundingClientRect().height,min:getComputedStyle(n).minHeight})))));}
 await page.screenshot({path:resolve(output,`${width}-${assistant?'assistant':'teacher'}.png`),fullPage:true});results.push({viewport:`${width}x${height}`,role:assistant?'assistant':'teacher',status:'PASS',type:'BROWSER MOCK'});await page.close();
}await writeFile(resolve(output,'results.json'),JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results,null,2));}finally{await browser.close();await server.close();}
