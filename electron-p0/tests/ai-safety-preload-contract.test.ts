import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';import ts from 'typescript';import {it,expect,vi} from 'vitest';
it.each(['low-writer-preload','palette-preload','preload'])('keeps exit listener registration and removal return values private in %s',file=>{
 const surfaces=new Map<string,Record<string,(listener:(id:string)=>void)=>unknown>>();
 const emitter={on:vi.fn().mockReturnThis(),removeListener:vi.fn().mockReturnThis()};
 const code=ts.transpileModule(readFileSync('electron-p0/preload/'+file+'.cts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 runInNewContext(code,{exports:{},process:{sandboxed:true,contextIsolated:true},require:()=>({contextBridge:{exposeInMainWorld:surfaces.set.bind(surfaces)},ipcRenderer:emitter})});
 const writer=file==='low-writer-preload';
 const surface=surfaces.get(writer?'writer':'electronWorkExit');
 if(!surface)throw Error('Exit bridge missing');
 for(const method of writer?['onExit']:['onRequest','onRelease']){
  const listener=vi.fn(),dispose=surface[method](listener);
  const [channel,callback]=emitter.on.mock.calls.at(-1)??[];
  expect(channel).toBe(method==='onRelease'?'p0:quit:release':'p0:quit:request');
  callback({sender:emitter},'cycle');expect(listener.mock.calls).toEqual([['cycle']]);
  if(writer){expect(dispose).toBeUndefined();continue;}
  if(typeof dispose!=='function')throw Error('Missing exit listener cleanup');
  expect(dispose()).toBeUndefined();expect(emitter.removeListener).toHaveBeenLastCalledWith(channel,callback);
 }
});
it('typed safety additions expose no token minting, raw fetch or arbitrary invoke; Main remains authority',async()=>{
 const exposed:Record<string,any>={},invoke=vi.fn(async()=>({ok:true,data:null}));const code=ts.transpileModule(readFileSync('electron-p0/preload/preload.cts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 runInNewContext(code,{exports:{},process:{sandboxed:true,contextIsolated:true},require:(name:string)=>{if(name!=='electron')throw Error('Unexpected dependency');return {contextBridge:{exposeInMainWorld:(name:string,value:unknown)=>{exposed[name]=value;}},ipcRenderer:{invoke}};}});
 const s=exposed.electronWork.ai.safety;expect(Object.isFrozen(s)).toBe(true);expect(Object.keys(s).sort()).toEqual(['prepare','approve','execute','cancel'].sort());
 for(const [name,args]of [['prepare',[{source:'업무: 교육 일정 안내',attachments:[]}]],['approve',[{requestId:'id'}]],['execute',[{requestId:'id'}]],['cancel',[]]] as const){await s[name](...args);expect(invoke.mock.calls.at(-1)).toEqual(['p2:ai:safety'+name[0].toUpperCase()+name.slice(1),...args]);}
 for(const forbidden of ['fetch','invoke','token','key','approveToken'])expect(s[forbidden]).toBeUndefined();
});
