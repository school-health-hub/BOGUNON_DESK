// Source-only acceptance. Never starts, attaches to, captures or controls an application.
import {spawnSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync,existsSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,join,isAbsolute,parse,relative,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {freemem} from 'node:os';
import {createHash} from 'node:crypto';

const root=fileURLToPath(new URL('../../',import.meta.url));
const suites=JSON.parse(readFileSync(new URL('./b20-qa-fix-01-suites.json',import.meta.url),'utf8'));
const phase=process.argv[2],outArg=process.argv.find(arg=>arg.startsWith('--out='))?.slice(6);
if(!['focused','baseline','affected','types','lint'].includes(phase)||!outArg||!isAbsolute(outArg))throw Error('Use focused|baseline|affected|types|lint --out=<new absolute evidence directory>');
const out=resolve(outArg);
const approvedArg=process.platform==='win32'&&process.env.RUNNER_ENVIRONMENT!=='github-hosted'?'E:/BOGUNON_DEV/qa-output':process.argv.find(arg=>arg.startsWith('--approved-root='))?.slice(16)
 ?? (process.platform==='win32'?'E:/BOGUNON_DEV/qa-output':undefined);
if(!approvedArg||!isAbsolute(approvedArg))throw Error('An approved absolute evidence root is required');
const approved=realpathSync(approvedArg),rel=relative(approved,out);
if(!rel||rel.startsWith('..')||isAbsolute(rel))throw Error('Output must stay strictly inside the approved QA root');
for(let parent=dirname(out);parent!==parse(parent).root;parent=dirname(parent))if(lstatSync(parent).isSymbolicLink())throw Error('Reparse-point evidence paths are not allowed');
if(freemem()<0.75*1024**3)throw Error('Storage Guardian: available RAM below 0.75GiB');
mkdirSync(out); // Exclusive final directory creation: never merge or overwrite a prior run.
if(realpathSync(out).toLowerCase()!==out.toLowerCase())throw Error('Evidence path changed during creation');
const env={};
for(const key of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[key])env[key]=process.env[key];
Object.assign(env,{TEMP:join(out,'temp'),TMP:join(out,'temp'),BOGUNON_VITE_CACHE_DIR:join(out,'cache')});
for(const path of [env.TEMP,env.BOGUNON_VITE_CACHE_DIR])mkdirSync(path,{recursive:true});
const receipt={phase,kind:'SOURCE_ONLY',nativeAppControl:false,checks:[],startedUtc:new Date().toISOString()};
function execute(name,args,command=process.execPath){
 const result=spawnSync(command,args,{cwd:root,env,encoding:'utf8',timeout:600000,maxBuffer:16*1024*1024,windowsHide:true});
 writeFileSync(join(out,name+'.stdout.log'),result.stdout??'');writeFileSync(join(out,name+'.stderr.log'),result.stderr??'');
 receipt.checks.push({name,command:command===process.execPath?'node':command,args,exitCode:result.status,errorCode:result.error?.code??null,signal:result.signal??null});
 return result;
}
try{
 const head=spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',windowsHide:true});
 const diff=spawnSync('git',['diff','--binary','HEAD'],{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024});
 if(head.status!==0||diff.status!==0)throw Error('Cannot bind source identity');
 receipt.source=head.stdout.trim();receipt.candidateDiffSha256=createHash('sha256').update(diff.stdout).digest('hex');
 const untracked=spawnSync('git',['ls-files','--others','--exclude-standard'],{cwd:root,encoding:'utf8',windowsHide:true});
 if(untracked.status!==0)throw Error('Cannot inventory untracked candidate files');
 receipt.untracked=untracked.stdout.trim().split(/\r?\n/).filter(Boolean).map(path=>({path,sha256:createHash('sha256').update(readFileSync(join(root,path))).digest('hex')}));
 if(suites[phase]){
  const report=join(out,'tests.json');
  const run=execute('vitest',['--max-old-space-size=1024',join(root,'node_modules/vitest/vitest.mjs'),'run',...suites[phase],'--no-file-parallelism','--maxWorkers=1','--reporter=json','--outputFile='+report]);
  if(!existsSync(report))throw Error('No test report; cannot accept source run');
  const data=JSON.parse(readFileSync(report,'utf8'));
  const actual=new Set(data.testResults.map(test=>test.name.replaceAll('\\','/')));
  const missing=suites[phase].filter(file=>![...actual].some(name=>name.endsWith('/'+file)));
  receipt.tests={total:data.numTotalTests,passed:data.numPassedTests,failed:data.numFailedTests,pending:data.numPendingTests,todo:data.numTodoTests,files:data.testResults.length,missing};
  if(run.status!==0||data.success!==true||data.numFailedTests||data.numPendingTests||data.numTodoTests||missing.length||data.testResults.some(test=>test.status!=='passed'))throw Error('Source assertions, collection or runtime process failed; see preserved logs');
  if(phase==='baseline'&&data.numTotalTests<suites.baseline_original_assertions)throw Error('Original 282-test scope was reduced');
 }else if(phase==='types'){
  for(const config of ['electron-p0/tsconfig.json','electron-p0/tsconfig.renderer.json','electron-p0/tsconfig.tests.json'])execute(config.replaceAll('/','-'),[join(root,'node_modules/typescript/bin/tsc'),'--noEmit','-p',config]);
 }else{
  execute('whitespace',['diff','--check'],'git');
  execute('runner-syntax',['--check',fileURLToPath(import.meta.url)]);
  // Existing tsconfigs enable strict/noUnused/noFallthrough lint rules; checked in types phase.
  receipt.lintScope='git whitespace + Node syntax; TypeScript lint rules in types phase; no ESLint configuration/package present';
 }
 receipt.status=receipt.checks.every(check=>check.exitCode===0)?'PASS':'FAIL';
}catch(error){receipt.status='FAIL';receipt.error=String(error.message);}
finally{receipt.finishedUtc=new Date().toISOString();writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2));}
console.log(JSON.stringify({phase,status:receipt.status,tests:receipt.tests??null,receipt:join(out,'receipt.json')}));
process.exitCode=receipt.status==='PASS'?0:1;
