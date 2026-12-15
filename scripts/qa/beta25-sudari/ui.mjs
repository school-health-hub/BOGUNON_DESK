// Real installed Electron + existing validated IPC, synthetic isolated profile only.
import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile} from "node:fs/promises";
import {join,resolve,relative,isAbsolute} from "node:path";
const root=resolve(process.env.RC_PRIVATE,"menu-qa"),profile=join(root,"profile"),id=process.env.FINAL02_TEST_RUN,mode=process.env.FINAL02_PROBE_MODE;
const out=process.env.RC_EVIDENCE,exe=process.env.FINAL02_INSTALL_EXE;
for(const p of [profile,join(root,'appdata'),join(root,'localappdata'),join(root,'temp'),join(profile,'test-runs',id,'user-data','poc-settings')])await mkdir(p,{recursive:true});
const settings=join(profile,'test-runs',id,'user-data','poc-settings');
if(mode==='seed'){
 await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
 await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
}
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
const names=['오늘의 보건업무','통합 캘린더','공문 캡처로 업무 생성','BOGUNON DESK 열기','알림 잠시 끄기','수다리 잠시 숨기기','환경설정','업데이트 확인','프로그램 종료']
const records=[]
const pass=(what,data={})=>{console.log('PASS',what,JSON.stringify(data));records.push({what,data})}
const app=await _electron.launch({executablePath:exe,env,args:['--proxy-server=http://127.0.0.1:9'],chromiumSandbox:true,timeout:60000})
const watchdog=setTimeout(()=>{console.error('Menu QA stalled');process.exit(2)},120000)
watchdog.unref()
const shot=async(w,name)=>w.screenshot({path:join(out,name+'.png')})
let p,page,quit=false
try{
 await expect.poll(()=>app.windows().some(w=>w.url().includes('/palette/index.html')),{timeout:30000}).toBe(true)
 p=app.windows().find(w=>w.url().includes('/palette/index.html'))
 page=app.windows().find(w=>w.url().endsWith('/renderer/index.html'))
 for(const w of [p,page])w.setDefaultTimeout(7000)
 const paths=await app.evaluate(({app})=>['userData','appData','sessionData','temp'].map(k=>app.getPath(k)))
 for(const path of paths){const rel=relative(root,path);if(rel.startsWith('..')||isAbsolute(rel))throw Error('profile escape')}
 const host=await app.browserWindow(page)
 const visible=()=>host.evaluate(w=>w.isVisible())
 const char=p.locator('.sudari-character'),menu=p.locator('.sudari-context-menu')
 const button=(w,name)=>w.getByRole('button',{name,exact:true})

 const open=async()=>{await char.click({button:'right'});await expect(menu).toBeVisible()}
 const action=async i=>{console.log('Checking',names[i]);if(!await menu.isVisible())await open();await button(menu,names[i]).click();await expect(menu).toHaveCount(0)}
 await button(p,'수다리 설정').click()
 await p.getByRole('checkbox',{name:'수다리 사용'}).check()
 await expect.poll(()=>p.evaluate(async()=>(await window.electronSudari.read()).enabled)).toBe(true)
 await expect(char).toBeVisible()
 if(await button(p,'수다리 환경설정 닫기').isVisible())await button(p,'수다리 환경설정 닫기').click()
 await open()
 await expect(menu.locator('button')).toHaveText(names)
 expect(await menu.locator('hr').evaluateAll(a=>a.map(e=>[...e.parentElement.children].filter(c=>c.tagName==='BUTTON'&&(c.compareDocumentPosition(e)&4)).length))).toEqual([4,8])
 const dim=await menu.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,scroll:e.scrollHeight-e.clientHeight,width:innerWidth,height:innerHeight,dpr:devicePixelRatio}})
 console.log('bounds',JSON.stringify(dim))
 expect(dim.x>=0&&dim.y>=0&&dim.x+dim.w<=dim.width&&dim.y+dim.h<=dim.height&&dim.scroll===0).toBe(true)
 await shot(p,'menu');pass('nine ordered shortcuts',dim)
 await p.keyboard.press('Escape')
 await char.click()
 await expect.poll(()=>app.windows().some(w=>w!==p&&w!==page&&w.url().startsWith('data:'))).toBe(true)
 const assistant=app.windows().find(w=>w.url().startsWith('data:'))
 assistant.setDefaultTimeout(6000)
 await expect(assistant.locator('#brief')).toBeVisible()
 await expect(assistant.locator('#generate')).toBeVisible()
 await expect(assistant.locator('#suggestions button').first()).toBeVisible()
 await shot(assistant,'left');await (await app.browserWindow(assistant)).evaluate(w=>w.close())
 pass('left click')
 for(const i of [0,2]){
  await action(i);await expect.poll(visible).toBe(true)
  await expect(page.getByText(i===0?'할 일 관리':'공문으로 업무 만들기',{exact:true}).first()).toBeVisible()
  await shot(page,'tool'+i)
  await host.evaluate(w=>w.close());await expect.poll(visible).toBe(false)
  pass(names[i])
 }
 await action(1);await expect(p.locator('.lc-toolbar').first()).toBeVisible()
 await p.keyboard.press('Escape');await expect(p.locator('.lc-toolbar')).toHaveCount(0);pass(names[1])
 await action(3);await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.webContents.getURL().includes('/palette/index.html')&&w.isVisible()))).toBe(true);pass(names[3])
 await action(4);await button(p,'30분').click()
 await expect.poll(()=>p.evaluate(async()=>(await window.electronSudari.read()).pausedUntil>Date.now())).toBe(true)
 await button(p,'알림 다시 켜기').click();await p.keyboard.press('Escape');pass(names[4])
 await action(5);await button(p,'수다리 다시 표시').click();await expect(char).toBeVisible();pass(names[5])
 await action(6);await button(p,'수다리 환경설정 닫기').click();pass(names[6])
 await button(p,'설정').click();await expect.poll(visible).toBe(true)
 await button(page,'수다리 스킬').click()
 const skills=page.locator('.sudari-skills')
 await expect(skills.locator('article').first()).toBeVisible()
 expect(await skills.textContent()).not.toMatch(/이음오피스|검증 대기|지원 대기|공문 업무 추출/)
 await shot(page,'skills');pass('supported settings only',{count:await skills.locator('article').count()})
 await host.evaluate(w=>w.close());await expect.poll(visible).toBe(false)
 await action(7);await expect(p.locator('.sudari-update-panel')).toBeVisible()
 await shot(p,'update');await button(p.locator('.sudari-update-panel'),'닫기').click();pass(names[7])
 await open()
 const exit=new Promise(resolve=>app.process().once('exit',resolve))
 await button(menu,names[8]).click().catch(e=>{if(!/closed/.test(e.message))throw e})
 expect(await exit).toBe(0);quit=true;pass(names[8])
}catch(e){
 console.error(String(e).slice(0,1100))
 for(const [key,w] of Object.entries({p,page}))if(w&&!w.isClosed()){console.log(key,(await w.locator('body').innerText()).slice(-320));await shot(w,'failure-'+key).catch(()=>{})}
 throw e
}finally{
 await writeFile(join(out,'steps.json'),JSON.stringify(records,null,2))
 if(!quit)await app.close()
}
