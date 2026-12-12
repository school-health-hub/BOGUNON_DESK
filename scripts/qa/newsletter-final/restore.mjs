import{chromium}from'playwright';import{writeFile,mkdir,readFile}from'node:fs/promises';
const out=process.argv[2]??'.omo/evidence/newsletter-final';await mkdir(out,{recursive:true});
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{const p=await b.newPage();const url='http://127.0.0.1:5179/scripts/qa/newsletter-final/';await p.goto(url);await p.waitForFunction(()=>window.prepareImageRestoreQa);
const input=await p.evaluate(()=>window.prepareImageRestoreQa());await writeFile(`${out}/synthetic-restore-input.json`,JSON.stringify(input));await p.close();
const reopened=await b.newPage();await reopened.goto(url);await reopened.waitForFunction(()=>window.checkImageRestoreQa);const saved=JSON.parse(await readFile(`${out}/synthetic-restore-input.json`,'utf8'));const result=await reopened.evaluate(input=>window.checkImageRestoreQa(input),saved);await writeFile(`${out}/image-restore.json`,JSON.stringify({scope:'fresh browser page; not a packaged Electron relaunch',...result},null,2));console.log(result);
if(!result.restored||!result.missing||!result.tampered||result.exportApproval!=='pending'||result.jsonContainsImageBytes)throw Error('restore invariant failed');
}finally{await b.close()}
