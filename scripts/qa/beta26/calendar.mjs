import assert from 'node:assert/strict';
import {_electron} from 'playwright';
assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
const app=await _electron.launch({executablePath:process.argv[2],chromiumSandbox:true,timeout:60000});
try {
 const page=await app.firstWindow({timeout:45000});
 await page.waitForFunction(()=>window.electronGoogleCalendar && window.electronWork);
 const info=await page.evaluate(()=>window.electronP0.info());
 assert.equal(info.version,'2.0.0-beta.26');
 assert.equal(info.sourceSha,'5af8b529ad1c6221c792ccb63fd8108e33b8bbad');
 assert(await page.evaluate(async()=> (await window.electronWork.account.status()).data.configured));
 const phase=()=>page.evaluate(async()=> (await window.electronGoogleCalendar.status()).phase);
 assert.equal(await phase(),'disconnected');
 console.log('PASS installed source, account and calendar configured');
 await app.evaluate(({shell})=>{
   const launch=shell.openExternal.bind(shell);
   shell.openExternal=async(value,options)=>{
     const u=new URL(value),q=u.searchParams;
     if(u.origin!=='https://accounts.google.com'||!q.get('scope')?.includes('calendar')||
       q.get('code_challenge_method')!=='S256'||!q.get('state')||
       new URL(q.get('redirect_uri')).hostname!=='127.0.0.1')throw Error('Unexpected authorization target');
     await launch(value,options);
     globalThis.__calendarStarted=true;
   };
 });
 await page.evaluate(()=>{void window.electronGoogleCalendar.connect();});
 for(let i=0;i<100;i++){
   if(await app.evaluate(()=>globalThis.__calendarStarted===true))break;
   await page.waitForTimeout(200);
 }
 assert(await app.evaluate(()=>globalThis.__calendarStarted===true),'Calendar browser handoff');
 assert.equal(await phase(),'connecting');
 await page.evaluate(()=>window.electronGoogleCalendar.cancel());
 for(let i=0;i<40&&await phase()==='connecting';i++)await page.waitForTimeout(150);
 assert.equal(await phase(),'disconnected');
 console.log('PASS installed Google Calendar OAuth browser handoff, PKCE, loopback, cancellation');
} finally { await app.close(); }
