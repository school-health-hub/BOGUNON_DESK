import {spawn,type ChildProcess} from 'node:child_process';

export type EngineProcessResult=Readonly<{code:number;stdout:string}>;
export type EngineProcessOptions=Readonly<{runtime:string;args:readonly string[];allowedRoots:readonly string[];timeoutMs:number;maxStdoutBytes:number;maxStderrBytes:number;signal:AbortSignal;resourcesRoot:string}>;
export type EngineLauncher=(file:string,args:readonly string[],options:Parameters<typeof spawn>[2])=>ChildProcess;
export type TreeTerminator=(child:ChildProcess)=>void;

const minimalEnvironment=(options:EngineProcessOptions):NodeJS.ProcessEnv=>{
 const env:NodeJS.ProcessEnv={};for(const key of ['SystemRoot','WINDIR','TEMP','TMP'])if(process.env[key])env[key]=process.env[key];
 return {...env,ELECTRON_RUN_AS_NODE:'1',GENOFFICE_ALLOWED_ROOTS:options.allowedRoots.join(process.platform==='win32'?';':':'),GENOFFICE_USER_DATA:`${options.resourcesRoot}/disabled-user-data`,GENOFFICE_AUTH_DIR:`${options.resourcesRoot}/disabled-auth`,GENOFFICE_AUDIT_LOG:'off',GENOFFICE_RHWP_WASM:`${options.resourcesRoot}/wasm/rhwp_bg.wasm`,GENOFFICE_HWP5_WASM_PATH:`${options.resourcesRoot}/wasm/hwp5_bg.wasm`};
};
export const terminateOwnedTree:TreeTerminator=child=>{
 if(child.killed||child.exitCode!==null)return;
 if(process.platform==='win32'&&child.pid){const killer=spawn(`${process.env.SystemRoot??'C:\\Windows'}\\System32\\taskkill.exe`,['/pid',String(child.pid),'/T','/F'],{shell:false,windowsHide:true,stdio:'ignore'});killer.unref();}
 else child.kill('SIGKILL');
};

export function runDocumentEngine(options:EngineProcessOptions,launch:EngineLauncher=spawn as EngineLauncher,terminate:TreeTerminator=terminateOwnedTree):Promise<EngineProcessResult>{
 if(options.signal.aborted)return Promise.reject(Error('CANCELLED'));
 return new Promise((resolve,reject)=>{
  const child=launch(options.runtime,options.args,{shell:false,windowsHide:true,stdio:['ignore','pipe','pipe'],env:minimalEnvironment(options)});let stdoutBytes=0,stderrBytes=0,stdout='',failed='';
  const stop=(code:string)=>{if(failed)return;failed=code;stdout='';terminate(child);};
  const cancel=()=>stop('CANCELLED');options.signal.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(()=>stop('TIMEOUT'),options.timeoutMs);timer.unref?.();
  child.stdout?.on('data',(chunk:Buffer)=>{stdoutBytes+=chunk.length;if(stdoutBytes>options.maxStdoutBytes)stop('RESOURCE_LIMIT');else if(!failed)stdout+=chunk.toString('utf8');});
  child.stderr?.on('data',(chunk:Buffer)=>{stderrBytes+=chunk.length;if(stderrBytes>options.maxStderrBytes)stop('RESOURCE_LIMIT');});
  child.once('error',()=>{failed||='ENGINE_UNAVAILABLE';});
  child.once('close',code=>{clearTimeout(timer);options.signal.removeEventListener('abort',cancel);if(failed||code!==0){reject(Error(failed||'ENGINE_UNAVAILABLE'));return;}resolve({code:code??0,stdout});});
 });
}
