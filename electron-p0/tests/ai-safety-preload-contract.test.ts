import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';import ts from 'typescript';import {it,expect,vi} from 'vitest';
it('typed safety additions expose no token minting, raw fetch or arbitrary invoke; Main remains authority',async()=>{
 const exposed:Record<string,any>={},invoke=vi.fn(async()=>({ok:true,data:null}));const code=ts.transpileModule(readFileSync('electron-p0/preload/preload.cts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 runInNewContext(code,{exports:{},process:{sandboxed:true,contextIsolated:true},require:(name:string)=>{if(name!=='electron')throw Error('Unexpected dependency');return {contextBridge:{exposeInMainWorld:(name:string,value:unknown)=>{exposed[name]=value;}},ipcRenderer:{invoke}};}});
 const s=exposed.electronWork.ai.safety;expect(Object.isFrozen(s)).toBe(true);expect(Object.keys(s).sort()).toEqual(['prepare','approve','execute','cancel'].sort());
 for(const [name,args]of [['prepare',[{source:'업무: 교육 일정 안내',attachments:[]}]],['approve',[{requestId:'id'}]],['execute',[{requestId:'id'}]],['cancel',[]]] as const){await s[name](...args);expect(invoke.mock.calls.at(-1)).toEqual(['p2:ai:safety'+name[0].toUpperCase()+name.slice(1),...args]);}
 for(const forbidden of ['fetch','invoke','token','key','approveToken'])expect(s[forbidden]).toBeUndefined();
});
