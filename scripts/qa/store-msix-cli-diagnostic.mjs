import {spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [resources,root,evidence,fixture]=process.argv.slice(2);
const result={scope:'EXACT ORIGINAL MSIX UNPACKED CLI DIAGNOSTIC; NOT INSTALLED RUNTIME',cli:{},ocr:'NOT RUN'};
const env={};for(const k of ['SystemRoot','WINDIR','PATH'])if(process.env[k])env[k]=process.env[k];env.TEMP=root;env.TMP=root;
function call(cli,input,args=[]){const p=spawnSync(join(resources,cli,cli+'.exe'),args,{input:JSON.stringify(input)+'\n',encoding:'utf8',timeout:20000,env,windowsHide:true,maxBuffer:4*1024*1024});result.diagnostics??={};result.diagnostics[cli]={exitCode:p.status,signal:p.signal,errorCode:p.error?.code??null,stdoutBytes:p.stdout?.length??0,stderrBytes:p.stderr?.length??0};return {code:p.status,value:JSON.parse(p.stdout||'null')};}
try{
 const chatRoot=join(root,'chat-synthetic');await mkdir(chatRoot,{recursive:true});
 const chat=call('chatgpt-auth-cli',{action:'state'},['--data-dir',chatRoot]);result.cli.chatgpt=chat.code===0&&chat.value?.ok===true;
 const purchase=call('purchase-excel-cli',{version:1,request:{operation:'adminReview',headers:['Synthetic'],rows:[['QA only']]}});result.cli.purchase=purchase.code===0&&purchase.value?.ok===true;
 const doc=call('official-document-cli',{version:1,request:{operation:'odt',document:{title:'Synthetic',body:'QA only',attachments:'',hasTableText:false}}});result.cli.official=doc.code===0&&doc.value?.ok===true;
 const record=call('record-helper-cli',{version:1,path:join(root,'intentionally-missing.docx')});result.cli.recordInputGuard=record.code===1&&record.value?.ok===false;
 result.status=Object.values(result.cli).every(Boolean)?'PASS':'FAIL';
}catch{result.status='FAIL';result.reason='CLI_DIAGNOSTIC_EXCEPTION';}
await writeFile(join(evidence,'CLI-DIAGNOSTIC.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
