import{chromium}from'playwright';import{readFile,writeFile,mkdir}from'node:fs/promises';
const root=process.argv[2]??'.omo/evidence/newsletter-final';const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{const p=await b.newPage();await p.goto('http://127.0.0.1:5179/scripts/qa/newsletter-final/');await p.waitForFunction(()=>window.renderRecordedPreview);
for(const stage of ['before','after']){const r=JSON.parse(await readFile(`${root}/${stage}/12-prose/receipt.json`,'utf8'));const image=await p.evaluate(({scene,design})=>window.renderRecordedPreview(scene,design),{scene:r.scene.pages[0],design:r.design});await mkdir(`${root}/${stage}/12-prose`,{recursive:true});await writeFile(`${root}/${stage}/12-prose/blocked-preview-only.png`,Buffer.from(image,'base64'));console.log(stage,'review preview saved; outputEngine remains blocked')}
}finally{await b.close()}
