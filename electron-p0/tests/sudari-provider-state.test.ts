import {expect,it} from 'vitest';
import {assertSudariProvider,sudariProviderStates,type SudariChatState} from '../main/sudari-provider-state';

const api={connected:true,provider:'openai',model:'fixture',busy:false} as const;
const chat:SudariChatState={accountId:'test-account',phase:'ready',planUsageEnabled:true,models:[{id:'fixture',label:'Fixture'}],model:'fixture',busy:false};

it('represents ChatGPT login independently of API availability and preserves the generation HOLD',()=>{
  const rows=sudariProviderStates(api,chat);
  expect(rows.map(row=>row.id)).toEqual(['chatgpt','openai','gemini']);
  expect(rows[0]).toEqual({id:'chatgpt',auth:'authenticated',plan:'granted',model:'fixture',execution:'blocked',reason:'LEGACY_BLOCKED'});
  expect(rows[1]).toMatchObject({execution:'ready',plan:'not-applicable'});
  expect(rows[2]).toMatchObject({execution:'unavailable'});
  expect(JSON.stringify(rows)).not.toContain('test-account');
});

it('distinguishes scope, expiry, usage and connection failures',()=>{
  expect(sudariProviderStates(api,{...chat,phase:'permission-required',planUsageEnabled:false})[0]).toMatchObject({auth:'authenticated',plan:'not-granted',reason:'LEGACY_BLOCKED'});
  for(const [phase,reason] of [['reauthentication-required','AUTH_EXPIRED'],['usage-limit','USAGE_LIMIT'],['temporary-error','CONNECTION_ERROR']] as const){
    expect(sudariProviderStates(api,{...chat,phase})[0]).toMatchObject({reason,execution:'unavailable'});
  }
});

it('rejects absent, mismatched and held choices before the existing AI execution path',()=>{
  expect(()=>assertSudariProvider(undefined,api)).toThrow();
  expect(()=>assertSudariProvider('gemini',api)).toThrow(expect.objectContaining({reason:'PROVIDER_CHANGED'}));
  expect(()=>assertSudariProvider('chatgpt',api)).toThrow(expect.objectContaining({reason:'LEGACY_BLOCKED'}));
  expect(()=>assertSudariProvider('openai',api)).not.toThrow();
});

it('enables only the packaged ChatGPT path with a grant and selected account model',()=>{
  expect(sudariProviderStates(api,chat,true)[0]).toMatchObject({auth:'authenticated',plan:'granted',execution:'ready',reason:null});
  expect(sudariProviderStates(api,{...chat,models:[]},true)[0]).toMatchObject({execution:'unavailable',reason:'MODEL_REQUIRED'});
  expect(sudariProviderStates(api,{...chat,planUsageEnabled:false,phase:'permission-required'},true)[0]).toMatchObject({execution:'unavailable',reason:'PLAN_REQUIRED'});
  expect(sudariProviderStates(api,{...chat,phase:'reauthentication-required'},true)[0]).toMatchObject({execution:'unavailable',reason:'AUTH_EXPIRED'});
});
