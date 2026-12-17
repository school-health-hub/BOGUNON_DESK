import {beforeEach,afterAll,expect} from 'vitest';
import {appendFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {AccountService} from '../../../electron-p0/main/account-service';
import {AccountVault} from '../../../electron-p0/main/account-vault';
const output=process.env.REG02_TRACE_DIR;let sequence=0,current='collection',next=0;const ids=new WeakMap<object,number>(),restores:(()=>void)[]=[];
function emit(type:string,data:Record<string,unknown>={}){try{if(!output)return;mkdirSync(output,{recursive:true});appendFileSync(join(output,`account-${process.pid}.ndjson`),JSON.stringify({type,pid:process.pid,seq:++sequence,at:performance.now(),test:current,...data})+'\n');}catch{}}
const id=(value:object)=>{if(!ids.has(value))ids.set(value,++next);return ids.get(value);};
const state=(value:any)=>({instance:id(value),status:value.state?.status??null,schoolStatus:value.state?.schoolStatus??null,revision:value.state?.revision??null,epoch:value.epoch??null});
function watchClient(client:any){if(!client||client.__reg02Observed)return;Object.defineProperty(client,'__reg02Observed',{value:true});for(const method of ['session','user','school','exchange','refresh','logout']){const original=client[method];if(typeof original!=='function')continue;client[method]=function(...args:unknown[]){const start=performance.now();emit('sdk-start',{method});let result;try{result=Reflect.apply(original,this,args);}catch(error){emit('sdk-throw',{method});throw error;}if(result&&typeof result.then==='function')result.then((r:any)=>emit('sdk-complete',{method,elapsed:performance.now()-start,error:!!r?.error,hasData:!!r?.data,hasSession:!!r?.data?.session,hasUser:!!r?.data?.user}),()=>emit('sdk-reject',{method,elapsed:performance.now()-start}));return result;};}}
function observe(prototype:any,method:string,vault=false){const original=prototype[method];if(typeof original!=='function')return;prototype[method]=function(...args:unknown[]){const start=performance.now();emit(vault?'vault-start':'account-start',{method,...(vault?{instance:id(this)}:state(this))});let result;try{result=Reflect.apply(original,this,args);}catch(error){emit(vault?'vault-throw':'account-throw',{method});throw error;}if(method==='publish')emit('account-publish',state(this));if(result&&typeof result.then==='function')result.then((value:any)=>{if(method==='makeClient')watchClient(value);emit(vault?'vault-complete':'account-complete',{method,elapsed:performance.now()-start,...(vault?{instance:id(this)}:state(this))});},()=>emit(vault?'vault-reject':'account-reject',{method,elapsed:performance.now()-start}));return result;};restores.push(()=>{prototype[method]=original;});}
for(const method of ['initialize','makeClient','check','signIn','complete','publish','signOut','renew','reset','dispose'])observe(AccountService.prototype,method);
for(const method of ['read','write','flush'])observe(AccountVault.prototype,method,true);
beforeEach(()=>{current=expect.getState().currentTestName??'unknown';emit('test-start');});
afterAll(()=>{emit('observer-finished');for(const restore of restores.reverse())restore();});
emit('observer-installed',{scope:'status and operation labels only; no DTOs, tokens or bodies',observerEffect:'Promise observers add work; original Promise is returned unchanged'});
