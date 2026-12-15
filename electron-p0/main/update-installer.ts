import {spawn} from 'node:child_process';
import {readFile,rm,stat,copyFile,mkdtemp} from 'node:fs/promises';
import {isAbsolute,join,dirname,resolve} from 'node:path';

type InstallHandoff = Readonly<{
  installerPath:string; applicationPath:string; resultPath:string; parentPid:number;
  currentVersion:string; nextVersion:string; size:number; sha256:string;
}>;

export const updateHelperPath=(resourcesPath:string):string=>join(resourcesPath,'update-helper','bogunon-update-helper.exe');

export async function startVerifiedUpdateInstaller(input:InstallHandoff):Promise<void>{
  const systemRoot=process.env.SystemRoot;
  if(process.platform!=='win32'||!systemRoot||![input.installerPath,input.applicationPath,input.resultPath].every(isAbsolute)||!Number.isSafeInteger(input.size)||input.size<1||!/^[a-f0-9]{64}$/.test(input.sha256)||!Number.isInteger(input.parentPid)||input.parentPid<1)throw new Error('Invalid Windows update handoff');
  const source=updateHelperPath(process.resourcesPath??resolve('build'));
  // NSIS must be free to replace every file in the installation.
  const helper=join(await mkdtemp(join(dirname(input.resultPath),'handoff-')),'bogunon-update-helper.exe');
  await copyFile(source,helper);
  const helperInfo=await stat(helper);
  if(!helperInfo.isFile()||helperInfo.size<1)throw new Error('Windows update helper unavailable');
  const allowed=new Set(['systemroot','windir','path','appdata','localappdata','userprofile','temp','tmp','comspec','programfiles','programfiles(x86)','programw6432','systemdrive','homedrive','homepath','processor_architecture']);
  const environment=Object.fromEntries(Object.entries(process.env).filter(([key,value])=>allowed.has(key.toLowerCase())&&typeof value==='string'));
  const env={...environment,BOGUNON_UPDATE_INSTALLER:input.installerPath,BOGUNON_UPDATE_APP:input.applicationPath,BOGUNON_UPDATE_RESULT:input.resultPath,BOGUNON_UPDATE_PARENT:String(input.parentPid),BOGUNON_UPDATE_CURRENT:input.currentVersion,BOGUNON_UPDATE_VERSION:input.nextVersion,BOGUNON_UPDATE_SIZE:String(input.size),BOGUNON_UPDATE_SHA256:input.sha256};
  await rm(input.resultPath,{force:true});
  await rm(input.resultPath+'.diagnostics.txt',{force:true});
  const child=spawn(helper,[],{cwd:join(systemRoot,'System32'),env,stdio:'ignore',windowsHide:false,detached:true});
  await new Promise<void>((resolve,reject)=>{child.once('error',reject);child.once('spawn',resolve);});
  for(let attempt=0;attempt<100;attempt++){
    try{
      const state=await readFile(input.resultPath,'utf8');
      if(['armed','parent-wait','installer-start','installer-running'].includes(state)||state.startsWith('installed:')){child.unref();return;}
      if(state)throw new Error('Windows update helper could not prepare the installation');
    }catch(error){if(!(error instanceof Error&&'code' in error&&error.code==='ENOENT'))throw error;}
    if(child.exitCode!==null)throw new Error('Windows update helper exited before installation');
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  throw new Error('Windows update helper did not start');
}
