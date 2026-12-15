// Real installed Electron + existing validated IPC, synthetic isolated profile only.
import {_electron,expect} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {extractFile} from '@electron/asar';
const root=resolve(process.env.RC_PRIVATE,'upgrade-qa'),profile=join(root,'profile'),id=process.env.FINAL02_TEST_RUN,mode=process.env.FINAL02_PROBE_MODE,phase=process.env.FINAL02_PHASE;
const out=process.env.RC_EVIDENCE,exe=process.env.FINAL02_INSTALL_EXE;
for(const p of [profile,join(root,'appdata'),join(root,'localappdata'),join(root,'temp'),join(profile,'test-runs',id,'user-data','poc-settings')])await mkdir(p,{recursive:true});
const settings=join(profile,'test-runs',id,'user-data','poc-settings');
if(mode==='seed'){
 await writeFile(join(settings,'onboarding.json'),JSON.stringify({version:1,completed:true}));
 await writeFile(join(settings,'desktop-surface.json'),JSON.stringify({version:2,mode:'window',profiles:{},dockProfileKey:null,boardPlacement:{preset:'shared',target:null,iconSpace:25}}));
}
const env={};for(const k of ['PATH','SystemRoot','WINDIR','COMSPEC','PATHEXT','USERPROFILE','HOMEDRIVE','HOMEPATH','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS'])if(process.env[k])env[k]=process.env[k];
Object.assign(env,{APPDATA:join(root,'appdata'),LOCALAPPDATA:join(root,'localappdata'),TEMP:join(root,'temp'),TMP:join(root,'temp'),RUNNER_TEMP:root,ELECTRON_P0_QA_PROFILE:'1',ELECTRON_P0_QA_ROOT:profile,ELECTRON_P0_TEST_RUN:id,ELECTRON_P0_DEV_URL:'',NODE_ENV:'production'});
import * as X from 'xlsx'
const file=join(settings,'..','work-data','inventory','inventory.json')
await mkdir(join(file,'..'),{recursive:true})
const seed=JSON.stringify({version:1,updatedAt:'2026-01-01T00:00:00.000Z',items:[{itemId:'local1',name:'QA개인밴드',baseUnit:'개',recommendedStock:2}],lots:[],movements:[]})
const resuming=mode==='resume'
if(!resuming)await writeFile(file,seed)
const original=await readFile(file,'utf8')
expect(original).toBe(seed)
console.log('Launching',mode)
const watchdog=setTimeout(()=>{console.error('QA driver did not finish',mode);process.exit(2)},120000)
watchdog.unref()
const app=await _electron.launch({executablePath:exe,env,args:['--proxy-server=http://127.0.0.1:9'],chromiumSandbox:true,timeout:60000})
let page,surface
const trace=[]
const pass=name=>{trace.push(name);console.log('PASS',name)}
try{
 await expect.poll(()=>app.windows().some(w=>w.url().includes('/palette/index.html')),{timeout:30000}).toBe(true)
 surface=app.windows().find(w=>w.url().includes('/palette/index.html'))
 page=app.windows().find(w=>w.url().endsWith('/renderer/index.html'))
 if(!page)throw Error('Workspace missing '+app.windows().map(w=>w.url().split('/').slice(-2).join('/')))
 page.setDefaultTimeout(8000);surface.setDefaultTimeout(8000)
 const paths=await app.evaluate(({app})=>['userData','appData','sessionData','temp'].map(k=>app.getPath(k)))
 for(const p of paths){const rel=relative(root,p);if(rel.startsWith('..')||isAbsolute(rel))throw Error('profile escape')}
 const win=await app.browserWindow(page)
 pass('profile isolated '+mode)
 const visible=()=>win.evaluate(w=>w.isVisible()&&!w.isMinimized())
 const shot=async name=>{console.log('Checking',name);await page.waitForTimeout(450);expect(await visible()).toBe(true);await page.screenshot({path:join(out,name+'.png')});pass(name)}
 const scenario=mode=>app.evaluate(({ipcMain,BrowserWindow},mode)=>{
  const host=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('/renderer/index.html'))
  const stub=(name,call)=>{
   const channel='p2:desktop-workspace:'+name
   ipcMain.removeHandler(channel)
   ipcMain.handle(channel,(e,arg)=>{
    if(e.sender!==host.webContents||e.senderFrame!==host.webContents.mainFrame)throw Error('unexpected sender')
    return call(arg)
   })
  }
  const role=mode==='assistant'?'HEALTH_ASSISTANT':mode==='teacher'?'HEALTH_TEACHER':'SCHOOL_ADMIN'
  let school=mode==='multi'?undefined:'qa'
  const state=()=>({self:{memberships:(mode==='multi'?['qa','qa2']:['qa']).map(school_id=>({school_id,school_name:'검수학교'+school_id,role,status:'active'}))},selected:school,workspace:{phase:school?'approved':'none',context:school?{role,school_id:school,permissions:['inventory.read']}:undefined}})
  stub('status',()=>{if(mode==='error')throw Error('offline');return {configured:true,connected:mode!=='offline',accountStatus:mode==='offline'?'signedOut':'signedIn'}})
  stub('school:state',state)
  stub('activity:selectSchool',()=>({school_id:school,phase:'ready',context:{membership_id:'qa',epoch:1},events:[],tasks:[],notes:[]}))
  stub('instructor:read',()=>({phase:'ready',board:{school,schedule:[]}}))
  stub('school:selectSchool',i=>{school=i.school;return state()})
  stub('inventory:selectSchool',i=>{
   if(!school||i.school!==school)throw Error('scope')
   return {school_id:school,school_name:'검수학교'+school,phase:'ready',success:true,context:{manage:mode!=='assistant',flow:mode!=='closed',role},items:[],locations:[],lots:[],pending:[],movements:[]}
  })
  stub('health:status',()=>({ok:true,value:{available:true,sources:[]}}))
 },mode)
 const button=(p,name)=>p.getByRole('button',{name,exact:true})
 const open=async()=>{
  await button(surface,'업무 도구').click({timeout:12000})
  await button(surface,'물품 관리 열기').click({timeout:6000})
  await expect.poll(visible).toBe(true)
 }
 const close=async()=>{await button(page,'보건 업무로').click({timeout:5000});await expect.poll(visible).toBe(false)}
 const excel=page.getByText('엑셀·CSV 초기 재고 가져오기',{exact:true})
 const stock=page.getByText('현재 재고 엑셀 내보내기',{exact:true})
 if(resuming){
  console.log('Checking school menu')
  await scenario('admin')
  await button(surface,'업무 도구').click({timeout:12000})
  await button(surface,'우리 보건실 열기').click({timeout:6000})
  await expect.poll(visible).toBe(true)
  await page.locator('nav.mint-nav button').filter({hasText:'물품·의약품 관리'}).click({timeout:10000})
  await expect(excel).toBeVisible()
  await shot('relaunch-school-menu')
  await button(page,'개인 물품관리 열기').click()
  await expect(page.getByText('QA개인밴드',{exact:true}).first()).toBeAttached()
  await button(page,'우리 보건실 물품·의약품 관리 열기').click({timeout:5000})
  await expect(excel).toBeVisible()
  await shot('relaunch-return')
  await close()
 }else{
 await scenario('admin');await open()
 await expect(excel).toBeVisible();await shot('admin')
 await excel.click()
 for(const fmt of ['xlsx','xls','csv']){
  const w=X.utils.book_new()
  X.utils.book_append_sheet(w,X.utils.aoa_to_sheet([['물품명','현재 보유 수량'],['QA-'+fmt,2]]),'QA')
  await page.locator('input[aria-label="초기 재고 파일"]').setInputFiles({name:'QA.'+fmt,mimeType:'application/octet-stream',buffer:X.write(w,{type:'buffer',bookType:fmt})})
  await expect(page.locator('.s07 tbody')).toContainText('QA-'+fmt)
  await expect(page.locator('.s07 tbody')).toContainText('등록 가능')
  await expect(button(page,'미리보기 확인 · 일괄 등록')).toBeDisabled()
  await shot(fmt)
 }
 await button(page,'개인 물품관리 열기').click()
 await expect(page.getByText('QA개인밴드',{exact:true}).first()).toBeAttached()
 await shot('local')
 await button(page,'우리 보건실 물품·의약품 관리 열기').click({timeout:5000})
 await expect(excel).toBeVisible();await shot('returned')
 await close();pass('closed')
 for(const mode of ['teacher','assistant','closed','multi','offline','error']){
  await scenario(mode);await open()
  if(mode==='multi')await page.getByLabel('소속 학교',{exact:true}).first().selectOption('qa2',{timeout:5000})
  if(['offline','error'].includes(mode)){
   await expect(button(page,'연결 다시 확인')).toBeVisible()
   if(mode==='error')await expect(page.getByText('계정 연결을 확인하지 못했습니다',{exact:true})).toBeVisible()
   await expect(page.locator('.inventory-local-mode')).toHaveCount(0)
  }else{
   await expect(stock).toBeVisible()
   await expect(excel).toHaveCount(['closed','assistant'].includes(mode)?0:1)
  }
  await shot(mode);await close()
 }
 await scenario('admin');await open();await expect(excel).toBeVisible();await close();pass('reopened')
 }
} catch(e){
 console.error(String(e).slice(0,1200))
 for(const [key,w] of Object.entries({surface,page}))if(w){console.log(key,(await w.locator('body').innerText()).slice(-450));await w.screenshot({path:join(out,key+'.png'),timeout:3000}).catch(()=>{})}
 if(page)await page.getByText('보건 업무로',{exact:true}).first().click({timeout:1500}).catch(()=>{})
 throw e
} finally{
 console.log('Closing host',mode)
 await app.close()
 pass('host closed '+mode)
 expect(await readFile(file,'utf8')).toBe(original)
 await writeFile(join(out,mode+'-steps.json'),JSON.stringify(trace))
}
pass('local unchanged')
