// Development-only Cloud Host. Reuses product factories and production preload; never packaged.
import {app,BrowserWindow,ipcMain,session} from 'electron';
import {mkdir,readFile} from 'node:fs/promises';
import {join,resolve,relative,isAbsolute} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import cp from 'node:child_process';
import {syncBuiltinESMExports} from 'node:module';
import {SkillEngine} from '../../../electron-p0/main/skills/engine';
import {createSkillHandlers} from '../../../electron-p0/main/skills/ipc';
import {LocalTaskStore,createLocalTaskHandlers} from '../../../electron-p0/main/local-tasks';
import {LocalEventStore,createLocalEventHandlers} from '../../../electron-p0/main/local-events';
import {SudariSettings} from '../../../electron-p0/main/sudari-settings';
import {assertSender} from '../../../electron-p0/main/policy';
async function boot(){
const base=resolve('/workspace/scratch/sudari-skills-qa'),root=resolve(process.env.SKILL_QA_ROOT??''),rel=relative(base,root);
if(process.env.SKILL_QA_HOST!=='1'||app.isPackaged||!rel||rel.startsWith('..')||isAbsolute(rel)||app.commandLine.hasSwitch('no-sandbox'))throw Error('Isolated Cloud development Host required');
for(const [key,dir]of [['appData','app-data'],['userData','user-data'],['sessionData','session'],['temp','temp']] as const){await mkdir(join(root,dir),{recursive:true});app.setPath(key,join(root,dir));}
const control={available:true,approve:true,failReads:false,failSaves:false,delayReads:false,network:0,process:0,taskSaves:0,taskErrors:[] as string[]};
const blocked=()=>{control.process++;throw Error('External process forbidden in skills Host');};
for(const key of ['spawn','exec','execFile','fork','spawnSync','execSync','execFileSync'] as const)(cp as any)[key]=blocked;
syncBuiltinESMExports();globalThis.fetch=async()=>{control.network++;throw Error('Network forbidden');};
await app.whenReady();
session.defaultSession.setPermissionRequestHandler((_w,_p,cb)=>cb(false));
session.defaultSession.webRequest.onBeforeRequest((d,cb)=>{const allowed=/^(file:|data:|blob:)/.test(d.url);if(!allowed)control.network++;cb({cancel:!allowed});});
const tasks=new LocalTaskStore(join(root,'user-data','work-data','local-tasks'),async doc=>{control.taskSaves++;if(control.failSaves)throw Error('SYNTHETIC PRIVATE ERROR');const {SettingsStore}=await import('../../../electron-p0/main/settings');await new SettingsStore(join(root,'user-data','work-data','local-tasks'),'tasks.json',v=>v).write(doc);});
const events=new LocalEventStore(join(root,'user-data','work-data','local-events'));
const sudari=new SudariSettings(join(root,'user-data','poc-settings'));
const {document}=await tasks.load();
const day=new Date(Date.now()+9*3600000).toISOString().slice(0,10),yesterday=new Date(Date.parse(day)-86400000).toISOString().slice(0,10);
if(document.revision===0)await tasks.save({...document,tasks:[{id:randomUUID(),title:'합성 오늘 마감 업무',scheduledDate:day,dueDate:day,priority:'high',category:'보고',completed:false,dday:true},{id:randomUUID(),title:'합성 기한 초과 업무',scheduledDate:yesterday,dueDate:yesterday,priority:'normal',category:'교육',completed:false,dday:true},{id:randomUUID(),title:'합성 완료 업무',scheduledDate:day,dueDate:day,priority:'normal',category:'보고',completed:true,completedOn:day,dday:true}]},0);
if((await events.load()).document.revision===0)await events.save({event:{id:randomUUID(),title:'합성 오늘 일정',startDate:day,endDate:day,startTime:null,endTime:null,allDay:true,description:'',location:'',category:'행사'},expectedRevision:0,expectedUpdatedAt:null});
const win=new BrowserWindow({width:1280,height:800,title:'SUDARI Skills · Isolated Electron QA Host',show:true,webPreferences:{preload:resolve('artifacts/sudari-ai-skills/preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
const url=pathToFileURL(resolve('artifacts/sudari-ai-skills/renderer/index.html')).href;
const authorize=(e:any)=>assertSender(e,win.webContents,url);
const engine=new SkillEngine(join(root,'user-data','poc-settings','sudari-skills'),{available:()=>control.available,reviewDraft:async()=>control.approve,loadTasks:async()=>{if(control.failReads)throw Error('SYNTHETIC PRIVATE ERROR');if(control.delayReads)await new Promise(r=>setTimeout(r,150));return tasks.load();},loadEvents:()=>events.load()});
const handlers=createSkillHandlers(engine,authorize);
for(const [name,fn]of Object.entries(handlers))ipcMain.handle('p0:skills:'+name,fn);
for(const [name,fn]of Object.entries(createLocalTaskHandlers(win.webContents,url,tasks)))ipcMain.handle('p2:tasks:'+name,async(e,...a)=>{const r=await fn(e,...a);if(!r.ok)control.taskErrors.push(r.error.code);return r;});
for(const [name,fn]of Object.entries(createLocalEventHandlers(win.webContents,url,events)))ipcMain.handle('p2:events:'+name,fn);
ipcMain.handle('p0:desktop-surface:read',()=>({version:2,mode:'window',profiles:{},dockProfileKey:null}));
ipcMain.handle('p0:windows-startup:read',()=>({supported:false,enabled:false}));
ipcMain.handle('p0:info',()=>({sourceSha:process.env.SKILL_QA_SOURCE,version:'development-only',electron:process.versions.electron}));
await sudari.save({...await sudari.preferences(),enabled:true});
for(const [action,fn]of Object.entries({read:()=>sudari.preferences(),save:(p:any)=>sudari.save(p),claim:(k:any)=>sudari.claim(k,()=>true),status:()=>({version:null,suppressed:false})}))ipcMain.handle('p0:sudari:'+action,(e,...a)=>{authorize(e);return (fn as any)(...a);});
win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
(globalThis as any).__SKILLS_QA__={control,engine,tasks,events,window:win,security:()=>handlers.state({sender:{},senderFrame:{}}),snapshot:async()=>({control,profile:app.getPath('userData'),sandbox:win.webContents.getLastWebPreferences().sandbox,contextIsolation:win.webContents.getLastWebPreferences().contextIsolation,nodeIntegration:win.webContents.getLastWebPreferences().nodeIntegration,taskState:await tasks.load(),skillState:await engine.state(),historyFile:await readFile(join(root,'user-data','poc-settings','sudari-skills','skills.json'),'utf8').catch(()=>''),metrics:app.getAppMetrics().map(m=>({type:m.type,cpu:m.cpu,memory:m.memory}))})};
await win.loadURL(url);
app.on('window-all-closed',()=>app.quit());app.on('before-quit',()=>{void engine.stop();});

}
void boot().catch(()=>{console.error('SKILLS_HOST_BOOT_FAILED');app.exit(1);});
