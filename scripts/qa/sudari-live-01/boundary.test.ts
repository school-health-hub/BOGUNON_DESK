import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {expect,it,vi} from 'vitest';
import {oneRequest,prompt} from './boundary.js';
import type {SudariPlanApproval} from '../../../electron-p0/main/sudari-chatgpt-approval.js';

const model='fixture';
const approval:SudariPlanApproval={requestId:'fixture',accountId:'a'.repeat(64),generation:1,model,method:'POST',url:'https://api.openai.com/v1/responses',
  body:JSON.stringify({model,input:[{role:'user',content:prompt}],store:false,stream:true}),bodySha256:'fixture',expiresAtMs:Date.now()+10000};
async function fixture(){
  const ledger=join(await mkdtemp(join(tmpdir(),'sudari-one-')),'request.json');
  const generate=vi.fn(async()=>{throw Error('simulated failure');});
  const completed=vi.fn();
  const controller=new AbortController();
  const port=oneRequest({generate},ledger,()=>true,completed);
  return {ledger,generate,completed,controller,port};
}
it('blocks changed text and does not spend the one attempt',async()=>{
  const f=await fixture();
  await expect(f.port.generate({...approval,body:approval.body+' '},1,model,f.controller.signal)).rejects.toThrow();
  await expect(readFile(f.ledger)).rejects.toMatchObject({code:'ENOENT'});
  expect(f.generate).not.toHaveBeenCalled();
});
it('allows one concurrent attempt, and a failed dispatch stays spent across recreation',async()=>{
  const f=await fixture();
  const call=()=>f.port.generate(approval,1,model,f.controller.signal);
  await Promise.allSettled([call(),call()]);
  const reopened=oneRequest({generate:f.generate},f.ledger,()=>true,f.completed);
  await expect(reopened.generate(approval,1,model,f.controller.signal)).rejects.toMatchObject({reason:'DUPLICATE_REQUEST'});
  expect(f.generate).toHaveBeenCalledOnce();
  expect(f.completed).not.toHaveBeenCalled();
});
