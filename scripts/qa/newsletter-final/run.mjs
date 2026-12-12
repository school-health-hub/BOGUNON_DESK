import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
const out=process.argv[2]??'.omo/evidence/newsletter-final/before';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{const page=await browser.newPage();page.on('pageerror',e=>console.error(e));await page.goto('http://127.0.0.1:5179/scripts/qa/newsletter-final/');await page.waitForFunction(()=>typeof window.runNewsletterQa==='function');
for(const [month,malformed] of (process.env.QA_MONTHS==='12'?[[12,false],[12,true]]:[[11,false],[12,false],[12,true]])){
 const result=await page.evaluate(async({month,malformed})=>window.runNewsletterQa(month,malformed),{month,malformed});
 const folder=`${out}/${month}-${malformed?'prose':'rules'}`;await mkdir(folder,{recursive:true});
 const {outputs,...data}=result;
 const receipt={...data,rendererSourceSha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),productBase:'21fb635f935bc839cfe7ee2cd85c068bed624f2c',browser:browser.version(),purpose:'review-only; not publication',outputBytes:(outputs??[]).map(a=>({fileName:a.fileName,bytes:Buffer.from(a.base64,'base64').length,sha256:createHash('sha256').update(Buffer.from(a.base64,'base64')).digest('hex')}))};
 for(const a of outputs??[])await writeFile(`${folder}/${a.fileName}`,Buffer.from(a.base64,'base64'));
 await writeFile(`${folder}/receipt.json`,JSON.stringify(receipt,null,2));
 console.log(folder,JSON.stringify({issues:result.issues,error:result.error,outputs:outputs?.length,publicationError:result.publicationError}));
}
}finally{await browser.close()}
