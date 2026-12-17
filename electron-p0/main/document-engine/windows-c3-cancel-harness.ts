import {mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {runDocumentEngine} from './process.js';

const [fixtureArgument,evidenceArgument]=process.argv.slice(2);
if(!fixtureArgument||!evidenceArgument)throw Error('fixture and evidence paths are required');
const fixture=resolve(fixtureArgument),root=resolve(evidenceArgument,'cancel-runtime');
await rm(root,{recursive:true,force:true});await mkdir(root,{recursive:true});
const waitForPid=async(path:string)=>{for(let attempt=0;attempt<200;attempt++){try{return JSON.parse(await readFile(path,'utf8')) as {parent:number;descendant:number};}catch{await new Promise(resolve=>setTimeout(resolve,25));}}throw Error('PID_EVIDENCE_TIMEOUT');};
const alive=(pid:number)=>{try{process.kill(pid,0);return true;}catch{return false;}};
const scenario=async(label:string,timeoutMs:number,abortDelay:number|undefined,duration:number)=>{
 const pidFile=join(root,`${label}.json`),controller=new AbortController(),pending=runDocumentEngine({runtime:process.execPath,args:[fixture,pidFile,String(duration)],allowedRoots:[root],timeoutMs,maxStdoutBytes:1024,maxStderrBytes:1024,signal:controller.signal,resourcesRoot:root});
 const pids=await waitForPid(pidFile);if(abortDelay!==undefined)setTimeout(()=>controller.abort(),abortDelay);
 let error='';try{await pending;}catch(value){error=value instanceof Error?value.message:String(value);}
 await new Promise(resolve=>setTimeout(resolve,750));
 return {label,error,pids,parentAlive:alive(pids.parent),descendantAlive:alive(pids.descendant)};
};
const results=[
 await scenario('user-cancel',10_000,0,10_000),
 await scenario('near-complete-cancel',10_000,350,500),
 await scenario('timeout',300,undefined,10_000),
 await scenario('timeout-cancel-race',350,350,10_000),
];
for(const result of results){if(!['CANCELLED','TIMEOUT'].includes(result.error)||result.parentAlive||result.descendantAlive)throw Error(`unsafe cancellation: ${JSON.stringify(result)}`);}
await mkdir(resolve(evidenceArgument),{recursive:true});await writeFile(resolve(evidenceArgument,'long-child-cancel.json'),`${JSON.stringify({status:'PASS',runtime:process.execPath,results},null,2)}\n`);
console.log(JSON.stringify({status:'PASS',results}));
