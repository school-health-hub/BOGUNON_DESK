import {app,dialog,ipcMain,type BrowserWindow} from 'electron';
import {join} from 'node:path';
import {FinanceProcess} from './finance-process.js';
import {FinanceService,createFinanceHandlers} from './finance-ipc.js';
import {showRoseConfirmation} from './rose-confirmation.js';
// Standard NSIS/Portable registration retains the existing engine and storage contract.
export function registerFinance(window:BrowserWindow,url:string,userData:string){
  const financeWorker=new FinanceProcess(app.isPackaged?join(process.resourcesPath,'my-finance-cli','my-finance-cli.exe'):join(app.getAppPath(),'../../tools/my-finance-cli/target/debug/my-finance-cli.exe'),join(userData,'work-data','my-finance'));
  const financeService=new FinanceService({worker:financeWorker,protectedRoot:userData,
   pickBackup:async()=>{const r=await dialog.showOpenDialog(window,{title:'MY FINANCE 암호화 백업 선택',properties:['openFile','dontAddToRecent'],filters:[{name:'암호화 백업',extensions:['bgfnbk']}]});return r.canceled?undefined:r.filePaths[0];},
   saveBackup:async()=>{const r=await dialog.showSaveDialog(window,{title:'MY FINANCE 암호화 백업 새 파일 저장',defaultPath:'my-finance.bgfnbk',properties:['dontAddToRecent'],filters:[{name:'암호화 백업',extensions:['bgfnbk']}]});return r.canceled?undefined:r.filePath;},
   reviewRestore:async()=>(await showRoseConfirmation(window,{title:'검사한 암호화 백업을 Electron 금융 저장소에 복원할까요?',message:'기존 Tauri 저장소는 변경하지 않습니다. 현재 상태와 이력이 다시 검사되며 복구 실패 시 원본을 보존합니다.',action:'확인 후 복원'}))});
  const financeHandlers=createFinanceHandlers(window.webContents,url,financeService);
  for(const [action,handler] of Object.entries(financeHandlers))ipcMain.handle(`p2:finance:${action}`,handler);
  window.on('closed',()=>{void financeService.close();});window.webContents.on('will-navigate',()=>{void financeService.close();});window.webContents.on('render-process-gone',()=>{void financeService.close();});
  return financeService;
}
