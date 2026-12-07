/** BROWSER + MOCK auth boundary only; never a Hosted login or Windows Electron PASS. */
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from '@playwright/test';
const root=resolve('build/workspace-web'),output=resolve(process.argv[2]??'/tmp/desk15-browser');await mkdir(output,{recursive:true});
const server=createServer(async(req,res)=>{try{
 if(req.url==='/api/workspace'){let raw='';for await(const c of req)raw+=c;const b=JSON.parse(raw);res.setHeader('Content-Type','application/json');res.end(JSON.stringify({value:b.group==='status'?{mode:'production',connected:true,generation:0,message:'우리 보건실 · 학교 공유'}:{workspace:{phase:'signed_out'},directory:[],self:{memberships:[],space_requests:[]},transfers:[],adminMfa:{status:'unsupported'}}}));return;}
 const path=resolve(root,req.url==='/'?'index.html':'.'+req.url);if(!path.startsWith(root+'/'))throw Error();res.setHeader('Content-Type',({'.js':'application/javascript','.css':'text/css','.html':'text/html'}[extname(path)])??'application/octet-stream');res.end(await readFile(path));
 }catch{res.statusCode=404;res.end();}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});const rows=[];
try{for(const[width,height]of [[390,844],[900,680],[980,700]]){
 const page=await browser.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${server.address().port}`);await page.getByRole('heading',{name:'학교 공유',exact:true}).waitFor();
 const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));if(size.scroll>size.width||errors.length)throw Error(JSON.stringify({size,errors}));
 await page.screenshot({path:resolve(output,`${width}x${height}.png`),fullPage:true});rows.push({viewport:`${width}x${height}`,status:'PASS',scope:'BROWSER MOCK signed-out production shell; not Hosted/Windows'});await page.close();
}console.log(JSON.stringify(rows,null,2));}finally{await browser.close();await new Promise(ok=>server.close(ok));}
