import {pathToFileURL} from 'node:url';import {join,resolve} from 'node:path';import {mkdir,writeFile} from 'node:fs/promises';
const [tools,exe,root,out]=process.argv.slice(2);const {_electron}=await import(pathToFileURL(join(resolve(tools),'node_modules/@playwright/test/index.mjs')).href);
const run='7346da22-130c-4879-9ad4-d20f995c40f4',qaRoot=join(root,'profile'),userData=join(qaRoot,'store-channel','test-runs',run,'user-data');
for(const p of [join(qaRoot,'store-channel','app-data'),join(userData,'chromium'),join(userData,'work-data'),join(root,'temp'),join(root,'appdata'),join(root,'localappdata')])await mkdir(p,{recursive:true});
let app;const result={scope:'CLI SPAWNED BY INSTALLED ELECTRON MAIN WITH PACKAGE IDENTITY',status:'FAIL'};
try{
 const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
 app=await _electron.launch({executablePath:exe,chromiumSandbox:true,env:{...env,RUNNER_TEMP:root,NODE_ENV:'production',ELECTRON_P0_DEV_URL:'',ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:qaRoot,ELECTRON_P0_TEST_RUN:run,APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp')},timeout:60000});
 Object.assign(result,await app.evaluate(async({app},root)=>{
  if(!process.windowsStore)throw Error('Package identity absent');
  const {spawnSync}=process.getBuiltinModule('child_process'),{join}=process.getBuiltinModule('path'),{mkdirSync}=process.getBuiltinModule('fs');
  const chatRoot=join(root,'chat');mkdirSync(chatRoot,{recursive:true});
  const checks={};const env={};for(const k of ['SystemRoot','WINDIR','PATH','TEMP','TMP'])if(process.env[k])env[k]=process.env[k];
  function check(name,input,args=[],guard=false){
   const p=spawnSync(join(process.resourcesPath,name,name+'.exe'),args,{input:JSON.stringify(input)+'\n',encoding:'utf8',timeout:20000,env,windowsHide:true,maxBuffer:4*1024*1024});
   let data;try{data=JSON.parse(p.stdout||'null')}catch{}
   checks[name]={exitCode:p.status,errorCode:p.error?.code??null,stdoutBytes:p.stdout?.length??0,stderrBytes:p.stderr?.length??0,passed:guard?p.status===1&&data?.ok===false:p.status===0&&data?.ok===true};
  }
  check('chatgpt-auth-cli',{action:'state'},['--data-dir',chatRoot]);
  check('purchase-excel-cli',{version:1,request:{operation:'adminReview',headers:['Synthetic'],rows:[['QA only']]}});
  check('official-document-cli',{version:1,request:{operation:'invalid-qa-operation'}},[],true);
  check('record-helper-cli',{version:1,path:join(root,'intentionally-missing.docx')},[],true);
  return {packageIdentity:true,checks,status:Object.values(checks).every(x=>x.passed)?'PASS':'FAIL'};
 },root));
 const closed=app.waitForEvent('close',{timeout:15000});await app.evaluate(({app})=>app.quit()).catch(()=>{});await closed;app=null;result.normalExit=true;
}catch(e){result.reason=String(e.message).slice(0,300);}
finally{if(app)await app.close().catch(()=>{});await writeFile(join(out,'INSTALLED-CLI-CONTEXT.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));}
