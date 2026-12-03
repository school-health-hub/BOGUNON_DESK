import {spawnSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const [resources,root,evidence,fixture]=process.argv.slice(2);
const result={scope:'INSTALLED MSIX RESOURCES EXECUTED ON WINDOWS 11 ARM64; x64 CLI emulation',cli:{},ocr:'NOT RUN'};
const env={};for(const k of ['SystemRoot','WINDIR','PATH'])if(process.env[k])env[k]=process.env[k];env.TEMP=root;env.TMP=root;
function call(cli,input,args=[]){const p=spawnSync(join(resources,cli,cli+'.exe'),args,{input:JSON.stringify(input)+'\n',encoding:'utf8',timeout:20000,env,windowsHide:true,maxBuffer:4*1024*1024});return {code:p.status,value:JSON.parse(p.stdout||'null')};}
try{
 const chatRoot=join(root,'chat-synthetic');await mkdir(chatRoot,{recursive:true});
 const chat=call('chatgpt-auth-cli',{action:'state'},['--data-dir',chatRoot]);result.cli.chatgpt=chat.code===0&&chat.value?.ok===true;
 const purchase=call('purchase-excel-cli',{version:1,request:{operation:'adminReview',headers:['Synthetic'],rows:[['QA only']]}});result.cli.purchase=purchase.code===0&&purchase.value?.ok===true;
 const doc=call('official-document-cli',{version:1,request:{operation:'odt',document:{title:'Synthetic',body:'QA only',attachments:'',hasTableText:false}}});result.cli.official=doc.code===0&&doc.value?.ok===true;
 const record=call('record-helper-cli',{version:1,path:join(root,'intentionally-missing.docx')});result.cli.recordInputGuard=record.code===1&&record.value?.ok===false;
 const ocr=join(resources,'purchase-ocr'),manifest=JSON.parse(await readFile(join(ocr,'manifest.json'),'utf8'));
 for(const f of manifest.files){const b=await readFile(join(ocr,f.file));if(b.length!==f.bytes||createHash('sha256').update(b).digest('hex')!==f.sha256)throw Error('OCR integrity mismatch');}
 result.ocrIntegrity=true;
 const p=spawnSync(process.execPath,['--max-old-space-size=256','--require',join(ocr,'offline-guard.cjs'),join(ocr,'runner.cjs'),fixture],{encoding:'utf8',timeout:90000,env,windowsHide:true,maxBuffer:2*1024*1024});
 const output=JSON.parse(p.stdout||'null');result.ocr=p.status===0&&output?.lines?.some(x=>x.text.includes('24,000'))?'PASS':'FAIL';
 result.status=Object.values(result.cli).every(Boolean)&&result.ocr==='PASS'?'PASS':'PARTIAL';
}catch{result.status='PARTIAL';result.reason='NATIVE_OR_OCR_SMOKE_FAILED';}
await writeFile(join(evidence,'NATIVE-OCR.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
