// Dedicated development entry; no production Main, configuration, profile or packaging.
import {app,BrowserWindow,ipcMain} from 'electron';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {AccountVault} from '../../../build/electron-p0-app/main/account-vault.js';
import {AccountService} from '../../../build/electron-p0-app/main/account-service.js';
import {WorkItemsService} from '../../../build/electron-p0-app/main/work-items-service.js';
import {WorkItemsHttp} from '../../../build/electron-p0-app/main/work-items-http.js';
import {registerWorkItems} from '../../../build/electron-p0-app/main/work-items-ipc.js';
import {registerBogunonCalendar} from '../../../build/electron-p0-app/main/bogunon-calendar-ipc.js';
const root=resolve(process.env.DESK17_QA_ROOT??'');
if(process.env.DESK17_QA!=='1'||app.isPackaged||!process.env.RUNNER_TEMP||!root.startsWith(resolve(process.env.RUNNER_TEMP)+'/'+'desk17-'))throw Error('Owned CI-only development profile required');
mkdirSync(root,{recursive:true});app.setPath('userData',root);
async function boot(){
const input=JSON.parse(await readFile(join(root,'input.json'),'utf8'));
for(const value of [input.authOrigin,input.apiOrigin])if(new URL(value).hostname!=='127.0.0.1')throw Error('External QA egress prohibited');
const key=randomBytes(32),cipher={available:true,encrypt:text=>{const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);return Buffer.concat([iv,c.update(text),c.final(),c.getAuthTag()]);},decrypt:bytes=>{const c=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12));c.setAuthTag(bytes.subarray(-16));return Buffer.concat([c.update(bytes.subarray(12,-16)),c.final()]).toString();}};
const vault=new AccountVault(join(root,'account'),cipher);
await vault.write({'sb-127-auth-token':JSON.stringify(input.session)});
const account=new AccountService({vault,config:{origin:input.authOrigin,publishableKey:input.anonKey},fetch,open:async()=>{throw Error('OAuth not used by isolated session seed');}});
const service=new WorkItemsService(account,new WorkItemsHttp({enabled:true,origin:input.apiOrigin},fetch),new AccountVault(join(root,'outbox'),cipher));
const window=new BrowserWindow({width:1100,height:900,webPreferences:{preload:resolve('scripts/qa/desk17/preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
const authorize=event=>{if(event.sender!==window.webContents||event.senderFrame!==window.webContents.mainFrame)throw Error('Unauthorized');};
const dispose=registerWorkItems(service,authorize);
const disposeCalendar=registerBogunonCalendar(account,null,()=>{throw Error('Legacy write forbidden in sync QA');},authorize,()=>[window.webContents],service);
ipcMain.handle('desk17:logout',async event=>{authorize(event);return account.signOut();});
ipcMain.handle('desk17:switch-account',async event=>{authorize(event);account.suspend();await vault.write({'sb-127-auth-token':JSON.stringify(input.otherSession)});return account.refresh();});
await window.loadFile(resolve('build/desk17-qa/index.html'));
app.on('before-quit',()=>{disposeCalendar();dispose();account.dispose();});
}
app.on('window-all-closed',()=>app.quit());
void app.whenReady().then(boot).catch(()=>{console.error('DESK17 development Host initialization failed');app.exit(1);});
