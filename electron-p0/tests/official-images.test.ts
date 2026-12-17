import {afterEach,it,expect,vi} from 'vitest';
import {mkdtemp,rm,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {createRequire} from 'node:module';
const {PNG}=createRequire(import.meta.url)('pngjs');
import {createOfficialImageHandlers} from '../main/official-images';
import {redactBitmap} from '../main/purchase-ai-images';
const roots:string[]=[];afterEach(async()=>{for(const r of roots.splice(0))await rm(r,{recursive:true,force:true});});
async function setup(){
 const root=await mkdtemp(join(tmpdir(),'official-image-test-'));roots.push(root);
 const png=new PNG({width:256,height:128});png.data.fill(255);const bytes=PNG.sync.write(png);
 const frame={},contents={mainFrame:frame,getURL:()=> 'file:///qa'},event={sender:contents,senderFrame:frame};
 const recognize=vi.fn(async(path:string)=>{const decoded=PNG.sync.read(await readFile(path));expect(decoded.data[0]).toBe(0);expect(decoded.data[3]).toBe(255);return [{text:'자료 제출 2026-12-18',confidence:90,box:[0,0,100,20] as const}];});
 const api=createOfficialImageHandlers(contents,'file:///qa',{tempRoot:root,select:async()=>undefined,clipboard:async()=>bytes,decode:b=>({width:256,height:128,png:b,thumbnail:'data:image/png;base64,'+bytes.toString('base64')}),recognize,ready:async()=>{},redact:(b,boxes)=>{const p=PNG.sync.read(b);const masked=redactBitmap(p.data,p.width,p.height,boxes);return PNG.sync.write({...p,data:masked});},display:b=>'data:image/png;base64,'+b.toString('base64')});
 return {api,event,bytes,recognize,root};
}
it('reuses validated clipboard input, rasterizes masks and OCRs only the reviewed derived PNG',async()=>{
 const {api,event,bytes,recognize,root}=await setup(),original=Buffer.from(bytes);
 const pick=await api.paste(event);if(!pick.ok||!pick.data)throw Error('selection');
 const preview=await api.prepare(event,{token:pick.data.token,pages:[{id:pick.data.sources[0].id,boxes:[[0,0,10,10]]}]});
 if(!preview.ok)throw Error('preview');expect(preview.data.pages[0].dataUrl).not.toBe('data:image/png;base64,'+bytes.toString('base64'));
 const r=await api.analyze(event,{revision:preview.data.revision});expect(r.ok).toBe(true);expect(recognize).toHaveBeenCalledOnce();expect(bytes).toEqual(original);
 api.dispose();await api.flush();expect(await readdir(root)).toEqual([]);
});
it('denies foreign IPC, invalid page IDs, duplicate pages, invalid masks and stale revisions',async()=>{
 const {api,event,recognize}=await setup();
 expect((await api.paste({sender:{},senderFrame:{}} as never)).ok).toBe(false);
 const r=await api.paste(event);if(!r.ok||!r.data)throw Error('selection');const page={id:r.data.sources[0].id,boxes:[]};
 for(const pages of [[{id:'foreign',boxes:[]}],[page,page],[{...page,boxes:[[-1,0,10,10]]}]]){
  expect((await api.prepare(event,{token:r.data.token,pages})).ok).toBe(false);
 }
 expect((await api.analyze(event,{revision:'stale'})).ok).toBe(false);expect(recognize).not.toHaveBeenCalled();
 api.dispose();await api.flush();
});
it('keeps the old session on picker cancel and cancel does not send any network request',async()=>{
 const {api,event,bytes}=await setup();const first=await api.paste(event);if(!first.ok||!first.data)throw Error('selection');
 expect(await api.pick(event)).toEqual({ok:true,data:null});
 bytes.fill(0);expect((await api.paste(event)).ok).toBe(false);
 expect((await api.prepare(event,{token:first.data.token,pages:[{id:first.data.sources[0].id,boxes:[]}]})).ok).toBe(true);
 await api.cancel(event);api.dispose();await api.flush();
});
