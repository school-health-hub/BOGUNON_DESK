import {writeFile} from 'node:fs/promises';
import {expect,it,vi} from 'vitest';
import {AiSafetyAuthority} from '../main/ai-safety/authority';
import {ChatGptService} from '../main/chatgpt-service';
import {withSudariChatGptApproval,type SudariPlanApproval} from '../main/sudari-chatgpt-approval';

const owner={contents:{},frame:{}};
const connection={provider:'chatgpt',accountId:'a'.repeat(64),accountScope:7,model:'fixture'} as const;
const prompt='합성 응답 요청';

it('uses the same Main authority and supplies one exact request to the synthetic transport',async()=>{
  const authority=new AiSafetyAuthority(()=>true,()=>1000);
  const send=vi.fn(async(approval:SudariPlanApproval,signal:AbortSignal)=>{
    expect(signal.aborted).toBe(false);
    expect(approval).toMatchObject({accountId:connection.accountId,generation:7,model:'fixture',
      method:'POST',url:'https://api.openai.com/v1/responses',expiresAtMs:121000});
    expect(JSON.parse(approval.body)).toEqual({model:'fixture',input:[{role:'user',content:prompt}],store:false,stream:true});
    if(process.env.SUDARI_APPROVAL_FIXTURE)await writeFile(process.env.SUDARI_APPROVAL_FIXTURE,JSON.stringify(approval),{flag:'wx'});
    return '합성 결과';
  });
  await expect(withSudariChatGptApproval(authority,owner,()=>connection,prompt,new AbortController().signal,send)).resolves.toBe('합성 결과');
  expect(send).toHaveBeenCalledOnce();
  expect(authority.size()).toBe(0);
});

it('blocks private input, mismatched or expired approval, and a pre-cancelled request before dispatch',async()=>{
  const send=vi.fn();
  const signal=new AbortController().signal;
  const authority=new AiSafetyAuthority();
  await expect(withSudariChatGptApproval(authority,owner,()=>connection,'학생명: TEST_STUDENT',signal,send)).rejects.toMatchObject({reason:'PRIVACY_BLOCKED'});
  let reads=0;
  await expect(withSudariChatGptApproval(authority,owner,()=>({...connection,accountScope:++reads}),prompt,signal,send)).rejects.toMatchObject({reason:'ACCOUNT_CHANGED'});
  let clocks=0;
  const expired=new AiSafetyAuthority(()=>true,()=>clocks++>0?121000:1000);
  await expect(withSudariChatGptApproval(expired,owner,()=>connection,prompt,signal,send)).rejects.toMatchObject({reason:'APPROVAL_EXPIRED'});
  await expect(withSudariChatGptApproval(authority,owner,()=>connection,prompt,AbortSignal.abort(),send)).rejects.toMatchObject({reason:'CANCELLED'});
  expect(send).not.toHaveBeenCalled();
});

it('discards late replies after cancellation or an account change',async()=>{
  const authority=new AiSafetyAuthority();
  const abort=new AbortController();
  await expect(withSudariChatGptApproval(authority,owner,()=>connection,prompt,abort.signal,async(_request,signal)=>{
    abort.abort();expect(signal.aborted).toBe(true);return 'late';
  })).rejects.toMatchObject({reason:'CANCELLED'});
  let current=connection.accountScope as number;
  await expect(withSudariChatGptApproval(authority,owner,()=>({...connection,accountScope:current}),prompt,new AbortController().signal,async()=>{
    current++;return 'stale';
  })).rejects.toMatchObject({reason:'ACCOUNT_CHANGED'});
});

it('keeps the existing ChatGPTService generation gate closed without starting the native helper',async()=>{
  const run=vi.fn();
  const service=new ChatGptService({available:true,run,dispose:()=>{},flush:async()=>{}},vi.fn());
  await expect(service.generate({tool:'finder',prompt})).rejects.toMatchObject({reason:'LEGACY_BLOCKED'});
  expect(run).not.toHaveBeenCalled();
});
