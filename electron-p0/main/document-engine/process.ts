import {spawn,type ChildProcess} from 'node:child_process';
import {StringDecoder} from 'node:string_decoder';

export type EngineProcessResult=Readonly<{code:number;stdout:string}>;
export type EngineProcessOptions=Readonly<{runtime:string;args:readonly string[];allowedRoots:readonly string[];timeoutMs:number;maxStdoutBytes:number;maxStderrBytes:number;signal:AbortSignal;resourcesRoot:string}>;
export type EngineLauncher=(file:string,args:readonly string[],options:Parameters<typeof spawn>[2])=>ChildProcess;
export type TreeTerminator=(child:ChildProcess)=>void;

const minimalEnvironment=(options:EngineProcessOptions):NodeJS.ProcessEnv=>{
 const env:NodeJS.ProcessEnv={};for(const key of ['SystemRoot','WINDIR'])if(process.env[key])env[key]=process.env[key];const isolated=options.allowedRoots[0];
 return {...env,TEMP:isolated,TMP:isolated,ELECTRON_RUN_AS_NODE:'1',GENOFFICE_ALLOWED_ROOTS:options.allowedRoots.join(process.platform==='win32'?';':':'),GENOFFICE_USER_DATA:`${isolated}/user-data`,GENOFFICE_AUTH_DIR:`${isolated}/auth`,GENOFFICE_AUDIT_LOG:'off',GENOFFICE_NETWORK_DISABLED:'1',HTTP_PROXY:'http://127.0.0.1:9',HTTPS_PROXY:'http://127.0.0.1:9',ALL_PROXY:'http://127.0.0.1:9',NO_PROXY:'',GENOFFICE_RHWP_WASM:`${options.resourcesRoot}/wasm/rhwp_bg.wasm`,GENOFFICE_HWP5_WASM_PATH:`${options.resourcesRoot}/wasm/hwp5_bg.wasm`};
};
export const terminateOwnedTree=(child:ChildProcess):Promise<void>|void=>{
 if(child.killed||child.exitCode!==null)return;
 if(process.platform==='win32'&&child.pid){const killer=spawn(`${process.env.SystemRoot??'C:\\Windows'}\\System32\\taskkill.exe`,['/pid',String(child.pid),'/T','/F'],{shell:false,windowsHide:true,stdio:'ignore'});return new Promise<void>((resolve,reject)=>{
  killer.once('error',reject);
  killer.once('close',code=>code===0?resolve():reject(Error('TERMINATION_FAILED')));
 });}
 else child.kill('SIGKILL');
};

export function runDocumentEngine(options:EngineProcessOptions,launch:EngineLauncher=spawn as EngineLauncher,terminate:TreeTerminator=terminateOwnedTree):Promise<EngineProcessResult>{
 if(options.signal.aborted)return Promise.reject(Error('CANCELLED'));
 return new Promise((resolve,reject)=>{
  const child=launch(options.runtime,options.args,{shell:false,windowsHide:true,cwd:options.allowedRoots[0],stdio:['ignore','pipe','pipe'],env:minimalEnvironment(options)});let stdoutBytes=0,stderrBytes=0,stdout='',failed='',settled=false,killTimer:NodeJS.Timeout|undefined;const decoder=new StringDecoder('utf8');
  const finish=(error?:Error,result?:EngineProcessResult)=>{if(settled)return;settled=true;clearTimeout(timer);if(killTimer)clearTimeout(killTimer);options.signal.removeEventListener('abort',cancel);error?reject(error):resolve(result!);};
  let termination=Promise.resolve();
  const stop=(code:string)=>{
   if(failed||settled)return;
   failed=code;stdout='';
   killTimer=setTimeout(()=>finish(Error('TERMINATION_FAILED')),2_000);
   killTimer.unref?.();
   termination=Promise.resolve().then(()=>terminate(child)).catch(()=>finish(Error('TERMINATION_FAILED')));
  };
  const cancel=()=>stop('CANCELLED');options.signal.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(()=>stop('TIMEOUT'),options.timeoutMs);timer.unref?.();
  child.stdout?.on('data',(chunk:Buffer)=>{stdoutBytes+=chunk.length;if(stdoutBytes>options.maxStdoutBytes)stop('RESOURCE_LIMIT');else if(!failed)stdout+=decoder.write(chunk);});
  child.stderr?.on('data',(chunk:Buffer)=>{stderrBytes+=chunk.length;if(stderrBytes>options.maxStderrBytes)stop('RESOURCE_LIMIT');});
  child.once('error',()=>stop('ENGINE_UNAVAILABLE'));
  if(options.signal.aborted)cancel();
  child.once('close',code=>{stdout+=decoder.end();if(failed||code!==0){void termination.then(()=>finish(Error(failed||'ENGINE_UNAVAILABLE')));return;}finish(undefined,{code:code??0,stdout});});
 });
}
