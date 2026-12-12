import {readFile,readdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {chromium} from '@playwright/test';
const root=resolve(process.env.REVIEW_ROOT),source=process.env.GITHUB_SHA,branch='codex/final-product-experience-fixes',repo='school-health-hub/BOGUNON_DESK',folder='docs/qa/final-product-experience/'+source;
// Canonicalize only synthetic text evidence; leave PNGs and past commits unchanged.
for(const phase of ['before','after'])for(const n of await readdir(join(root,phase))){if(/\.(json|txt|md)$/.test(n)){const p=join(root,phase,n);await writeFile(p,(await readFile(p,'utf8')).replace(/\r\n/g,'\n'));}}
const browser=await chromium.launch({channel:'chrome',headless:true});
for(const phase of ['before','after']){
 const dir=join(root,phase),r=JSON.parse(await readFile(join(dir,'RESULT.json'),'utf8')),page=await browser.newPage({viewport:{width:1200,height:800}});
 const chosen=r.files.filter(n=>/^(purchase-filled|tool-(official-document|finance|education-video|inventory-local)-900|finance-assets-900|inventory-native-discard)/.test(n));
 let html='<html lang="ko"><meta charset="utf-8"><body style="background:#eee8eb;font:15px sans-serif;margin:20px"><h1>'+phase+' · actual React Renderer / synthetic data</h1><p>Not Windows Electron. No account/OS/server PASS.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">';
 for(const n of chosen)html+='<article style="background:white;padding:10px"><p>'+n+'</p><img style="width:100%" src="data:image/png;base64,'+(await readFile(join(dir,n))).toString('base64')+'"></article>';
 await page.setContent(html+'</div></body></html>');await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.screenshot({path:join(dir,'CONTACT-SHEET.png'),fullPage:true});await page.close();
}
await browser.close();
const before=JSON.parse(await readFile(join(root,'before','RESULT.json'),'utf8')),after=JSON.parse(await readFile(join(root,'after','RESULT.json'),'utf8'));
let md='# FINAL VISUAL POLISH — Product Renderer review\n\nSource: `'+source+'` · baseline `22bbf1b3a1a80cd7f7029800d5aacf9fb206e008`\n\nActual built React Renderer, Cloud Chrome, synthetic preload and school/task/event data. **NOT actual Windows Electron, DPAPI, native dialogs, live OAuth or server QA.** Captured does not mean visual PASS. Failed/unavailable scenarios are recorded in RESULT.json. No installation or packaging performed.\n\n[Before overview](before/CONTACT-SHEET.png) · [After overview](after/CONTACT-SHEET.png)\n\n|Screen|Before|After|\n|---|---|---|\n';
for(const n of new Set([...before.files,...after.files]))md+='|'+n+'|'+(before.files.includes(n)?'[PNG](before/'+n+')':'NOT RUN')+'|'+(after.files.includes(n)?'[PNG](after/'+n+')':'NOT RUN')+'|\n';
md+='\n## Scenario records\n\n[Before](before/RESULT.json) · [After](after/RESULT.json)\n\nAll PNGs are full-resolution and can be enlarged on mobile. Contact sheets use only these real Renderer screenshots. No fabricated screen/UI composition. Runtime errors and unsupported fixture paths remain separate from visual review.\n';
await writeFile(join(root,'README.md'),md);
async function api(path,body){const r=await fetch('https://api.github.com/repos/'+repo+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});if(!r.ok)throw Error('Evidence API '+r.status);return r.json();}
const ref=await api('/git/ref/heads/'+branch);if(ref.object.sha!==source)throw Error('Branch advanced: evidence retained as artifact, no branch overwrite');
const commit=await api('/git/commits/'+source),tree=[];
for(const phase of ['before','after'])for(const n of await readdir(join(root,phase))){if(!/\.(png|json|txt)$/.test(n))continue;const b=await readFile(join(root,phase,n));const blob=await api('/git/blobs',{encoding:'base64',content:b.toString('base64')});tree.push({path:folder+'/'+phase+'/'+n,mode:'100644',type:'blob',sha:blob.sha});}
tree.push({path:folder+'/README.md',mode:'100644',type:'blob',content:md});
const t=await api('/git/trees',{base_tree:commit.tree.sha,tree}),c=await api('/git/commits',{message:'docs(qa): preserve before/after product Renderer visual evidence',tree:t.sha,parents:[source]});
const response=await fetch('https://api.github.com/repos/'+repo+'/git/refs/heads/'+branch,{method:'PATCH',headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({sha:c.sha,force:false})});if(!response.ok)throw Error('Non-force evidence publish '+response.status);
console.log(JSON.stringify({evidenceHead:c.sha,folder,before:before.files.length,after:after.files.length}));
