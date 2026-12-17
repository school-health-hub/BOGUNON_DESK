import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseAccountConfig} from '../../../electron-p0/main/account-network.ts';
import {requirePublicAccount} from '../../electron-p0/verify-release-account.mjs';

export async function checkAccount(app,page,asar,archive){
 const {origin}=JSON.parse(readFileSync('config/production-supabase.json'));
 const config=JSON.parse(asar.extractFile(archive,'account-config.json'));
 requirePublicAccount(config,origin,parseAccountConfig);
 const status=async()=>page.evaluate(async()=> {
   const a=await window.electronWork.account.status();
   return a.ok?{configured:a.data.configured,secure:a.data.secureStorage,state:a.data.status}:null;
 });
 const current=await status();
 assert(current?.configured && current.secure);
 console.log('PASS installed account-config.json matches production variables and Windows secure storage available');
 const guide=page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'});
 const button=(root,name)=>root.getByRole('button',{name,exact:typeof name==='string'});
 await guide.waitFor({timeout:20000});
 for(let i=0;i<2;i++)await button(guide,'다음').click();
 await button(guide,/설정에서 계정 연결하기/).click();
 await button(guide,'다음').click();
 await button(guide,'BOGUNON DESK 시작하기').click();
 const settings=page.getByRole('dialog',{name:'설정',exact:true});
 const connect=button(settings,'Google 계정으로 연결하기');
 await connect.waitFor({timeout:15000});
 await connect.click({timeout:15000});
 const confirm=page.getByRole('dialog',{name:'BOGUNON 계정 연결',exact:true});
 await confirm.waitFor();
 console.log('PASS enabled Google connection button and real review dialog');
 // Observe only a boolean result. Delegate to the genuine OS browser without retaining URLs.
 await app.evaluate(({shell},origin)=>{
   const launch=shell.openExternal.bind(shell);
   shell.openExternal=async (value,options)=>{
     const u=new URL(value),q=u.searchParams;
     if(u.origin!==origin||u.pathname!=='/auth/v1/authorize'||q.get('provider')!=='google'||
       q.get('code_challenge_method')?.toLowerCase()!=='s256'||!q.get('code_challenge')||
       new URL(q.get('redirect_to')).hostname!=='127.0.0.1')throw Error('Unexpected authorization target');
     await launch(value,options);
     globalThis.__authOpened=true;
   };
 },origin);
 await button(confirm,'Google 계정으로 연결하기').click();
 for(let i=0;i<100;i++){
  if(await app.evaluate(()=>globalThis.__authOpened===true))break;
  await page.waitForTimeout(200);
 }
 assert(await app.evaluate(()=>globalThis.__authOpened===true),'browser handoff');
 assert.equal((await status()).state,'signingIn');
 console.log('PASS Google OAuth PKCE loopback and actual OS browser handoff');
 await button(settings,'로그인 취소').click({timeout:10000});
 await connect.click({trial:true,timeout:10000});
 assert.notEqual((await status()).state,'signingIn');
 console.log('PASS cancel and reconnect enabled');
}
