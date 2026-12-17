import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';

export async function verify(app,page,asar,archive,mode,result){
 const version='2.0.0-beta.27';
 assert.equal(JSON.parse(asar.extractFile(archive,'package.json')).version,version);
 assert.equal(await app.evaluate(({app})=>app.getVersion()),version);
 assert(!existsSync(result));
 assert(existsSync(result+'.handled'));
 assert(await page.evaluate(async()=> (await window.electronWork.account.status()).data.configured));
 assert.equal(await page.evaluate(async()=> (await window.electronGoogleCalendar.status()).phase),'disconnected');
 await page.waitForTimeout(1500);
 for(const win of app.windows()){
   assert.equal(await win.locator('.sudari-update-panel,.update-card').count(),0,'unexpected update notification');
 }
 console.log('PASS no stale progress, update window or Sudari replay',mode);
 if(mode==='after'){
   const guide=page.getByRole('dialog',{name:'BOGUNON DESK 시작 안내'});
   await guide.waitFor({timeout:15000});
   const click=(root,name)=>root.getByRole('button',{name,exact:typeof name==='string'}).click({timeout:15000});
   await click(guide,'다음');
   await click(guide,/^Workspace/);
   await click(guide,'다음');
   await click(guide,'다음');
   await click(guide,'BOGUNON DESK 시작하기');
   await guide.waitFor({state:'hidden'});
   await click(page,'설정');
   const settings=page.getByRole('dialog',{name:'설정',exact:true});
   await click(settings,'앱 정보');
   await settings.getByText('내부 베타 · 버전 '+version,{exact:true}).waitFor({timeout:10000});
   await settings.getByText('현재 버전 '+version,{exact:true}).waitFor({timeout:10000});
   console.log('PASS installed package, running Electron, About and current version all match',version);
 }
}
