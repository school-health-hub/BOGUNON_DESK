// Evidence compositor only: never invokes or modifies the product renderer.
import {chromium} from 'playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const root=process.env.NEWSLETTER_REFERENCE_ROOT;
if(!root)throw Error('NEWSLETTER_REFERENCE_ROOT must point to the supplied, verified original Skill');
const outputs=resolve('docs/qa/newsletter-final-integration/12-rules');
const destination=resolve('docs/qa/newsletter-final-integration/master-comparison');
const receipt=JSON.parse(await readFile(join(outputs,'receipt.json'),'utf8'));
const pairs=[['a4-style-master.png','newsletter-a4.png','01-a4.png'],['style-cover.jpg','01-card-cover.png','02-cover.png'],...Array.from({length:6},(_,i)=>['style-inner.jpg',`${String(i+2).padStart(2,'0')}-card-topic-${i+1}.png`,`${String(i+3).padStart(2,'0')}-body-${i+1}.png`])];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
await mkdir(destination,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.NEWSLETTER_CHROMIUM??'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const results=[];
try{const page=await browser.newPage({viewport:{width:2040,height:1200},deviceScaleFactor:1});
for(const [masterName,outputName,comparisonName]of pairs){
 const master=await readFile(join(root,'assets',masterName)),output=await readFile(join(outputs,outputName));
 const expected=receipt.outputBytes.find(a=>a.fileName===outputName);if(!expected||sha(output)!==expected.sha256)throw Error('Existing output checksum mismatch');
 const left='data:image/'+(masterName.endsWith('.jpg')?'jpeg':'png')+';base64,'+master.toString('base64');
 const right='data:image/png;base64,'+output.toString('base64');
 await page.setContent(`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:20px;font-family:Arial,sans-serif;background:#e9eeeb;color:#142c27}header{padding:0 0 16px}h1{font-size:24px;margin:0 0 8px}p{font-size:15px;margin:4px 0}main{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}section{background:#fff;padding:12px}h2{font-size:20px;margin:0 0 6px}code{font-size:13px;word-break:break-all}img{display:block;width:100%;height:auto;margin-top:12px}</style><header><h1>September approved master vs December product PNG</h1><p>Visual comparison evidence only. Existing files; no regeneration, cropping, recoloring, or design substitution.</p><p>Product renderer: ${receipt.rendererSourceSha}. Review-only output; not approved for publication.</p></header><main><section><h2>September · ${masterName}</h2><code>SHA-256 ${sha(master)}</code><img src="${left}"></section><section><h2>December · ${outputName}</h2><code>SHA-256 ${sha(output)}</code><img src="${right}"></section></main>`);
 await page.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
 const dimensions=await page.locator('img').evaluateAll(images=>images.map(i=>({width:i.naturalWidth,height:i.naturalHeight})));
 await page.screenshot({path:join(destination,comparisonName),fullPage:true});
 const bytes=await readFile(join(destination,comparisonName));results.push({comparison:comparisonName,master:{path:`assets/${masterName}`,bytes:master.length,sha256:sha(master),...dimensions[0]},output:{path:`12-rules/${outputName}`,bytes:output.length,sha256:sha(output),...dimensions[1]},comparisonBytes:bytes.length,comparisonSha256:sha(bytes)});
 console.log(comparisonName);
}
await writeFile(join(destination,'comparisons.json'),JSON.stringify({baseline:'3310207cc0e0da4fa042662820dea561e05e8c7a',rendererSourceSha:receipt.rendererSourceSha,chromium:browser.version(),purpose:'reference side-by-side evidence, not newsletter deliverables',existingOutputReused:true,productRerendered:false,normalizedDisplay:'equal column width, original aspect ratio, complete image, no cropping',pairs:results},null,2)+'\n');
}finally{await browser.close()}
