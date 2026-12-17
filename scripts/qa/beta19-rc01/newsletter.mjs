import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {PDFDocument} from 'pdf-lib';
const require=createRequire(import.meta.url), root=process.env.RC_PRIVATE, out=process.env.RC_EVIDENCE;
const extracted=join(root,'installed-asar');
await mkdir(extracted);
require('@electron/asar').extractAll(join(process.env.FINAL02_INSTALL_EXE,'..','resources','app.asar'),extracted);
const {FinishedNewsletterStore}=await import(pathToFileURL(join(extracted,'main','finished-newsletter.js')).href);
const {PNG}=require('pngjs');
const store=new FinishedNewsletterStore(join(root,'newsletter'),async bytes=>{const image=PNG.sync.read(bytes);return {width:image.width,height:image.height}});
let s=await store.create('2026-12');const id=s.project.id;
const png=color=>{const im=new PNG({width:141,height:200});im.data.fill(color);return PNG.sync.write(im)};
const first=png(255);
for(const bytes of [first,png(192)])s=await store.import(id,s.head,[{page:'a4',bytesBase64:bytes.toString('base64')}]);
s=await store.restore(id,s.head,'a4',1);
assert.equal(s.project.pages.a4.length,3);
s=await store.approve(id,s.head,'a4',async()=>true);
const outputs=[];
for(const format of ['a4-png','a4-pdf']){
 await store.export(id,s.head,format,async files=>{for(const f of files){const dest=join(out,f.fileName);await writeFile(dest,f.bytes);const b=await readFile(dest);if(format==='a4-png')assert.deepEqual(b,first);else assert.equal((await PDFDocument.load(b)).getPageCount(),1);outputs.push({file:f.fileName,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')});}});
}
await store.flush();
await writeFile(join(out,'NEWSLETTER.json'),JSON.stringify({source:'installed ASAR store; synthetic PNG; native dialog and Scene GUI untested',outputs}));
