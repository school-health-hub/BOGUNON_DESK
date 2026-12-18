import {describe,it,expect,vi} from 'vitest';
import {createRequire} from 'node:module';
type PngPixels={width:number;height:number;data:Buffer};
const {PNG}=createRequire(import.meta.url)('pngjs') as {PNG:{new(options:{width:number;height:number}):PngPixels;sync:{read(bytes:Buffer):PngPixels;write(image:PngPixels):Buffer}}};
import {mkdtemp,readFile,writeFile,symlink} from 'node:fs/promises';
import {join} from 'node:path';import{tmpdir}from'node:os';import{createHash}from'node:crypto';
import {PDFDocument} from 'pdf-lib';
import {SettingsStore} from '../main/settings';
import {validateNewsletterSave} from '../main/newsletter-json';
import {FinishedNewsletterStore,FinishedConflict} from '../main/finished-newsletter';
import {createFinishedHandler,validateFinishedRequest} from '../main/finished-newsletter-ipc';
import {FINISHED_PAGES,type FinishedPage} from '../finished-newsletter-protocol';
const inspect=async(bytes:Buffer)=>{const p=PNG.sync.read(bytes);return {width:p.width,height:p.height};};
function png(page:FinishedPage,seed=1){const p=new PNG({width:page==='a4'?141:100,height:page==='a4'?200:100});for(let i=0;i<p.data.length;i+=4){p.data[i]=seed*23%255;p.data[i+1]=i%255;p.data[i+2]=120;p.data[i+3]=255;}return PNG.sync.write(p);}
async function fixture(){const root=await mkdtemp(join(tmpdir(),'finished-newsletter-')),store=new FinishedNewsletterStore(root,inspect);const empty=await store.create('2026-12');const loaded=await store.import(empty.project.id,empty.head,FINISHED_PAGES.map((page,i)=>({page,bytesBase64:png(page,i+1).toString('base64')})));return {root,store,loaded};}
describe('Finished image originals, revisions and approvals',()=>{
 it('registers eight real PNGs without transforming bytes and rejects duplicate roles atomically',async()=>{
  const {store,loaded}=await fixture();expect(Object.keys(loaded.images)).toHaveLength(8);
  for(const [i,page]of FINISHED_PAGES.entries())expect(loaded.images[page]).toBe(png(page,i+1).toString('base64'));
  await expect(store.import(loaded.project.id,loaded.head,[{page:'cover',bytesBase64:png('cover').toString('base64')},{page:'cover',bytesBase64:png('cover',3).toString('base64')}])).rejects.toThrow('중복');
  expect((await store.load(loaded.project.id)).head).toBe(loaded.head);
 });
 it('replaces one page, keeps seven originals and approvals, and restores an old image as an unapproved new revision',async()=>{
  const {store,loaded}=await fixture();let current=loaded;for(const page of FINISHED_PAGES)current=await store.approve(current.project.id,current.head,page,async()=>true);
  const before=current;current=await store.import(current.project.id,current.head,[{page:'topic-3',bytesBase64:png('topic-3',15).toString('base64')}]);
  expect(current.project.pages['topic-3']).toHaveLength(2);expect(current.project.pages['topic-3'][1].approvedAt).toBeUndefined();
  for(const page of FINISHED_PAGES.filter(p=>p!=='topic-3')){expect(current.images[page]).toBe(before.images[page]);expect(current.project.pages[page]).toEqual(before.project.pages[page]);}
  expect(await store.view(current.project.id,'topic-3',1)).toEqual({bytesBase64:before.images['topic-3']});
  current=await store.restore(current.project.id,current.head,'topic-3',1);
  expect(current.images['topic-3']).toBe(before.images['topic-3']);expect(current.project.pages['topic-3']).toHaveLength(3);expect(current.project.pages['topic-3'][2].approvedAt).toBeUndefined();expect(current.project.pages['topic-3'][0].approvedAt).toBeDefined();
 });
 it('reopens the project and original bytes in a new store instance after source memory is gone',async()=>{
  const {root,store,loaded}=await fixture();const saved=await store.approve(loaded.project.id,loaded.head,'a4',async()=>true);
  const reopened=await new FinishedNewsletterStore(root,inspect).load(saved.project.id);expect(reopened).toEqual(saved);
  expect(JSON.stringify(JSON.parse(await readFile(join(root,saved.project.id,'project.json'),'utf8')))).not.toContain(saved.images.a4);
 });
 it('blocks unapproved output before invoking output ports, exports only approved exact PNG bytes and parses uncropped ordered PDFs',async()=>{
  const {store,loaded}=await fixture();let calls=0;
  for(const selection of ['a4-png','card-pngs','a4-pdf','cards-pdf'] as const)await expect(store.export(loaded.project.id,loaded.head,selection,async()=>{calls++;})).rejects.toThrow('승인');expect(calls).toBe(0);
  let s=loaded;for(const page of FINISHED_PAGES)s=await store.approve(s.project.id,s.head,page,async()=>true);
  await store.export(s.project.id,s.head,'a4-png',async files=>{expect(files).toHaveLength(1);expect(files[0].bytes.toString('base64')).toBe(s.images.a4);});
  await store.export(s.project.id,s.head,'card-pngs',async files=>{expect(files).toHaveLength(7);for(const [i,f]of files.entries())expect(f.bytes.toString('base64')).toBe(s.images[FINISHED_PAGES[i+1]]);});
  for(const selection of ['a4-pdf','cards-pdf'] as const)await store.export(s.project.id,s.head,selection,async files=>{const pdf=await PDFDocument.load(files[0].bytes);expect(pdf.getPageCount()).toBe(selection==='a4-pdf'?1:7);const size=pdf.getPage(0).getSize();expect(size.width).toBeCloseTo(selection==='a4-pdf'?595.27559:432);});
 });
 it('cancels native approval, refuses stale head and serializes concurrent mutations',async()=>{
  const {store,loaded}=await fixture();expect((await store.approve(loaded.project.id,loaded.head,'a4',async()=>false)).head).toBe(loaded.head);
  const r=await Promise.allSettled([store.approve(loaded.project.id,loaded.head,'a4',async()=>true),store.restore(loaded.project.id,loaded.head,'cover',1)]);
  expect(r.map(x=>x.status)).toEqual(['fulfilled','rejected']);expect(r[1].status==='rejected'&&r[1].reason).toBeInstanceOf(FinishedConflict);
 });
 it.each(['signature','damaged','large-header','ratio','bad-encoding','wrong-extension-bytes'])('rejects %s without changing the saved project',async kind=>{
  const {store,loaded}=await fixture();let bytes=png('cover');if(kind==='signature')bytes=Buffer.from('not png');if(kind==='damaged')bytes=bytes.subarray(0,27);if(kind==='large-header'){bytes=Buffer.from(bytes);bytes.writeUInt32BE(9000,16);}if(kind==='ratio')bytes=png('a4');if(kind==='wrong-extension-bytes')bytes=Buffer.from([0xff,0xd8,0xff,0xd9]);
  await expect(store.import(loaded.project.id,loaded.head,[{page:'cover',bytesBase64:kind==='bad-encoding'?'!!!':bytes.toString('base64')}])).rejects.toThrow();expect((await store.load(loaded.project.id)).head).toBe(loaded.head);
 });
 it('refuses oversized batches, huge files and forged approval metadata',async()=>{
  const {store,loaded}=await fixture();await expect(store.import(loaded.project.id,loaded.head,[{page:'a4',bytesBase64:'A'.repeat(16*1024*1024+4)}])).rejects.toThrow();
  await expect(store.import(loaded.project.id,loaded.head,[{page:'cover',bytesBase64:png('cover').toString('base64'),approvedAt:new Date().toISOString()} as never])).rejects.toThrow();
  expect(()=>validateFinishedRequest({action:'approve',id:loaded.project.id,expected:loaded.head,page:'a4',approved:true})).toThrow();
 });
 it('detects changed originals and unsafe linked files instead of returning a successful empty project',async()=>{
  const {root,store,loaded}=await fixture(),v=loaded.project.pages.cover[0],path=join(root,loaded.project.id,'images',`${v.sha256}.png`);
  await writeFile(path,png('cover',19));await expect(store.load(loaded.project.id)).rejects.toThrow();
  const elsewhere=await mkdtemp(join(tmpdir(),'finished-other-'));await symlink(root,join(elsewhere,'linked'),'dir');await expect(new FinishedNewsletterStore(join(elsewhere,'linked'),inspect).load(loaded.project.id)).rejects.toThrow('경로');
 });
 it('denies wrong frame/window and never opens a picker before approval; validates every action shape',async()=>{
  const {store,loaded}=await fixture(),frame={},wc={mainFrame:frame,getURL:()=> 'file:///finished'},event={sender:wc,senderFrame:frame};let saves=0;
  const handler=createFinishedHandler(wc,'file:///finished',store,{approve:async()=>true,save:async()=>{saves++;return {saved:true};}});
  expect(await handler({sender:{},senderFrame:frame},{action:'list'})).toMatchObject({ok:false,error:{code:'FORBIDDEN'}});
  expect(await handler({...event,senderFrame:{}},{action:'list'})).toMatchObject({ok:false,error:{code:'FORBIDDEN'}});
  expect(await handler(event,{action:'export',id:loaded.project.id,expected:loaded.head,selection:'cards-pdf'})).toMatchObject({ok:false});expect(saves).toBe(0);
  expect(await handler(event,{action:'load',id:'../newsletter-projects'})).toMatchObject({ok:false,error:{code:'INVALID_INPUT'}});
  expect(await handler(event,{action:'create',month:'2026-99'})).toMatchObject({ok:false,error:{code:'INVALID_INPUT'}});
  expect(await handler(event,{action:'list'})).toMatchObject({ok:true});
 });
 it('keeps content hashes bound to the exact original bytes',async()=>{const {loaded}=await fixture();for(const p of FINISHED_PAGES)expect(createHash('sha256').update(Buffer.from(loaded.images[p]!,'base64')).digest('hex')).toBe(loaded.project.pages[p][0].sha256);});
});

it('retains the saved head and eight originals when a metadata commit fails',async()=>{
 const {store,loaded}=await fixture();const fail=vi.spyOn(SettingsStore.prototype,'write').mockRejectedValueOnce(Error('synthetic disk fault'));
 try{await expect(store.import(loaded.project.id,loaded.head,[{page:'cover',bytesBase64:png('cover',22).toString('base64')}])).rejects.toThrow('synthetic disk fault');}finally{fail.mockRestore();}
 expect(await store.load(loaded.project.id)).toEqual(loaded);
});
it('does not admit a finished-image document through the legacy Scene JSON contract',async()=>{
 const {loaded}=await fixture();expect(()=>validateNewsletterSave({json:JSON.stringify(loaded.project)})).toThrow('envelope');
});
it('detects PNG CRC tampering even if the dimensions and signature are intact',async()=>{
 const {store,loaded}=await fixture();const bytes=png('cover');bytes[bytes.length-1]^=1;
 await expect(store.import(loaded.project.id,loaded.head,[{page:'cover',bytesBase64:bytes.toString('base64')}])).rejects.toThrow('무결성');expect((await store.load(loaded.project.id)).head).toBe(loaded.head);
});


describe('beta18 integration shutdown barrier',()=>{
 it('holds the pending flag and flush until registered PNG work finishes',async()=>{
  let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});
  const root=await mkdtemp(join(tmpdir(),'beta18-finished-queue-'));
  const store=new FinishedNewsletterStore(root,async bytes=>{await gate;return inspect(bytes);});
  const initial=await store.create('2026-12');
  const operation=store.import(initial.project.id,initial.head,[{page:'cover',bytesBase64:png('cover').toString('base64')}]);
  expect(store.pending).toBe(true);let flushed=false;const flush=store.flush().then(()=>{flushed=true;});
  await new Promise(resolve=>setTimeout(resolve,20));expect(flushed).toBe(false);
  release();await operation;await flush;expect(store.pending).toBe(false);
  await expect(new FinishedNewsletterStore(root,inspect).load(initial.project.id)).resolves.toMatchObject({images:{cover:png('cover').toString('base64')}});
 });
 it('resets pending after a rejected queued job without losing stored originals',async()=>{
  const {store,loaded}=await fixture();const operation=store.import(loaded.project.id,'0'.repeat(64),[{page:'cover',bytesBase64:png('cover').toString('base64')}]);
  expect(store.pending).toBe(true);await expect(operation).rejects.toThrow();await store.flush();expect(store.pending).toBe(false);expect(await store.load(loaded.project.id)).toEqual(loaded);
 });
 it('blocks new IPC work during approved shutdown/update without bypassing sender ownership',async()=>{
  const {store}=await fixture(),frame={},wc={mainFrame:frame,getURL:()=> 'file:///finished'},event={sender:wc,senderFrame:frame};
  const handler=createFinishedHandler(wc,'file:///finished',store,{available:()=>false,approve:async()=>true,save:async()=>({saved:true})});
  expect(await handler(event,{action:'create',month:'2026-12'})).toMatchObject({ok:false,error:{code:'CONFLICT'}});
  expect(await handler({sender:{},senderFrame:frame},{action:'list'})).toMatchObject({ok:false,error:{code:'FORBIDDEN'}});
 });
});

import {prepareProduction,collectProduction} from '../main/newsletter-production';
it('uses the complete monthly Skill and unchanged masters, collecting only a full A4 and seven-card set',async()=>{
 const root='resources/newsletter',source=join(root,'monthly-school-health-newsletter');
 const folder=await prepareProduction(root,await mkdtemp(join(tmpdir(),'newsletter-job-')),'2026-12');
 const prompt=await readFile(join(folder,'REQUEST.md'),'utf8');
 expect(prompt).toContain(await readFile(join(source,'SKILL.md'),'utf8'));
 expect(prompt).toContain('한글 제목과 본문');
 expect(prompt).toContain('Synthetic fixture 12');
 for(const file of ['a4-style-master.png','style-cover.jpg','style-inner.jpg']){
  expect((await readFile(join(folder,'assets',file))).equals(await readFile(join(source,'assets',file)))).toBe(true);
 }
 for(const [i,page] of FINISHED_PAGES.entries()){
  expect(await collectProduction(folder)).toBeNull();
  await writeFile(join(folder,'output',page+'.png'),png(page,i+1));
 }
 const result=await collectProduction(folder);
 expect(result?.map(f=>f.page)).toEqual(['a4','cover','topic-1','topic-2','topic-3','topic-4','topic-5','topic-6']);
});

it('reopens legacy issues and preserves six edited topics and output format through another store instance',async()=>{
 const {root,store,loaded}=await fixture();
 expect(loaded.project.settings).toBeUndefined();
 const settings={format:'cards' as const,topics:['물놀이','손 씻기','화상','운동','감염병','눈 건강']};
 const saved=await store.saveSettings(loaded.project.id,loaded.head,settings);
 const reopened=await new FinishedNewsletterStore(root,inspect).load(loaded.project.id);
 expect(reopened.project).toMatchObject({month:'2026-12',settings});
 expect(reopened.images).toEqual(loaded.images);
 expect(reopened.head).toBe(saved.head);
 expect(()=>validateFinishedRequest({action:'save',id:loaded.project.id,expected:saved.head,settings:{...settings,topics:[]}})).toThrow();
});
