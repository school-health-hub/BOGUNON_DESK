import {randomUUID} from 'node:crypto';
import {mkdir,mkdtemp,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {afterEach,expect,it} from 'vitest';
import {createInput} from './contracts.js';
import {approved,snapshotFile} from './file-snapshot.js';
import {DocumentGrantStore} from './grant-store.js';
import {DocumentPathPolicy} from './path-policy.js';
import {DocumentProcessingService} from './service.js';

const roots:string[]=[];
const resourcesRoot=resolve(import.meta.dirname,'../../resources/document-engine');
async function fixture(){
 const root=await mkdtemp(join(process.cwd(),'.desk22-test-'));
 roots.push(root);
 const tempRoot=join(root,'temp');
 const options={runtimePath:process.execPath,resourcesRoot,allowedRoots:[root],tempRoot};
 return {root,tempRoot,options};
}
afterEach(async()=>{for(const root of roots.splice(0))await rm(root,{recursive:true,force:true});});

it.each(['![표](a.png)','![첨부][ref]','<img src="abc">','<script>','file:///a','\\\\host\\share','//host/share','[문서](https://example.invalid)','<iframe>','C:\\local.png'])('rejects resource syntax %s before conversion',markdown=>{
 expect(()=>createInput({markdown,outputPath:'result.hwpx'})).toThrow();
});
it('preserves Korean prose, plain URL text, lists and tables',()=>{
 const markdown='# 안내\n\n- 한글\n\n| 항목 | 값 |\n|---|---|\n| 참고 | https://example.invalid |';
 expect(createInput({markdown,outputPath:'result.hwpx'}).markdown).toBe(markdown);
});
it('accepts long runs of blank lines and still rejects an indented reference definition',()=>{
 const prefix='\n'.repeat(100_000);
 const markdown=prefix+'한글 본문';
 expect(createInput({markdown,outputPath:'result.hwpx'}).markdown).toBe(markdown);
 expect(()=>createInput({markdown:prefix+'  [첨부]: https://example.invalid',outputPath:'result.hwpx'})).toThrow('INPUT_INVALID');
});
it('bounds the opened file and detects identical-byte replacement after grant consumption',async()=>{
 const {root,options}=await fixture(),path=join(root,'approved.hwp'),owner={};
 await writeFile(path,'synthetic');
 await expect(snapshotFile(path,3)).rejects.toThrow('FILE_TOO_LARGE');
 const grants=new DocumentGrantStore(),info=await grants.issueInput(owner,path,'official-document','read-document');
 const authority=await grants.consume(owner,info.grantId,'official-document','read-document');
 await rename(path,join(root,'old.hwp'));
 await writeFile(path,'synthetic');
 await expect(snapshotFile(path,32,authority.input)).rejects.toThrow('GRANT_CHANGED');
 let runs=0;
 const service=new DocumentProcessingService({...options,run:async()=>{runs++;throw Error('unexpected');}});
 try{
  const state=await service.readDocument(approved({path},authority),owner);
  expect((await terminal(service,state.jobId,owner)).errorCode).toBe('OUTPUT_INVALID');
  expect(runs).toBe(0);
 }finally{await service.dispose();}
});
it('rejects a missing outside path before filesystem lookup',async()=>{
 const {root}=await fixture(),policy=await new DocumentPathPolicy([root]).ready();
 await expect(policy.input(resolve(root,'..',randomUUID()))).rejects.toThrow('outside root');
});
async function terminal(service:DocumentProcessingService,jobId:string,owner:object){
 for(let i=0;i<500;i++){
  const status=service.getJobStatus({jobId},owner);
  if(status.status!=='running')return status;
  await new Promise(resolve=>setTimeout(resolve,10));
 }
 throw Error('missing terminal state');
}
it('quarantines an unconfirmed termination and preserves scratch across restart',async()=>{
 const {root,options,tempRoot}=await fixture(),owner={};
 let runs=0;
 const config={...options,run:async()=>{runs++;throw Error('TERMINATION_FAILED');}};
 const request={markdown:'테스트',outputPath:join(root,'new.hwpx')};
 const service=new DocumentProcessingService(config);
 const state=await service.createHwpx(request,owner);
 expect((await terminal(service,state.jobId,owner)).errorCode).toBe('TERMINATION_FAILED');
 expect((await service.createHwpx(request,owner)).status).toBe('unavailable');
 await service.dispose();
 const marker=join(tempRoot,'keep.txt');
 await writeFile(marker,'keep');
 const restarted=new DocumentProcessingService(config);
 const next=await restarted.createHwpx(request,owner);
 expect((await terminal(restarted,next.jobId,owner)).errorCode).toBe('TERMINATION_FAILED');
 expect(runs).toBe(1);
 await expect(readFile(request.outputPath)).rejects.toMatchObject({code:'ENOENT'});
 expect(await readFile(marker,'utf8')).toBe('keep');
 await restarted.dispose();
});
it('never clobbers a destination created after selection',async()=>{
 const {root}=await fixture(),target=join(root,'new.hwpx'),owner={},store=new DocumentGrantStore();
 const info=await store.issueOutput(owner,target,'newsletter','create-hwpx');
 await writeFile(target,'keep');
 await expect(store.consume(owner,info.grantId,'newsletter','create-hwpx')).rejects.toThrow('OUTPUT_EXISTS');
 expect(await readFile(target,'utf8')).toBe('keep');
});
it('rejects output directory replacement',async()=>{
 const {root}=await fixture(),dir=join(root,'out'),owner={},store=new DocumentGrantStore();
 await mkdir(dir);
 const info=await store.issueOutput(owner,join(dir,'new.hwpx'),'general-writer','create-hwpx');
 await rename(dir,join(root,'old'));await mkdir(dir);
 await expect(store.consume(owner,info.grantId,'general-writer','create-hwpx')).rejects.toThrow('GRANT_CHANGED');
});
