import {expect,it,vi} from 'vitest';
import {createRequire} from 'node:module';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AiService} from '../main/ai-service';
import {allowedAiUrl} from '../main/ai-network';
import {FinishedNewsletterStore} from '../main/finished-newsletter';
import {createFinishedHandler} from '../main/finished-newsletter-ipc';
import {FINISHED_PAGES} from '../finished-newsletter-protocol';
const {PNG}=createRequire(import.meta.url)('pngjs');
const root='resources/newsletter';
async function setup(provider:'openai'|'gemini',failAt=0,approve=true){
 const openai=provider==='openai',model=openai?'gpt-image-1.5':'gemini-2.5-flash-image';
 const calls:{url:string;body:BodyInit;headers:Headers}[]=[];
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
   const image=new PNG({width:calls.length===1?141:100,height:calls.length===1?200:100});
   image.data.fill(calls.length);
   const data=PNG.sync.write(image).toString('base64');
   return Response.json(openai?{data:[{b64_json:data}]}:{candidates:[{finishReason:'STOP',content:{parts:[{inlineData:{mimeType:'image/png',data}}]}}]});
  },
 });
 await service.connectFromClipboard({provider,remember:false});
 const frame={},wc={mainFrame:frame,getURL:()=> 'file:///finished'},event={sender:wc,senderFrame:frame};
 const store=new FinishedNewsletterStore(await mkdtemp(join(tmpdir(),'issue-')),async bytes=>PNG.sync.read(bytes));
 const empty=await store.create('2026-12');
 const handler=createFinishedHandler(wc,wc.getURL(),store,{approve:async()=>false,save:async()=>({saved:false}),
  generate:(month,selected,guard)=>service.generateFinishedIssue(root,month,selected,(_,bytes)=>bytes,guard)});
 const run=(limitedBillingConfirmed=true,selected=model)=>handler(event,{action:'generate',model:selected,id:empty.project.id,expected:empty.head,limitedBillingConfirmed});
 return {run,review,calls,load:()=>store.load(empty.project.id),empty};
}
for(const provider of ['openai','gemini'] as const){
 it(provider+' sends original Skill and role-specific masters, storing eight unapproved pages',async()=>{
  const f=await setup(provider);
  expect(await f.run()).toMatchObject({ok:true});
  expect(f.review).toHaveBeenCalledTimes(1);
  expect(f.calls).toHaveLength(8);
  const loaded=await f.load();
  const source=root+'/monthly-school-health-newsletter/';
  for(const [i,page] of FINISHED_PAGES.entries()){
   const {url,body,headers}=f.calls[i];
   expect(allowedAiUrl(url)).toBe(true);
   const master=await readFile(source+'assets/'+['a4-style-master.png','style-cover.jpg','style-inner.jpg'][Math.min(2,i)]);
   let prompt;
   if(body instanceof FormData){
    expect(provider).toBe('openai');
    expect(url).toBe('https://api.openai.com/v1/images/edits');
    expect(headers.get('Authorization')).toBe('Bearer synthetic-api-key');
    expect(body.get('size')).toBe(i?'1024x1024':'1024x1536');
    expect(Buffer.from(await (body.get('image') as Blob).arrayBuffer()).equals(master)).toBe(true);
    prompt=body.get('prompt');
   }else{
    expect(provider).toBe('gemini');
    expect(headers.get('x-goog-api-key')).toBe('synthetic-api-key');
    const payload=JSON.parse(String(body));
    expect(payload.generationConfig.imageConfig.aspectRatio).toBe(i?'1:1':'2:3');
    expect(payload.contents[0].parts[1].inlineData.data).toBe(master.toString('base64'));
    prompt=payload.contents[0].parts[0].text;
   }
   expect(prompt).toContain(await readFile(source+'SKILL.md','utf8'));
   expect(prompt).toContain('Synthetic fixture 12');
   expect(loaded.project.pages[page]).toHaveLength(1);
   expect(loaded.project.pages[page][0].approvedAt).toBeUndefined();
  }
 });
 it(provider+' stops on quota exhaustion without retries, fallback or partial overwrite',async()=>{
  const f=await setup(provider,3);
  expect(await f.run()).toMatchObject({ok:false,error:{message:expect.stringContaining('한도')}});
  expect(f.calls).toHaveLength(3);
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
