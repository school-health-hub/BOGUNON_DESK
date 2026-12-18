import {expect,it,vi} from 'vitest';
import {createRequire} from 'node:module';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AiService} from '../main/ai-service';
import {allowedAiUrl} from '../main/ai-network';
import {FinishedNewsletterStore} from '../main/finished-newsletter';
import {createFinishedHandler} from '../main/finished-newsletter-ipc';
import {monthlyTopics} from '../newsletter-archive';
import {FINISHED_PAGES,type IssueProgress} from '../finished-newsletter-protocol';
const {PNG}=createRequire(import.meta.url)('pngjs');
const root='resources/newsletter';
async function setup(provider:'openai'|'gemini',failAt=0,approve=true){
 const openai=provider==='openai',model=openai?'gpt-image-2.6-flare':'gemini-2.5-flash-image';
 const calls:{url:string;body:BodyInit;headers:Headers}[]=[];
 const progress:IssueProgress[]=[];
 const review=vi.fn(async()=>approve?'approved' as const:'declined' as const);
 const service=new AiService({
  vault:{available:false,exists:async()=>false,read:async()=>null,write:async()=>{},clear:async()=>{}},
  readClipboard:async()=>'synthetic-api-key',clearClipboard:async()=>{},reviewKey:async()=>true,
  reviewSend:async()=>false,reviewNewsletter:review,
  fetch:async(url,init)=>{
   if(init.method==='GET')return Response.json(openai?{data:[{id:'gpt-5'},{id:model}]}:
    {models:['gemini-2.5-flash',model].map(id=>({name:'models/'+id,supportedGenerationMethods:['generateContent']}))});
   calls.push({url,body:init.body!,headers:new Headers(init.headers)});
   if(calls.length===failAt)return new Response(null,{status:429});
   const portrait=init.body instanceof FormData?init.body.get('size')==='1056x1488':JSON.parse(String(init.body)).generationConfig.imageConfig.aspectRatio==='2:3';
   const image=new PNG({width:portrait?141:100,height:portrait?200:100});
   image.data.fill(calls.length);
   const data=PNG.sync.write(image).toString('base64');
   return Response.json(openai?{data:[{b64_json:data}]}:{candidates:[{finishReason:'STOP',content:{parts:[{inlineData:{mimeType:'image/png',data}}]}}]});
  },
 });
 await service.connectFromClipboard({provider,remember:false});
 const frame={},wc={mainFrame:frame,getURL:()=> 'file:///finished'},event={sender:wc,senderFrame:frame};
 const store=new FinishedNewsletterStore(await mkdtemp(join(tmpdir(),'issue-')),async bytes=>PNG.sync.read(bytes));
 const empty=await store.create('2026-12',{topics:monthlyTopics(12),format:'all'});
 const handler=createFinishedHandler(wc,wc.getURL(),store,{approve:async()=>false,save:async()=>({saved:false}),
  generate:(month,selected,guard,options)=>service.generateFinishedIssue(root,month,selected,(_,bytes)=>bytes,guard,options,event=>progress.push(event))});
 const run=(limitedBillingConfirmed=true,selected=model,options={})=>handler(event,{...options,action:'generate',model:selected,id:empty.project.id,expected:empty.head,limitedBillingConfirmed});
 return {run,review,calls,progress,
  approve:(head:string)=>store.approve(empty.project.id,head,'a4',async()=>true),
  repeat:(head:string)=>handler(event,{action:'generate',model,id:empty.project.id,expected:head,limitedBillingConfirmed:true,singlePage:true,target:'topic-2'}),
  load:()=>store.load(empty.project.id),empty};
}
for(const provider of ['openai','gemini'] as const){
 it(provider+' sends original Skill and role-specific masters, storing eight unapproved pages',async()=>{
  const f=await setup(provider);
  expect(await f.run()).toMatchObject({ok:true});
  expect(f.review).toHaveBeenCalledTimes(1);
  expect(f.calls).toHaveLength(8);
  expect(f.progress).toEqual(FINISHED_PAGES.flatMap(page=>['generating','generated'].map(phase=>({page,phase}))));
  const loaded=await f.load();
  const source=root+'/monthly-school-health-newsletter/';
  for(const [i,page] of FINISHED_PAGES.entries()){
   const {url,body,headers}=f.calls[i];
   expect(allowedAiUrl(url)).toBe(true);
   const teacher=await readFile(root+'/desk-finished-issue/assets/otter-teacher.jpg');
   const master=await readFile(source+'assets/'+['a4-style-master.png','style-cover.jpg','style-inner.jpg'][Math.min(2,i)]);
   let prompt;
   if(body instanceof FormData){
    expect(provider).toBe('openai');
    expect(url).toBe('https://api.openai.com/v1/images/edits');
    expect(headers.get('Authorization')).toBe('Bearer synthetic-api-key');
    expect(body.get('size')).toBe(i?'1024x1024':'1056x1488');
    expect([body.get('quality'),body.get('n'),body.get('output_format')]).toEqual(['high','1','png']);
    const images=body.getAll('image[]') as Blob[];
    expect(images).toHaveLength(2);
    expect(Buffer.from(await images[0].arrayBuffer()).equals(master)).toBe(true);
    expect(Buffer.from(await images[1].arrayBuffer()).equals(teacher)).toBe(true);
    prompt=body.get('prompt');
   }else{
    expect(provider).toBe('gemini');
    expect(headers.get('x-goog-api-key')).toBe('synthetic-api-key');
    const payload=JSON.parse(String(body));
    expect(payload.generationConfig.imageConfig.aspectRatio).toBe(i?'1:1':'2:3');
    expect(payload.contents[0].parts[1].inlineData.data).toBe(master.toString('base64'));
    expect(payload.contents[0].parts[2].inlineData).toEqual({mimeType:'image/jpeg',data:teacher.toString('base64')});
    prompt=payload.contents[0].parts[0].text;
   }
   expect(prompt).toContain(await readFile(source+'SKILL.md','utf8'));
   expect(prompt).toContain('Synthetic fixture 12');

   expect(prompt).toContain('Synthetic guide');
   expect(prompt).toContain(JSON.stringify(loaded.project.editorial!.items));
   expect(prompt).toContain('Synthetic page');
   expect(prompt).toContain('Sample 12 topic 2');
   expect(loaded.project.pages[page]).toHaveLength(1);
   expect(loaded.project.pages[page][0].approvedAt).toBeUndefined();
  }
 });
 it(provider+' stops on quota exhaustion without retries, fallback or partial overwrite',async()=>{
  const f=await setup(provider,3);
  expect(await f.run()).toMatchObject({ok:false,error:{message:expect.stringContaining('한도')}});
  expect(f.calls).toHaveLength(3);
  expect(f.progress.at(-1)).toEqual({page:'topic-1',phase:'stopped'});
  expect((await f.load()).head).toBe(f.empty.head);
 });
}
it('requires billing confirmation and separate native approval',async()=>{
 const f=await setup('openai',0,false);
 expect(await f.run(false)).toMatchObject({ok:false,error:{code:'INVALID_INPUT'}});
 expect(await f.run(true,'unknown-image')).toMatchObject({ok:false});
 expect(f.review).not.toHaveBeenCalled();
 expect(await f.run()).toMatchObject({ok:false});
 expect(f.review).toHaveBeenCalledOnce();
 expect(f.calls).toHaveLength(0);
});

import {decodePage} from '../main/newsletter-batch';
it('pads the API portrait to A4 without cropping or resampling',()=>{
 const width=640,height=960,src=Buffer.alloc(width*height*4,17);
 const images={
  createFromBuffer:()=>({getSize:()=>({width,height}),isEmpty:()=>false,toBitmap:()=>src}),
  createFromBitmap:(bytes:Buffer,size:{width:number;height:number})=>{
   expect(size).toEqual({width:679,height});
   for(const y of [0,500,959]){
    const row=bytes.subarray(y*679*4,(y+1)*679*4);
    expect(row[0]).toBe(255);
    expect(row.subarray(19*4,659*4).equals(src.subarray(0,640*4))).toBe(true);
    expect(row.at(-1)).toBe(255);
   }
   return {toPNG:()=>Buffer.from('padded')};
  }
 } as unknown as Parameters<typeof decodePage>[0];
 expect(decodePage(images,'a4',Buffer.alloc(0)).toString()).toBe('padded');
 expect(()=>decodePage(images,'cover',Buffer.alloc(0))).toThrow();
});

it.each([['a4',1],['cards',7],['topic-2',1]] as const)('limits production to %s',async(target,n)=>{
 const f=await setup('openai');
 const topics=['가','운동장 안전','다','라','마','바'];
 expect(await f.run(true,undefined,{target,topics})).toMatchObject({ok:true});
 expect(f.calls).toHaveLength(n);
 expect((f.calls[0].body as FormData).get('prompt')).toContain('운동장 안전');
 const {images}=await f.load();
 expect(Object.keys(images).sort()).toEqual(target==='cards'?FINISHED_PAGES.slice(1):[target]);
});

it('refuses a retired OpenAI model before transmission',async()=>{
 const f=await setup('openai');
 expect(await f.run(true,'gpt-image-1')).toMatchObject({ok:false});
 expect(f.calls).toHaveLength(0);
});
it('keeps both formats when regenerating the A4 page alone',async()=>{
 const f=await setup('openai');
 const topics=['가','나','다','라','마','바'];
 expect(await f.run(true,undefined,{target:'a4',singlePage:true,topics})).toMatchObject({ok:true});
 expect(f.calls).toHaveLength(1);
 expect((await f.load()).project.settings).toEqual({format:'all',topics});
});

import {finalizeCopy} from '../main/newsletter-editorial';
it('has an edited four-action manuscript for every monthly recommendation and rejects duplicates',()=>{
 for(let m=1;m<=12;m++){
  const plan=finalizeCopy('2027-'+String(m).padStart(2,'0'));
  expect(plan.items.map(t=>t.title)).toEqual(monthlyTopics(m));
  expect(new Set(plan.items.map(t=>t.lead)).size).toBe(6);
  expect(new Set(plan.items.flatMap(t=>t.actions)).size).toBe(24);
  for(const item of plan.items){
   expect(new Set(item.actions).size).toBe(4);
   expect(item.actions).not.toContain('관련된 상황 떠올리기');
  }
 }
 expect(()=>finalizeCopy('2027-03',['손 씻기','손씻기','다','라','마','바'])).toThrow();
});

it('reuses the saved copy for an individual inner page and preserves the approved A4 and previous image',async()=>{
 const f=await setup('openai');
 const topics=monthlyTopics(12);topics[1]='운동장 안전 수칙';
 expect(await f.run(true,undefined,{topics})).toMatchObject({ok:true});
 const first=await f.load();
 const approved=await f.approve(first.head);
 expect(await f.repeat(approved.head)).toMatchObject({ok:true});
 const after=await f.load();
 expect(after.project.editorial).toEqual(first.project.editorial);
 expect(after.project.editorial?.items[1].title).toBe(topics[1]);
 expect(after.project.pages.a4).toEqual(approved.project.pages.a4);
 expect(after.images.a4).toEqual(first.images.a4);
 expect(after.project.pages['topic-2']).toHaveLength(2);
 expect(after.project.pages['topic-2'][0]).toEqual(first.project.pages['topic-2'][0]);
 expect(f.calls).toHaveLength(9);
 expect(f.progress.slice(16)).toEqual([{page:'topic-2',phase:'generating'},{page:'topic-2',phase:'generated'}]);
 expect((f.calls[8].body as FormData).get('prompt')).toEqual((f.calls[3].body as FormData).get('prompt'));
});

import {buildIssue} from '../main/newsletter-batch';
import {inspectEnvelopeBody} from '../main/ai-safety/operations';
it('accepts the complete inspection envelope for all twelve monthly briefs without any provider call',async()=>{
 for(let m=1;m<=12;m++){
  const batch=await buildIssue(root,'2027-'+String(m).padStart(2,'0'),'openai','gpt-image-2.6-flare');
  inspectEnvelopeBody(batch.envelope.body);
  expect(batch.count).toEqual(8);
 }
});
