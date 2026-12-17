// Isolated feature host. Uses real production preload, handler, disk store,
// PNG decoder and Rose confirmation. Output picker destination is test-owned.
import {app,BrowserWindow,ipcMain,nativeImage}from'electron';
import{resolve,join}from'node:path';import{mkdirSync}from'node:fs';import{mkdir}from'node:fs/promises';
import{pathToFileURL}from'node:url';
async function main(){
const root=process.cwd(),out=resolve('.omo/evidence/finished-images');
if(process.env.FINISHED_IMAGE_QA!=='1')throw Error('Isolated synthetic QA only');
console.log('Finished QA main entry');
mkdirSync(join(out,'profile'),{recursive:true});app.setPath('userData',join(out,'profile'));
const {FinishedNewsletterStore}=await import(pathToFileURL(join(root,'build/electron-p0-app/main/finished-newsletter.js')).href);
const {createFinishedHandler}=await import(pathToFileURL(join(root,'build/electron-p0-app/main/finished-newsletter-ipc.js')).href);
const {saveGeneratedExport}=await import(pathToFileURL(join(root,'build/electron-p0-app/main/newsletter-export-storage.js')).href);
const {showRoseConfirmation}=await import(pathToFileURL(join(root,'build/electron-p0-app/main/rose-confirmation.js')).href);
const {FINISHED_LABELS}=await import(pathToFileURL(join(root,'build/electron-p0-app/finished-newsletter-protocol.js')).href);
console.log('Finished QA imports loaded, ready=',app.isReady());
await app.whenReady();
console.log('Finished QA app ready');
const win=new BrowserWindow({width:1440,height:1080,show:true,webPreferences:{preload:join(root,'build/electron-p0-app/preload/preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
const url='http://127.0.0.1:5182/scripts/qa/finished-images/';
const store=new FinishedNewsletterStore(join(out,'profile','finished-projects'),async bytes=>{const image=nativeImage.createFromBuffer(bytes);if(image.isEmpty())throw Error('Invalid PNG');return image.getSize();});
await mkdir(join(out,'exports'),{recursive:true});
ipcMain.handle('p2:newsletter:finished',createFinishedHandler(win.webContents,url,store,{
 approve:async page=>showRoseConfirmation(win,{title:'이 이미지의 현재 버전을 승인할까요?',message:FINISHED_LABELS[page]+' · 합성 QA 원본을 검토합니다.',action:'현재 버전 승인'}),
 save:async(selection,files,recheck)=>{await recheck();return saveGeneratedExport(files,selection,selection==='card-pngs'?join(out,'exports'):join(out,'exports',files[0].fileName),async()=>true);},
}));
ipcMain.handle('p2:newsletter:projects:list',async()=>({ok:true,data:[]}));
await win.loadURL(url);
app.on('window-all-closed',()=>app.quit());
}
void main().catch(error=>{console.error(error);app.exit(1);});
