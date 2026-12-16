import {afterEach,describe,expect,it} from 'vitest';
import {execFileSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {join,resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {ModuleKind,ScriptTarget,transpileModule} from 'typescript';
import {startVerifiedUpdateInstaller,updateHelperPath} from '../main/update-installer.js';

describe('native Windows update handoff contract',()=>{
  it('uses a bundled GUI helper instead of a command shell or PowerShell',async()=>{
    expect(updateHelperPath(resolve('/resources'))).toBe(resolve('/resources/update-helper/bogunon-update-helper.exe'));
    const source=await readFile(new URL('../main/update-installer.ts',import.meta.url),'utf8');
    expect(source).not.toMatch(/cmd\.exe|powershell(?:\.exe)?|EncodedCommand/i);
    expect(source).toContain("spawn(helper,[]");
  });
});

describe.skipIf(process.platform!=='win32')('isolated Windows update handoff',()=>{
  let root:string|undefined;
  let base:string|undefined;
  afterEach(async()=>{
    if(!root||!base)return;
    if(!resolve(root).startsWith(`${resolve(base)}${sep}`))throw new Error('QA cleanup escaped the temporary root');
    execFileSync('powershell.exe',['-NoProfile','-Command',`
      Get-Process -Name bogunon-update-helper -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($env:QA_HANDOFF_ROOT) } | ForEach-Object {
        if(!$_.CloseMainWindow() -or !$_.WaitForExit(5000)){throw 'Failure UI remained open'}
      }
      exit 0`],{windowsHide:true,env:{...process.env,QA_HANDOFF_ROOT:root+sep}});
    await rm(root,{recursive:true,force:true,maxRetries:20,retryDelay:50});
    root=undefined;
  });
  const outcome=async(path:string):Promise<string>=>{
    for(let attempt=0;attempt<100;attempt++){
      try{const state=await readFile(path,'utf8');if(state&&(/-failed$|-timeout$/.test(state)||state==='rejected-hash'||state.startsWith('installed:')))return state;}
      catch(error){if(!(error instanceof Error&&'code' in error&&error.code==='ENOENT'))throw error;}
      await new Promise(resolve=>setTimeout(resolve,50));
    }
    const phase=await readFile(path,'utf8').catch(()=>'<missing>');
    const diagnostics=await readFile(path+'.diagnostics.txt','utf8').catch(()=>'<missing>');
    throw new Error('Update handoff did not write an outcome: '+phase+'\n'+diagnostics);
  };
  const diagnostics=async(path:string):Promise<Record<string,string>>=>
    Object.fromEntries((await readFile(path+'.diagnostics.txt','utf8')).trim().split(/\r?\n/).map(line=>line.split('=')));
  it('reports a verified synthetic executable rejecting silent install',async()=>{
    const configured=process.env.UPDATE_QA_TEMP,systemRoot=process.env.SystemRoot;
    if(!configured||!systemRoot)throw new Error('Set UPDATE_QA_TEMP and SystemRoot');
    base=configured;root=await mkdtemp(join(configured,'installer-'));
    const source=join(systemRoot,'System32','whoami.exe');
    const installer=join(root,'synthetic-setup.exe'),application=join(root,'synthetic-app.exe'),result=join(root,'result.txt');
    await copyFile(source,installer);await copyFile(source,application);
    const bytes=await readFile(installer);
    const version=execFileSync(join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command','[Console]::Out.Write([Diagnostics.FileVersionInfo]::GetVersionInfo($env:BOGUNON_QA_EXE).FileVersion)'],{encoding:'utf8',windowsHide:true,env:{...process.env,BOGUNON_QA_EXE:application}}).trim();
    await startVerifiedUpdateInstaller({installerPath:installer,applicationPath:application,resultPath:result,parentPid:2147483647,currentVersion:'0.0.1',nextVersion:version,size:bytes.byteLength,sha256:createHash('sha256').update(bytes).digest('hex')}).catch(async error=>{
      // A synthetic missing parent can let the helper finish before the first poll.
      if(!['installer-exit-failed','rejected-hash'].includes(await readFile(result,'utf8')))throw error;
    });
    expect(version.length).toBeGreaterThan(0);
    expect(await outcome(result)).toBe('installer-exit-failed');
    const diagnostic=await diagnostics(result);
    expect(diagnostic).toMatchObject({state:'installer-exit-failed',detail:expect.stringMatching(/^exitCode/)});
    expect(Number((await readFile(result+'.diagnostics.txt','utf8')).match(/exitCode=(\d+)/)?.[1])).toBeGreaterThan(0);
    expect(Number(diagnostic.installerPid)).toBeGreaterThan(0);
    expect(Object.values(diagnostic)).not.toContain(installer);
  },12000);
  it('reports a live installer as pending and observes its real exit without killing it',async()=>{
    const configured=process.env.UPDATE_QA_TEMP,systemRoot=process.env.SystemRoot;
    if(!configured||!systemRoot)throw new Error('Set UPDATE_QA_TEMP and SystemRoot');
    base=configured;root=await mkdtemp(join(configured,'installer-pending-'));
    const installer=join(root,'synthetic-pending.exe'),application=join(root,'synthetic-app.exe'),result=join(root,'result.txt');
    execFileSync(join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',
      'Add-Type -TypeDefinition "public class Installer { public static int Main() { System.Threading.Thread.Sleep(4000); return 7; } }" -OutputAssembly $env:BOGUNON_QA_EXE -OutputType ConsoleApplication'],
      {encoding:'utf8',windowsHide:true,timeout:15000,env:{...process.env,BOGUNON_QA_EXE:installer}});
    const bytes=await readFile(installer);
    await copyFile(join(systemRoot,'System32','whoami.exe'),application);
    await startVerifiedUpdateInstaller({installerPath:installer,applicationPath:application,resultPath:result,parentPid:2147483647,currentVersion:'0.0.1',nextVersion:'0.0.2',size:bytes.byteLength,sha256:createHash('sha256').update(bytes).digest('hex')}).catch(async error=>{
      // A synthetic missing parent can let the helper finish before the first poll.
      if(!['installer-exit-failed','rejected-hash'].includes(await readFile(result,'utf8')))throw error;
    });
    await expect.poll(async()=>{try{return (await diagnostics(result)).state;}catch{return undefined;}},{timeout:3000}).toBe('installer-running');
    const running=await diagnostics(result);
    expect(running).toMatchObject({detail:'installation in progress'});
    expect(()=>process.kill(Number(running.installerPid),0)).not.toThrow();
    expect(await outcome(result)).toBe('installer-exit-failed');
    expect(await readFile(result+'.diagnostics.txt','utf8')).toContain('exitCode=7');
    expect(await readFile(application)).toEqual(await readFile(join(systemRoot,'System32','whoami.exe')));
  },20000);
  it('rejects changed installer bytes before executing them',async()=>{
    const configured=process.env.UPDATE_QA_TEMP,systemRoot=process.env.SystemRoot;
    if(!configured||!systemRoot)throw new Error('Set UPDATE_QA_TEMP and SystemRoot');
    base=configured;root=await mkdtemp(join(configured,'installer-reject-'));
    const installer=join(root,'synthetic-setup.exe'),application=join(root,'synthetic-app.exe'),result=join(root,'result.txt');
    await copyFile(join(systemRoot,'System32','whoami.exe'),installer);await copyFile(installer,application);
    const bytes=await readFile(installer);
    await startVerifiedUpdateInstaller({installerPath:installer,applicationPath:application,resultPath:result,parentPid:2147483647,currentVersion:'0.0.1',nextVersion:'0.0.2',size:bytes.byteLength,sha256:'0'.repeat(64)}).catch(async error=>{
      // A synthetic missing parent can let the helper finish before the first poll.
      if(!['installer-exit-failed','rejected-hash'].includes(await readFile(result,'utf8')))throw error;
    });
    expect(await outcome(result)).toBe('rejected-hash');
  });
  it('reports installer access failure without exposing local paths',async()=>{
    const configured=process.env.UPDATE_QA_TEMP,systemRoot=process.env.SystemRoot;
    if(!configured||!systemRoot)throw new Error('Set UPDATE_QA_TEMP and SystemRoot');
    base=configured;root=await mkdtemp(join(configured,'installer-missing-'));
    const installer=join(root,'missing-setup.exe'),application=join(root,'synthetic-app.exe'),result=join(root,'result.txt');
    // Main always arms the helper while the original process is alive.
    const parent=spawn(process.execPath,['-e','setInterval(()=>{}, 1000)'],{stdio:'ignore',windowsHide:true});
    try {
      await new Promise<void>((resolve,reject)=>{parent.once('spawn',resolve);parent.once('error',reject);});
      await startVerifiedUpdateInstaller({installerPath:installer,applicationPath:application,resultPath:result,parentPid:parent.pid!,currentVersion:'0.0.1',nextVersion:'0.0.2',size:1,sha256:'0'.repeat(64)}).catch(error=>{
        if(error.message!=='Windows update helper could not prepare the installation')throw error;
      });
      expect(await outcome(result)).toBe('installer-open-failed');
      expect(parent.exitCode).toBeNull();
    } finally { parent.kill(); }
    expect(await outcome(result)).toBe('installer-open-failed');
  });
  it('continues installation after the launching process exits',async()=>{
    const configured=process.env.UPDATE_QA_TEMP,systemRoot=process.env.SystemRoot;
    if(!configured||!systemRoot)throw new Error('Set UPDATE_QA_TEMP and SystemRoot');
    base=configured;root=await mkdtemp(join(configured,'installer-parent-exit-'));
    const installer=join(root,'synthetic-setup.exe'),application=join(root,'synthetic-app.exe'),result=join(root,'result.txt');
    await copyFile(join(systemRoot,'System32','whoami.exe'),installer);
    await copyFile(installer,application);
    const bytes=await readFile(installer);
    const source=await readFile(new URL('../main/update-installer.ts',import.meta.url),'utf8');
    const modulePath=join(root,'update-installer.mjs');
    await writeFile(modulePath,transpileModule(source,{compilerOptions:{module:ModuleKind.ESNext,target:ScriptTarget.ES2022}}).outputText);
    const handoff={installerPath:installer,applicationPath:application,resultPath:result,currentVersion:'0.0.1',nextVersion:'0.0.2',size:bytes.byteLength,sha256:createHash('sha256').update(bytes).digest('hex')};
    const command=`import {startVerifiedUpdateInstaller} from ${JSON.stringify(pathToFileURL(modulePath).href)}; await startVerifiedUpdateInstaller({...${JSON.stringify(handoff)},parentPid:process.pid});`;
    execFileSync(process.execPath,['--input-type=module','-e',command],{windowsHide:true,timeout:10000});
    expect(await outcome(result)).toBe('installer-exit-failed');
  },12000);
});
