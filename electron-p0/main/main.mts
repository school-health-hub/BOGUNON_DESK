import {decodePage} from './newsletter-batch.js';
import {createRequire} from 'node:module';
import {SudariAssistantLauncher} from './sudari-assistant.js';
import {WorkExitCoordinator,registerWorkExitHandlers} from './work-exit.js';
import {SkillEngine} from './skills/engine.js';
import {createSkillHandlers} from './skills/ipc.js';
import {SkillOperationRouter,createSkillOperationHandlers} from './skills/operation-bridge.js';
import {documentConsumerForWriterSender,openLowWriter} from './low-writer.js';
import {parseWorkSyncConfig,workSyncRequested,allowedWorkItemsRequest,WorkItemsHttp} from './work-items-http.js';
import {WorkItemsService} from './work-items-service.js';
import {registerWorkItems} from './work-items-ipc.js';
import {systemAllowsSudariNotice} from './sudari-fullscreen.js';
import {SudariSettings} from './sudari-settings.js';
import {FINISHED_LABELS} from '../finished-newsletter-protocol.js';
import {saveGeneratedExport as saveFinishedFiles} from './newsletter-export-storage.js';
import {nativeImage as finishedPngImage} from 'electron';
import {FinishedNewsletterStore} from './finished-newsletter.js';
import {prepareProduction} from './newsletter-production.js';
import {createFinishedHandler} from './finished-newsletter-ipc.js';
import {OfficialCaptureInbox} from './official-capture.js';
import {createOfficialImageHandlers} from './official-images.js';
import {activateExistingInstance,createInstanceActivationQueue} from './existing-instance.js';
import {fillSchoolAddressDefaults} from './school-address-defaults.js';
import {GOOGLE_CALENDAR_ENABLED} from '../calendar-release.js';
import {registerBogunonCalendar} from './bogunon-calendar-ipc.js';
import {allowedBogunonCalendarRequest} from './bogunon-calendar-http.js';
import {createNewsletterAiHandler,NEWSLETTER_AI_ACTIONS,NewsletterAiProjectAuthority} from './newsletter-ai-ipc.js';
import {NewsletterAiCandidateStore} from './newsletter-ai-candidate-store.js';
import {NewsletterAiAssetStorage} from './newsletter-ai-asset-storage.js';
import {createNewsletterAiComposition} from './newsletter-ai-composition.js';
import {NewsletterChatGptAdapter} from './newsletter-chatgpt-adapter.js';
import {NewsletterAiConnectionRouter} from './newsletter-ai-connection-router.js';
import {formatNewsletterAiConsentDetail} from './newsletter-ai-consent.js';
import {createInstructorFiles} from './instructor-files.js';
import {InstructorStampStore} from './instructor-stamp.js';
import {AccountService} from './account-service.js';
import {AccountVault} from './account-vault.js';
import {createAccountHandlers} from './account-ipc.js';
import {parseAccountConfig,allowedAccountRequest} from './account-network.js';
import {registerWorkspaceProduct} from './workspace-product.js';
import {registerWorkspaceWeb} from './workspace-web.js';
import {DesktopHostedRuntime,readDesktopConfig,registerDesktopWorkspace,allowedDesktopRequest} from './workspace-desktop.js';
import {LocalEventStore,createLocalEventHandlers} from './local-events.js';
import {DropSelections,createFileDropHandlers} from './file-drop.js';
import {RecordHelperProcess} from './record-helper-process.js';
import {inspectLocalFolder,WorkFoldersStore} from './work-folders.js';
import {createWorkFolderHandlers} from './work-folders-ipc.js';
import {createRecordHelperHandlers} from './record-helper-ipc.js';
import {createFinderCompatHandlers} from './finder-compat-ipc.js';
import {PurchaseSettingsStore,createPurchaseSettingsHandlers} from './purchase-settings.js';
import {existsSync,realpathSync} from 'node:fs';
import {qaProfilePaths} from './qa-profile.js';
import {tmpdir} from 'node:os';
import {FinderSearchService,createFinderSearchHandlers} from './finder-search.js';
import {EncryptedYoutubeVault} from './finder-vault.js';
import {allowedYoutubeUrl} from './finder-youtube.js';
import {allowedAdminProbeUrl,inspectAdminConnection,createAdminProbeClient} from './admin-connection.js';
import {redactBitmap} from './purchase-ai-images.js';
import {PurchaseAiService,createPurchaseAiHandlers} from './purchase-ai-service.js';
import {ChatGptProcess} from './chatgpt-process.js';
import {loadChatGptNative,readChatGptAddonDigest} from './chatgpt-native.js';
import {ChatGptService,createChatGptHandlers} from './chatgpt-service.js';
import {perceptualHash} from './purchase-image-preview.js';
import {createImageImportHandlers} from './purchase-image-ipc.js';
import {recognizeImage,verifyOcrRuntime} from './purchase-image-ocr.js';
import {SchoolProfileStore,createSchoolHandlers} from './school-profile.js';
import {allowedSchoolUrl} from './school-network.js';
import {AdminStore} from './admin-store.js';
import {SmartLauncherStore} from './smart-launcher-store.js';
import {createAdminHandlers} from './admin-ipc.js';
import {FinanceProcess} from './finance-process.js';
import {FinanceService,createFinanceHandlers} from './finance-ipc.js';
import {AiService,createAiHandlers} from './ai-service.js';
import {EncryptedAiVault} from './ai-vault.js';
import {allowedAiUrl} from './ai-network.js';
import {LocalTaskStore,createLocalTaskHandlers} from './local-tasks.js';
import {createEducationVideoExport} from './education-video-export.js';
import {InventoryQaService,inventoryQaHandler} from './inventory-qa-service.js';
import {INVENTORY_QA_ACTIONS} from '../inventory-qa-protocol.js';
import {createInventoryQaStatusHandler} from './inventory-local-qa.js';
import {OfficialDocumentService,createOfficialDocumentHandlers} from './official-document-files.js';
import {DocumentProcessingService} from './document-engine/service.js';
import {DocumentPathPolicy} from './document-engine/path-policy.js';
import {DocumentGrantStore} from './document-engine/grant-store.js';
import {ProductDocumentAdapter} from './document-engine/product-adapter.js';
import {createProductDocumentHandlers} from './document-engine/product-ipc.js';
import {installedDocuments} from './document-engine/installed.js';
import {documentEngineC1Enabled} from './document-engine/feature-config.js';
import {createSpecialPreview} from './purchase-specialized.js';
import {validateSpecialOutput,specialSummary,specialFileName,type SpecialOutput} from './purchase-specialized-validation.js';
import { purchaseExportFileName } from './purchase-export-validation.js';
import { createPurchaseExportHandler } from './purchase-export.js';
import { ExcelService } from './purchase-excel.js';
import { createExcelHandlers } from './purchase-excel-ipc.js';
import { createPurchaseImportHandlers } from './purchase-import.js';
import { createPurchaseClipboardHandler } from './purchase-clipboard.js';
import { GoogleCalendarVault } from './google-calendar/vault.js';
import { GoogleCalendarService } from './google-calendar/service.js';
import { productOAuthFilename, readGoogleCalendarConfig, readProductOAuthConfig, readQaDesktopClientSecret } from './google-calendar/config.js';
import { createGoogleTransport } from './google-calendar/network.js';
import { registerGoogleCalendarIpc, registerGoogleCalendarPrivacyIpc } from './google-calendar/ipc.js';
import { registerCalendarRead } from './google-calendar/read-ipc.js';
import { GoogleCalendarCache } from './google-calendar/calendar-cache.js';
import { registerCalendarWrite } from './google-calendar/write-ipc.js';
import { app, BrowserWindow, ipcMain, session, Menu, Tray, Notification, nativeImage, screen, dialog, clipboard, ClipboardItem, safeStorage, shell, type IpcMainEvent } from 'electron';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { reconcileInstallResult } from './update-outcome.js';
import { pathToFileURL } from 'node:url';
import { createWindowsStartup } from './windows-startup.js';
import { APP_ID, PRODUCT_NAME, PROFILE_NAME } from '../protocol.js';
import { desktopDefaults, validateDesktop, fitBounds, type DesktopState } from './desktop.js';
import { SettingsStore } from './settings.js';
import { createNewsletterExportHandler, generateInOwnedWindow, callOwnedNewsletter } from './newsletter-export.js';
import {showRoseConfirmation} from './rose-confirmation.js';
import {NewsletterProjects} from './newsletter-projects.js';
import {createProjectHandler,PROJECT_ACTIONS} from './newsletter-project-ipc.js';
import { createNewsletterSaveHandler } from './newsletter-json.js';
import { MemoStore, createMemoHandlers } from './memo-ipc.js';
import {EducationVideoLibraryStore,createEducationVideoHandlers} from './education-video-library.js';
import {InventoryStore,InventoryConflict} from './inventory-store.js';
import { createSampleHandler, SAMPLE_SUMMARY_CHANNEL } from './sample-ipc.js';
import { assertSender, resourceAllowed } from './policy.js';
import {DesktopSurfaceModeStore,parseBoardPlacement,parseWorkspaceWidth} from './desktop-surface-mode.js';
import {OnboardingStore} from './onboarding.js';
import {DesktopSurfaceController} from './desktop-surface-controller.js';
import {readUpdateFeed,UpdateService} from './update-service.js';
import {verifyWindowsUpdateSignature} from './update-signature.js';
import {startVerifiedUpdateInstaller} from './update-installer.js';
import {OnlineHealthRoomService,validateOnlineHealthRoomSettings} from './online-health-room.js';
import type {OnlineHealthRoomSettings} from '../online-health-room-protocol.js';
import {UpdateNotice,UPDATE_CHECK_INTERVAL_MS} from './update-notice.js';
import {PendingDecision} from './pending-decision.js';
import {createPaletteFailureGate} from './desktop-palette.js';
if (app.commandLine.hasSwitch('no-sandbox') || app.commandLine.hasSwitch('disable-web-security')) throw new Error('Unsafe Electron launch flags denied');
app.setName(PRODUCT_NAME);
const testRun = process.env.ELECTRON_P0_TEST_RUN;
if (testRun && !/^[a-f0-9-]{36}$/.test(testRun)) throw new Error('Invalid PoC test run');
const qaPaths=qaProfilePaths({enabled:process.env.ELECTRON_P0_QA_PROFILE,root:process.env.ELECTRON_P0_QA_ROOT,runId:testRun,tempRoot:process.env.RUNNER_TEMP??tmpdir(),defaultAppData:app.getPath('appData'),profileName:PROFILE_NAME});
if(qaPaths.qa){if(realpathSync(qaPaths.root!).toLowerCase()!==qaPaths.root!.toLowerCase())throw Error('QA root must not use a redirected filesystem path');app.setPath('appData',qaPaths.appData);}
const userData=qaPaths.userData;
app.setPath('userData',userData);
app.setPath('sessionData',qaPaths.sessionData);
app.setAppUserModelId(APP_ID);
const store = new SettingsStore(join(userData,'poc-settings'));
const purchaseSettingsStore=new PurchaseSettingsStore(join(userData,'work-data','purchase-settings'));
const eventStore=new LocalEventStore(join(userData,'work-data','local-events'));
const taskStore=new LocalTaskStore(join(userData,'work-data','local-tasks'));
const memoStore=new MemoStore(join(userData,'work-data','quick-memo'));
const workFoldersStore=new WorkFoldersStore(join(userData,'work-data','work-folders'));
const educationVideoStore=new EducationVideoLibraryStore(join(userData,'work-data','education-video'));
const schoolStore=new SchoolProfileStore(join(userData,'work-data','school-profile'),undefined,(school,guard)=>fillSchoolAddressDefaults(adminStore,school,guard));
const adminStore=new AdminStore(join(userData,'work-data','school-admin'));
const smartLauncherStore=new SmartLauncherStore(join(userData,'work-data','smart-launcher'));
const inventoryStore=new InventoryStore(join(userData,'work-data','inventory'));
let quitting = false;
if (!app.requestSingleInstanceLock()) app.quit();
else {
  const instanceActivation=createInstanceActivationQueue(()=>console.error('Existing instance surface could not be restored'));
  app.on('second-instance',()=>instanceActivation.request());
  void app.whenReady().then(async()=>{
  const desktopStore=new SettingsStore<DesktopState>(join(userData,'poc-settings'),'desktop.json',validateDesktop);
  const desktopSurfaceStore=new DesktopSurfaceModeStore(join(userData,'poc-settings'));
  const sudari=new SudariSettings(join(userData,'poc-settings'));
  const onboardingStore=new OnboardingStore(join(userData,'poc-settings'));
  const hadUserData=existsSync(join(userData,'poc-settings','layout.json'))||existsSync(join(userData,'poc-settings','desktop.json'))||existsSync(join(userData,'poc-settings','desktop-surface.json'))||existsSync(join(userData,'work-data'));
  const savedOnboarding=await onboardingStore.read();
  // Legacy UUID E2E profiles predate the guide; explicit QA profiles exercise first-run UX.
  let onboardingComplete=savedOnboarding?.completed??(hadUserData||Boolean(testRun&&!qaPaths.qa));
  if(!savedOnboarding)await onboardingStore.write(onboardingComplete);
  let desktop=await desktopStore.read().catch(()=>null)??desktopDefaults();
  let tray:Tray|null=null;
  let timer:ReturnType<typeof setTimeout>|undefined;
  const renderer = join(app.getAppPath(),'renderer');
  const dev = process.env.ELECTRON_P0_DEV_URL || undefined;
  if (dev && (app.isPackaged || dev !== 'http://127.0.0.1:5174/')) throw new Error('Invalid PoC dev URL');
  const url = dev ?? pathToFileURL(join(renderer,'index.html')).href;
  const isolated = session.fromPartition('persist:electron-p0');
  isolated.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  isolated.setPermissionCheckHandler(()=>false);
  isolated.on('will-download',event=>event.preventDefault());
  isolated.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!resourceAllowed(details.url,renderer,dev ? new URL(dev).origin : undefined)}));
  const window = new BrowserWindow({ title:PRODUCT_NAME,icon:join(app.getAppPath(),'app-icon.png'),...fitBounds(desktop.bounds,screen.getAllDisplays().map(d=>d.workArea)),show:false,
    webPreferences:{ preload:join(app.getAppPath(),'preload','preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,webviewTag:false,session:isolated,webSecurity:true } });
  const quitConsent=new WorkExitCoordinator();
  quitConsent.register(window,url,'workspace');
  registerWorkExitHandlers(ipcMain,quitConsent);
  const onlineHealthRoomStore=new SettingsStore<OnlineHealthRoomSettings>(join(userData,'poc-settings'),'online-health-room.json',validateOnlineHealthRoomSettings,4096);
  const onlineHealthRoom=new OnlineHealthRoomService(onlineHealthRoomStore,target=>shell.openExternal(target,{activate:true}));
  const desktopSurface=new DesktopSurfaceController({renderer,dev,workspace:window,registerWorkWindow:(workWindow,workUrl)=>quitConsent.register(workWindow,workUrl,'palette'),layout:store,mode:desktopSurfaceStore,events:eventStore,tasks:taskStore,memo:memoStore,onlineHealthRoom,
    // Same BOGUNON web origin as the existing Tauri launcher.
    openBogunon:async()=>{await shell.openExternal('https://bogunon.vercel.app',{activate:true});return true;},
    readPrimaryWorkFolderName:async()=>{
      try{return (await workFoldersStore.load()).document.favorites[0]?.name;}
      catch{return undefined;}
    },
    openWorkFolder:async fresh=>{
      try{
        const {document}=await workFoldersStore.load();
        const folder=document.favorites[0];
        if(!folder)return 'unconfigured';
        const target=await inspectLocalFolder(folder.path);
        fresh();
        return await shell.openPath(target)?'unavailable':'opened';
      }catch{return 'unavailable';}
    },
    failureGate:createPaletteFailureGate({qa:qaPaths.qa,value:process.env.ELECTRON_P0_QA_FAIL_PALETTE}),onboardingComplete:()=>onboardingComplete,quitting:()=>quitting||quitConsent.id!==null});
  const updateFeed=await readUpdateFeed(join(app.getAppPath(),'update-config.json'));
  const updateUrl=dev?`${dev}update/index.html`:pathToFileURL(join(renderer,'update','index.html')).href;
  let updateWindow:BrowserWindow|null=null;
  let activeNotification:Notification|null=null;
  const updateSession=session.fromPartition('persist:electron-p0-update');
  updateSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  updateSession.setPermissionCheckHandler(()=>false);
  updateSession.on('will-download',event=>event.preventDefault());
  updateSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!resourceAllowed(details.url,renderer,dev?new URL(dev).origin:undefined)}));
  const updateConsent=new PendingDecision();
  let cancelAiSafety:()=>void=()=>{};
  ipcMain.on('p0:quit:newsletter-pending',(event,pending:unknown,...args:unknown[])=>{
    try {
      assertSender(event,window.webContents,url);
      if(typeof pending!=='boolean'||args.length)throw Error('Invalid pending report');
    } catch { /* Ignore reports from outside the workspace. */ }
  });
  const startup=createWindowsStartup(app,app.getPath('exe'),APP_ID,
    process.platform==='win32'&&app.isPackaged&&!qaPaths.qa&&!testRun&&!process.env.PORTABLE_EXECUTABLE_FILE);
  ipcMain.handle('p0:windows-startup:read',(event,...args:unknown[])=>{
    assertSender(event,window.webContents,url);
    if(args.length)throw Error('Invalid startup request');
    return startup.read();
  });
  ipcMain.handle('p0:windows-startup:set',(event,enabled:unknown,...args:unknown[])=>{
    assertSender(event,window.webContents,url);
    if(quitting||typeof enabled!=='boolean'||args.length)throw Error('Invalid startup request');
    return startup.set(enabled);
  });
  let finishedNewsletters:FinishedNewsletterStore|undefined;
  let installingRequest=false;
  let approvedInstallOwner:BrowserWindow|null=null;
  let requestedInstallOwner:BrowserWindow|null=null;
  let confirmationOwner:BrowserWindow|null=null;
  let presentation=0;
  const installResultPath=join(userData,'update-downloads','last-install-result.txt');
  const previousUpdateOutcome=await reconcileInstallResult(installResultPath,app.getVersion());
  const routeUpdate=async(focus:boolean)=>{
    if(quitting)return false;
    const preferences=await sudari.preferences().catch(()=>null);
    if(quitting)return false;
    if(preferences?.enabled&&!preferences.hidden&&desktopSurface.sudariUpdateWindow()){
      if(focus){
        await desktopSurface.restorePaletteVisibility();
        presentation++;
        desktopSurface.notifySudariStatus();
      }
      return true;
    }
    openUpdate(focus);
    return false;
  };
  const protectWorkWindows=async()=>{
    if(finishedNewsletters?.pending)return false;
    cancelAiSafety();
    const approved=await quitConsent.request();
    if(approved&&finishedNewsletters?.pending){quitConsent.cancel();return false;}
    return approved&&quitConsent.canCommit();
  };
  const updateBounds=()=>{
    const display=screen.getAllDisplays().find(item=>item.id===desktopSurface.dockDisplayId())??screen.getDisplayMatching(window.getBounds());
    const area=display.workArea;
    const insetX=area.width>=400?16:0,insetY=area.height>=500?88:0;
    const width=Math.min(376,area.width-2*insetX),height=Math.min(420,area.height-insetY);
    return {width,height,x:area.x+area.width-width-insetX,y:area.y+area.height-height-insetY};
  };
  const openUpdate=(focus=true)=>{
    if(quitting)return;
    if(updateWindow&&!updateWindow.isDestroyed()){
      if(focus){updateWindow.setBounds(updateBounds());updateWindow.show();updateWindow.focus();}
      return;
    }
    updateWindow=new BrowserWindow({title:'BOGUNON DESK 업데이트',icon:join(app.getAppPath(),'app-icon.png'),...updateBounds(),frame:false,skipTaskbar:true,resizable:false,maximizable:false,show:false,webPreferences:{preload:join(app.getAppPath(),'preload','update-preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,webviewTag:false,session:updateSession,webSecurity:true}});
    const current=updateWindow;
    const reflow=()=>{if(!current.isDestroyed())current.setBounds(updateBounds());};
    screen.on('display-added',reflow);screen.on('display-removed',reflow);screen.on('display-metrics-changed',reflow);
    current.on('closed',()=>{
      screen.removeListener('display-added',reflow);screen.removeListener('display-removed',reflow);screen.removeListener('display-metrics-changed',reflow);
      if(updateWindow===current){if(confirmationOwner===current)updateConsent.cancel();if(!requestedInstallOwner&&!approvedInstallOwner)quitConsent.cancel();updateWindow=null;}
    });
    current.webContents.on('render-process-gone',()=>{if(updateWindow===current){if(confirmationOwner===current)updateConsent.cancel();if(!requestedInstallOwner&&!approvedInstallOwner)quitConsent.cancel();}});
    current.webContents.setWindowOpenHandler(()=>({action:'deny'}));current.webContents.on('will-navigate',event=>event.preventDefault());
    void current.loadURL(updateUrl).then(()=>{if(!current.isDestroyed()){if(focus)current.show();else current.showInactive();}}).catch(()=>{if(!current.isDestroyed())current.close();});
  };
  let updates:UpdateService;
  let refreshUpdateMenu=()=>{};
  let menuPhase='idle';
  let lastSudariProgress:number|undefined;
  const notice=new UpdateNotice(join(userData,'update-downloads','last-notified.json'),async version=>{
    if(process.platform==='win32'&&await routeUpdate(false))return true;
    if(process.platform!=='win32'||!Notification.isSupported())return false;
    try{const notification=new Notification({id:`bogunon-update-${version}`,title:'BOGUNON DESK 업데이트',body:`새로운 버전 ${version}이 준비됐어요. 클릭하면 업데이트 카드를 열 수 있습니다.`,icon:nativeImage.createFromPath(join(app.getAppPath(),'app-icon.png'))});
      notification.on('click',()=>{void routeUpdate(true).catch(()=>{});});
      activeNotification=notification;
      return new Promise<boolean>(resolve=>{
        const finish=(shown:boolean)=>{clearTimeout(timeout);notification.removeListener('show',onShow);notification.removeListener('failed',onFailed);if(!shown)activeNotification=null;resolve(shown);};
        const onShow=()=>finish(true),onFailed=()=>finish(false);
        const timeout=setTimeout(()=>finish(false),5000);
        notification.once('show',onShow);notification.once('failed',onFailed);try{notification.show();}catch{finish(false);}
      });
    }catch{return false;}
  });
  await notice.load();
  updates=new UpdateService({currentVersion:app.getVersion(),feed:updateFeed,cacheDir:join(userData,'update-downloads'),enabled:app.isPackaged&&process.platform==='win32'&&!process.env.PORTABLE_EXECUTABLE_FILE,emit:state=>{
    if(!window.isDestroyed())window.webContents.send('p0:update:state',state);
    if(updateWindow&&!updateWindow.isDestroyed())updateWindow.webContents.send('p0:update:state',{...state,outcome:previousUpdateOutcome});
    if(state.phase!=='downloading'||menuPhase!=='downloading'||state.progress!==lastSudariProgress)
      desktopSurface.sudariUpdateWindow()?.webContents.send('p0:sudari:update-changed');
    lastSudariProgress=state.progress;
    if(menuPhase!==state.phase){menuPhase=state.phase;refreshUpdateMenu();}
    void notice.observe(state).catch(()=>{});
  },verifySignature:verifyWindowsUpdateSignature,confirmClose:async()=>{
    if(quitting||quitConsent.id)return false;
    if(!requestedInstallOwner)openUpdate();
    const owner=requestedInstallOwner??updateWindow;
    if(!owner||owner.isDestroyed())return false;
    confirmationOwner=owner;
    const cancel=()=>updateConsent.cancel();
    owner.once('closed',cancel);
    owner.webContents.once('render-process-gone',cancel);
    const sudariOwner=owner!==updateWindow;
    const contents=owner.webContents;
    const notify=(id?:string)=>sudariOwner
      ?contents.send('p0:sudari:update-changed')
      :contents.send('p0:update:state',{...updates.status(),confirmationId:id});
    const surfaceWatch=sudariOwner?setInterval(()=>{
      if(owner.isDestroyed()||!owner.isVisible()||desktopSurface.sudariUpdateWindow()!==owner)cancel();
    },250):undefined;
    let approved=false;
    try{approved=await updateConsent.request(notify);}
    finally{
      clearInterval(surfaceWatch);
      owner.removeListener('closed',cancel);
      contents.removeListener('render-process-gone',cancel);
      confirmationOwner=null;
    }
    if(owner.isDestroyed()||quitting)return false;
    notify();
    if(!approved)return false;
    if(!await protectWorkWindows()||owner.isDestroyed()||quitting){quitConsent.cancel();return false;}
    // Prevent new edits while the verified installer is rechecked and armed.
    // Every approved business window is reserved by the shared exit lease.
    approvedInstallOwner=owner;
    return true;
  },launchInstaller:async(path,manifest)=>{if(!approvedInstallOwner||approvedInstallOwner.isDestroyed()||quitting||!quitConsent.canCommit())throw Error('Update consent window unavailable');approvedInstallOwner.setEnabled(false);if(!quitConsent.seal())throw Error('Work exit approval expired');await startVerifiedUpdateInstaller({installerPath:path,applicationPath:app.getPath('exe'),resultPath:installResultPath,parentPid:process.pid,currentVersion:app.getVersion(),nextVersion:manifest.version,size:manifest.size,sha256:manifest.sha256});quit();}});
  const requestInstall=(owner:BrowserWindow|null)=>{
    if(quitting||quitConsent.id||installingRequest)return updates.status();
    installingRequest=true;
    requestedInstallOwner=owner;
    cancelAiSafety();
    return updates.install().finally(()=>{
      installingRequest=false;
      requestedInstallOwner=null;
      const owner=approvedInstallOwner;
      approvedInstallOwner=null;
      if(!quitting){quitConsent.cancel();if(owner&&!owner.isDestroyed())owner.setEnabled(true);}
    });
  };
  for(const action of ['status','check','download','cancel','install'] as const){
    ipcMain.handle(`p0:update:${action}`,(event,...args:unknown[])=>{
      if(event.sender===window.webContents)assertSender(event,window.webContents,url);
      else if(updateWindow&&!updateWindow.isDestroyed())assertSender(event,updateWindow.webContents,updateUrl);
      else throw new Error('Update IPC caller denied');
      if(args.length)throw new Error('Invalid update request');
      if(action==='status'&&event.sender===updateWindow?.webContents)
        return {...updates.status(),confirmationId:confirmationOwner===updateWindow?updateConsent.id:undefined,outcome:previousUpdateOutcome};
      return action==='install'?requestInstall(null):updates[action]();
    });
  }
  ipcMain.handle('p0:update:release-details',(event,...args:unknown[])=>{
    if(quitting||!updateWindow||updateWindow.isDestroyed()||args.length)throw Error('Update details unavailable');
    assertSender(event,updateWindow.webContents,updateUrl);
    const target=updates.releaseDetailsUrl();
    if(!target)throw Error('Verified release details unavailable');
    return shell.openExternal(target,{activate:true});
  });
  ipcMain.handle('p0:update:confirm-install',(event,...args:unknown[])=>{
    if(!updateWindow||updateWindow.isDestroyed())throw Error('Update confirmation window unavailable');
    assertSender(event,updateWindow.webContents,updateUrl);
    if(confirmationOwner!==updateWindow||args.length!==2||!updateConsent.answer(args[0],args[1]))throw Error('Invalid or expired installation response');
  });
  ipcMain.on('p0:update:dismiss',event=>{if(updateWindow&&!updateWindow.isDestroyed()){assertSender(event,updateWindow.webContents,updateUrl);updateWindow.close();}});
  app.on('will-quit',()=>updates.cancel());
  // The canonical WEB owns production sessions, entitlements and all school writes.
  // Never activate the legacy direct-RPC runtime with a packaged deployment file.
  const workspaceWeb=registerWorkspaceWeb(ipcMain,window.webContents,url,target=>shell.openExternal(target,{activate:true}));
  const disposeWorkspaceWeb=()=>workspaceWeb.dispose();
  window.on('closed',disposeWorkspaceWeb);window.webContents.on('will-navigate',disposeWorkspaceWeb);window.webContents.on('render-process-gone',disposeWorkspaceWeb);app.on('will-quit',disposeWorkspaceWeb);
  // Optional QA provider remains OUTSIDE the product app; only existing isolated gates load it.
  const workspaceProduct=await registerWorkspaceProduct(ipcMain,window.webContents,url,{packaged:app.isPackaged,isolated:qaPaths.qa,mode:process.env.SCHOOL_WORKSPACE_MODE,nodeEnv:process.env.NODE_ENV,runId:testRun,h1OptIn:process.env.SCHOOL_H1_OPT_IN==='isolated-h1'},async()=>{
    const moduleUrl=pathToFileURL(join(app.getAppPath(),'..',process.env.SCHOOL_WORKSPACE_MODE==='hosted-test'?'school-h1-qa':'school05-qa','provider.mjs')).href;
    const provider=await import(moduleUrl);
    return provider.createRuntime({safeStorage,profileDirectory:userData});
  });
  let desktopRuntime:DesktopHostedRuntime|undefined;
  const instructorFiles=createInstructorFiles(window.webContents,url,{
    authorize:school=>desktopRuntime?.config.enabled?desktopRuntime.authorizeInstructor(school):workspaceProduct.authorizeInstructor(school),
    board:async(school,month,budgetPeriodId)=>await (desktopRuntime?.config.enabled?desktopRuntime.instructorBoard(school,month,budgetPeriodId):workspaceProduct.instructorBoard(school,month,budgetPeriodId)) as {phase:string;board?:{version:number;instructor:{id:string}|null;logs:unknown[]}},
    stamp:new InstructorStampStore(join(userData,'work-data','instructor-private'),{available:process.platform==='win32'&&safeStorage.isEncryptionAvailable(),encrypt:s=>safeStorage.encryptString(s),decrypt:b=>safeStorage.decryptString(b)}),protectedRoot:userData,
    pick:async kind=>{const r=await dialog.showOpenDialog(window,{title:kind==='stamp'?'개인 도장 선택 · 로컬 보관':'근무기록 XLSX 선택',filters:kind==='stamp'?[{name:'도장 PNG/JPEG',extensions:['png','jpg','jpeg']}]:[{name:'근무기록',extensions:['xlsx']}],properties:['openFile','dontAddToRecent']});return r.canceled?undefined:r.filePaths[0];},
    save:async month=>{const r=await dialog.showSaveDialog(window,{title:'지급명세서 Excel 저장',defaultPath:`학교보건지원강사 ${month.replace('-','년 ')}월 지급명세서.xlsx`,filters:[{name:'Excel',extensions:['xlsx']}],properties:['dontAddToRecent']});return r.canceled?undefined:r.filePath;},
    confirm:async message=>(await showRoseConfirmation(window,{title:message,message:'',action:'확인'})),
    decode:bytes=>{const image=nativeImage.createFromBuffer(bytes);if(image.isEmpty())throw Error('image');return image.toPNG();},
    print:()=>new Promise<boolean>((resolve,reject)=>window.webContents.print({silent:false,printBackground:true},(success,reason)=>success?resolve(true):reason?.toLowerCase().includes('cancel')?resolve(false):reject(Error('print_failed')))),
  });
  for(const[action,handler]of Object.entries(instructorFiles.handlers))ipcMain.handle('p2:instructor-files:'+action,handler);
  window.on('closed',()=>instructorFiles.dispose());window.webContents.on('will-navigate',()=>instructorFiles.dispose());window.webContents.on('render-process-gone',()=>instructorFiles.dispose());
  const disposeWorkspace=()=>{void workspaceProduct.dispose().catch(()=>undefined);};
  window.on('closed',disposeWorkspace);window.webContents.on('will-navigate',disposeWorkspace);window.webContents.on('render-process-gone',disposeWorkspace);app.on('will-quit',disposeWorkspace);
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-navigate',event=>event.preventDefault());
  window.webContents.on('will-redirect',event=>event.preventDefault());
  window.webContents.on('will-attach-webview',event=>event.preventDefault());
  // API-only ephemeral network session, separate from the closed renderer session.
  // Public NEIS school metadata only. No BOGUNON auth or renderer network access.
  const schoolSession=session.fromPartition('neis-school-egress');
  schoolSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  schoolSession.setPermissionCheckHandler(()=>false);
  schoolSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!allowedSchoolUrl(details.url)}));
  const schoolHandlers=createSchoolHandlers(window.webContents,url,{store:schoolStore,fetch:(target,init)=>schoolSession.fetch(target,init)});
  for(const [action,handler] of Object.entries(schoolHandlers))if(action!=='dispose'&&action!=='flush')ipcMain.handle(`p2:school:${action}`,handler);
  window.on('closed',schoolHandlers.dispose);window.webContents.on('will-navigate',schoolHandlers.dispose);window.webContents.on('render-process-gone',schoolHandlers.dispose);app.on('will-quit',schoolHandlers.dispose);
  const accountConfig=parseAccountConfig(await readFile(join(app.getAppPath(),'account-config.json'),'utf8').then(JSON.parse).catch(()=>null));
  const accountSession=session.fromPartition('bogunon-account-egress');
  accountSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));accountSession.setPermissionCheckHandler(()=>false);accountSession.on('will-download',event=>event.preventDefault());accountSession.allowNTLMCredentialsForDomains('');
  accountSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!accountConfig||!allowedAccountRequest(details.url,details.method,accountConfig.origin)}));
  const accountService=new AccountService({config:accountConfig,vault:new AccountVault(join(userData,'work-data','bogunon-account'),{available:process.platform==='win32'&&safeStorage.isEncryptionAvailable(),encrypt:text=>safeStorage.encryptString(text),decrypt:bytes=>safeStorage.decryptString(bytes)}),fetch:(input,init)=>accountSession.fetch(input instanceof URL?input.href:input,init),open:target=>shell.openExternal(target,{activate:true})});
  const desktopConfig=await readDesktopConfig(app.getAppPath());
  const workspaceSession=session.fromPartition('bogunon-workspace-desktop-egress');
  workspaceSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));workspaceSession.setPermissionCheckHandler(()=>false);
  workspaceSession.on('will-download',event=>event.preventDefault());workspaceSession.allowNTLMCredentialsForDomains('');
  workspaceSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!desktopConfig.enabled||!allowedDesktopRequest(details.url,details.method)}));
  desktopRuntime=new DesktopHostedRuntime(accountService,desktopConfig,(input,init)=>workspaceSession.fetch(input instanceof URL?input.href:input,init));
  const desktopOwner=registerDesktopWorkspace(ipcMain,window.webContents,url,desktopRuntime);
  const disposeDesktop=()=>{void desktopOwner.dispose();};
  window.on('closed',disposeDesktop);window.webContents.on('will-navigate',disposeDesktop);window.webContents.on('render-process-gone',disposeDesktop);app.on('will-quit',disposeDesktop);
  let accountReviewPending=false;
  const reviewAccount=async(kind:import('../account-protocol.js').AccountReview['kind'],message:string,detail:string):Promise<boolean>=>{
    if(accountReviewPending||window.webContents.isDestroyed())return false;
    accountReviewPending=true;
    const id=randomUUID();
    return new Promise<boolean>(resolve=>{
      const finish=(accepted:boolean)=>{clearTimeout(timer);ipcMain.removeListener('p2:account:review-response',answer);window.webContents.removeListener('destroyed',destroyed);accountReviewPending=false;resolve(accepted);};
      const answer=(event:IpcMainEvent,input:unknown)=>{try{assertSender(event,window.webContents,url);}catch{return;}if(!input||typeof input!=='object'||Array.isArray(input))return;const value=input as Record<string,unknown>;if(value.id!==id||typeof value.accepted!=='boolean')return;finish(value.accepted);};
      const destroyed=()=>finish(false);
      const timer=setTimeout(()=>finish(false),120_000);
      ipcMain.on('p2:account:review-response',answer);window.webContents.once('destroyed',destroyed);
      window.webContents.send('p2:account:review',{id,kind,message,detail});
    });
  };
  const accountHandlers=createAccountHandlers(window.webContents,url,accountService,schoolStore,reviewAccount);
  const authorizeCalendarSender = (event: Parameters<typeof assertSender>[0]) => {
    if (event.sender === window.webContents) assertSender(event, window.webContents, url);
    else desktopSurface.assertPaletteSender(event);
  };
  let skillOperationRouter:SkillOperationRouter|undefined;
  const skillEngine=new SkillEngine(join(userData,'poc-settings','sudari-skills'),{
   loadTasks:()=>taskStore.load(),loadEvents:()=>eventStore.load(),available:()=>!quitting&&!installingRequest&&!quitConsent.id&&!updateConsent.id,
   confirmOperationCancel:owner=>skillOperationRouter?.cancelOwner(owner)??Promise.resolve(true),
   reviewDraft:async owner=>{const parent=BrowserWindow.fromWebContents(owner as Electron.WebContents);return !!parent&&await showRoseConfirmation(parent,{title:'업무 등록 도움',message:'초안을 기존 할 일 추가 창으로 전달합니다. 실제 저장은 등록창에서 확인합니다.',action:'등록창 열기'});}
  });
  for(const [action,handler] of Object.entries(createSkillHandlers(skillEngine,authorizeCalendarSender)))ipcMain.handle(`p0:skills:${action}`,handler);
  const calendarWindows=()=>BrowserWindow.getAllWindows().flatMap(candidate=>{
      try{authorizeCalendarSender({sender:candidate.webContents,senderFrame:candidate.webContents.mainFrame} as Parameters<typeof assertSender>[0]);return [candidate.webContents];}catch{return [];}
    });
  const workSyncInput:unknown=await readFile(join(app.getAppPath(),'desk17-sync-config.json'),'utf8').then(JSON.parse).catch(error=>(error as NodeJS.ErrnoException).code==='ENOENT'?null:{enabled:true});
  const workSyncConfig=parseWorkSyncConfig(workSyncInput),syncRequested=workSyncRequested(workSyncInput);
  let workItems:WorkItemsService|null=null;
  if(workSyncConfig){
    const syncSession=session.fromPartition('bogunon-work-items-egress');
    syncSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
    syncSession.setPermissionCheckHandler(()=>false);
    syncSession.on('will-download',event=>event.preventDefault());
    syncSession.allowNTLMCredentialsForDomains('');
    syncSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!allowedWorkItemsRequest(details.url,details.method,workSyncConfig.origin)}));
    const queueCipher={available:process.platform==='win32'&&safeStorage.isEncryptionAvailable(),encrypt:(value:string)=>safeStorage.encryptString(value),decrypt:(value:Buffer)=>safeStorage.decryptString(value)};
    workItems=new WorkItemsService(accountService,new WorkItemsHttp(workSyncConfig,(input,init)=>syncSession.fetch(input instanceof URL?input.href:input,init)),new AccountVault(join(userData,'work-data','desk17-outbox'),queueCipher),()=>{for(const contents of calendarWindows())if(!contents.isDestroyed())contents.send('p2:bogunon-calendar:data-changed');});
  }
  const unregisterWorkItems=registerWorkItems(workItems,authorizeCalendarSender);
  const bogunonCalendarSession=session.fromPartition('bogunon-calendar-egress');
  bogunonCalendarSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  bogunonCalendarSession.setPermissionCheckHandler(()=>false);
  bogunonCalendarSession.on('will-download',event=>event.preventDefault());
  bogunonCalendarSession.allowNTLMCredentialsForDomains('');
  bogunonCalendarSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!accountConfig||syncRequested&&details.method!=='GET'||!allowedBogunonCalendarRequest(details.url,details.method,accountConfig.origin)}));
  const unregisterBogunonCalendar=registerBogunonCalendar(accountService,accountConfig,
    (input,init)=>bogunonCalendarSession.fetch(input instanceof URL?input.href:input,init),authorizeCalendarSender,
    calendarWindows,workItems,syncRequested);
  // Keep Calendar activation and teardown independent of the BOGUNON account.
  const activateGoogleCalendar = async () => {
  const googleCalendarCipher = {
    available: process.platform === 'win32' && safeStorage.isEncryptionAvailable(),
    encrypt: (value: string) => safeStorage.encryptString(value),
    decrypt: (value: Buffer) => safeStorage.decryptString(value),
  };
  const googleCalendarVault = new GoogleCalendarVault(userData, googleCalendarCipher);
  const googleCache = new GoogleCalendarCache(userData, googleCalendarCipher);
  const googleProductConfig = app.isPackaged
    ? await readProductOAuthConfig(join(app.getAppPath(), productOAuthFilename)) : undefined;
  const googleConfig = app.isPackaged ? googleProductConfig
    : qaPaths.qa ? await readGoogleCalendarConfig(app.getAppPath()) : undefined;
  const googleQaClientFile = qaPaths.qa && !app.isPackaged ? process.env.ELECTRON_P0_GOOGLE_QA_CLIENT_FILE : undefined;
  const googleQaClientSecret = googleConfig && googleQaClientFile
    ? await readQaDesktopClientSecret(googleQaClientFile, googleConfig.clientId) : undefined;
  const googlePorts = googleConfig && googleCalendarCipher.available && (!googleQaClientFile || googleQaClientSecret) ? {
    clientId: googleConfig.clientId,
    requireClientBinding: app.isPackaged,
    transport: createGoogleTransport(fetch, googleConfig.clientId, googleProductConfig?.clientSecret ?? googleQaClientSecret),
    openBrowser: async (target: string) => {
      const authorization = new URL(target);
      if (authorization.origin !== 'https://accounts.google.com' ||
          authorization.pathname !== '/o/oauth2/v2/auth' || authorization.username ||
          authorization.password || authorization.hash) throw new Error('Invalid Google authorization destination');
      await shell.openExternal(authorization.href);
    },
  } : undefined;
  const googleCalendar = new GoogleCalendarService(googleCalendarVault, googlePorts, id => googleCache.remove(id));
  const unregisterGoogleCalendar = registerGoogleCalendarIpc(window.webContents, url, googleCalendar, authorizeCalendarSender);
  const unregisterGoogleCalendarPrivacy = registerGoogleCalendarPrivacyIpc(authorizeCalendarSender,
    target => shell.openExternal(target, { activate: true }));
  const unregisterCalendarRead = registerCalendarRead(window.webContents, url, googleCalendar, fetch, googleCache, authorizeCalendarSender);
  const unregisterCalendarWrite = registerCalendarWrite(window.webContents, url, googleCalendar, fetch, authorizeCalendarSender);
    return () => { googleCalendar.dispose(); unregisterGoogleCalendar(); unregisterGoogleCalendarPrivacy(); unregisterCalendarRead(); unregisterCalendarWrite(); };
  };
  const closeGoogleCalendar = GOOGLE_CALENDAR_ENABLED ? await activateGoogleCalendar() : () => {};
  let calendarsDisposed=false;
  const disposeCalendars = () => {
    if(calendarsDisposed)return;calendarsDisposed=true;
    app.removeListener('will-quit', disposeCalendars);
    closeGoogleCalendar();
    unregisterBogunonCalendar();
    unregisterWorkItems();
  };
  window.once('closed', disposeCalendars);
  app.once('will-quit', disposeCalendars);
  for(const [action,handler] of Object.entries(accountHandlers))if(action!=='dispose'&&action!=='flush'&&action!=='invalidate')ipcMain.handle(`p2:account:${action}`,handler);
  window.on('closed',accountHandlers.dispose);window.webContents.on('will-navigate',accountHandlers.invalidate);window.webContents.on('render-process-gone',accountHandlers.invalidate);
  const aiSession=session.fromPartition('ai-api-egress');
  aiSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  aiSession.setPermissionCheckHandler(()=>false);
  aiSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:!allowedAiUrl(details.url)}));
  const aiService:AiService=new AiService({owner:()=>({contents:window.webContents,frame:window.webContents.mainFrame}),available:()=>!quitting&&!installingRequest&&!quitConsent.id&&!window.isDestroyed(),chatGptSupported:process.platform==='win32',vault:new EncryptedAiVault(join(userData,'work-data','ai'),{
   available:process.platform==='win32'&&safeStorage.isEncryptionAvailable(),encrypt:text=>safeStorage.encryptString(text),decrypt:bytes=>safeStorage.decryptString(bytes)}),
   fetch:(target,init)=>aiSession.fetch(target,init),readClipboard:()=>clipboard.readText(),clearClipboard:async expected=>{if(await clipboard.readText()===expected)await clipboard.clear();},
   reviewKey:async input=>(await showRoseConfirmation(window,{title:`클립보드의 ${input.provider==='openai'?'OpenAI':'Gemini'} API Key로 연결할까요?`,message:`명시적으로 복사한 API Key만 사용해 주세요. 모델 목록 조회를 위해 해당 제공자에게 Key를 전송합니다. 연결 성공 후 클립보드에서 이 값을 지웁니다. ${input.remember?'Windows 암호화로 이 Electron 프로필에 저장하며 이전 저장 연결을 대체합니다.':'앱 메모리에서만 사용하며 이전 Electron 저장 연결은 제거합니다.'} Tauri 인증정보는 읽거나 변경하지 않습니다.`,action:'API 연결'})),
   reviewSend:async(request,connection,prepared,signal)=>(await showRoseConfirmation(window,{title:`${connection.provider} · ${connection.model} 외부 전송 승인`,message:(prepared??aiService.currentReview()?.view)?`${(prepared??aiService.currentReview()!.view).purpose} · 첨부 없음 · 준비 후 120초 만료\n완전한 익명화 보장이 아닙니다. 실제 전송 데이터:\n${(prepared??aiService.currentReview()!.view).preview}`:request.prompt,action:'확인 후 외부 전송'},signal??aiService.currentReview()?.signal)),
   reviewNewsletter:async manifest=>(await showRoseConfirmation(window,{title:`${manifest.provider} · ${manifest.model}에 보건소식지 자료를 전송할까요?`,message:formatNewsletterAiConsentDetail(manifest)+'\n\n실제 최종 전송 데이터:\n'+(aiService.currentReview()?.view.preview??''),action:manifest.files.some(f=>f.name==='otter-teacher.jpg')?'초과 결제 차단 확인 · 선택한 이미지 제작':'확인 후 외부 전송'},aiService.currentReview()?.signal))?'approved':'declined'});
  cancelAiSafety=()=>{aiService.cancel();chatgptService.cancel();};
  skillOperationRouter=new SkillOperationRouter(skillEngine,{ai:aiService,openWriter:created=>openLowWriter(window,aiService,join(app.getAppPath(),'preload','low-writer-preload.cjs'),{kind:'text'},{exit:quitConsent,available:()=>!quitting&&!installingRequest&&!quitConsent.id&&!updateConsent.id&&!window.isDestroyed(),onCreated:created})});
  for(const [action,handler] of Object.entries(createSkillOperationHandlers(skillOperationRouter,authorizeCalendarSender)))ipcMain.handle(`p0:skill-operations:${action}`,handler);
  const assistantLauncher=new SudariAssistantLauncher(skillEngine,(owner,created,ready)=>{
   const parentOwner=owner as Electron.WebContents;
   return openLowWriter(window,aiService,join(app.getAppPath(),'preload','sudari-writer-preload.cjs'),{kind:'text'},{exit:quitConsent,onCreated:created,onReady:ready,available:()=>!quitting&&!installingRequest&&!quitConsent.id&&!updateConsent.id&&!window.isDestroyed(),assistant:{
    chat:chatgptService,
    chatState:()=>chatgptService.status().catch(()=>chatgptService.snapshot()),
    allowed:async()=>(await skillEngine.state()).skills.some(s=>s.id==='sudari.write'&&s.enabled&&s.supported),
    notice:async()=>{const preferences=await sudari.preferences();if(!preferences.enabled||preferences.hidden||preferences.pausedUntil>Date.now()||!mayShowSudari())return {text:'',count:0};const [loaded,events]=await Promise.all([taskStore.load(),eventStore.load()]);if(loaded.recovered||events.recovered)return {text:'',count:0};const {assistantNotice}=createRequire(import.meta.url)('./sudari-projection.cjs') as {assistantNotice:(tasks:import('../local-tasks.js').LocalTaskDocument,events:import('../local-events.js').EventDocument,now:Date,version?:string)=>{text:string;count:number}};return assistantNotice(loaded.document,events.document,new Date());},
    navigate:target=>desktopSurface.openAssistantTarget({sender:parentOwner,senderFrame:parentOwner.mainFrame} as Parameters<typeof assertSender>[0],target)
   }});
  });
  const chatgptCredentialRoot=join(userData,'work-data','chatgpt');
  const chatgptAddonDigest=app.isPackaged?readChatGptAddonDigest(app.getAppPath()):null;
  const chatgptNative=chatgptAddonDigest?loadChatGptNative(process.resourcesPath,chatgptCredentialRoot,chatgptAddonDigest):null;
  const chatgptProcess=new ChatGptProcess(app.isPackaged?join(process.resourcesPath,'chatgpt-auth-cli','chatgpt-auth-cli.exe'):join(app.getAppPath(),'../../tools/chatgpt-auth-cli/target/debug/chatgpt-auth-cli.exe'),chatgptCredentialRoot,target=>shell.openExternal(target));
  const chatgptService=new ChatGptService(chatgptProcess,async(request,model)=>(await showRoseConfirmation(window,{title:`ChatGPT 요금제 · ${model}에 이 내용을 전송할까요?`,message:`${request.tool} · ChatGPT plan/credits 한도가 적용됩니다. API Key로 자동 전환하지 않습니다. 개인정보를 넣지 마세요.\n\n${request.prompt}`,action:'확인 후 외부 전송'})),chatgptNative);
  for(const [action,handler] of Object.entries(createChatGptHandlers(window.webContents,url,chatgptService)))ipcMain.handle(`p2:chatgpt:${action}`,handler);
  const dropSelections=new DropSelections();
  const recordProcess=new RecordHelperProcess(app.isPackaged?join(process.resourcesPath,'record-helper-cli',process.platform==='win32'?'record-helper-cli.exe':'record-helper-cli'):join(app.getAppPath(),'../../build/record-helper-cli',process.platform==='win32'?'record-helper-cli.exe':'record-helper-cli'));
  const recordHandlers=createRecordHelperHandlers(window.webContents,url,{extractor:recordProcess,chatgpt:chatgptService,pick:async()=>{const dropped=dropSelections.take('record');if(dropped)return dropped;const r=await dialog.showOpenDialog(window,{title:'활동보고서 선택 · 세션 메모리 전용',properties:['openFile','multiSelections','dontAddToRecent'],filters:[{name:'활동보고서 PDF/HWP/HWPX/DOCX',extensions:['pdf','hwp','hwpx','docx']}]});return r.canceled?undefined:r.filePaths;}});
  for(const [action,handler] of Object.entries(recordHandlers))if(action!=='dispose'&&action!=='flush')ipcMain.handle(`p2:record:${action}`,handler);
  window.on('closed',()=>recordHandlers.dispose());window.webContents.on('will-navigate',()=>recordHandlers.dispose());window.webContents.on('render-process-gone',()=>recordHandlers.dispose());

  window.on('closed',()=>chatgptService.dispose());window.webContents.on('will-navigate',()=>chatgptService.dispose());window.webContents.on('render-process-gone',()=>chatgptService.dispose());app.on('will-quit',()=>chatgptService.dispose());
  const newsletterAiOwnerId=window.webContents.id;
  const newsletterAiCandidates=new NewsletterAiCandidateStore();
  const newsletterAiAssets=new NewsletterAiAssetStorage(join(userData,'work-data','newsletter-ai-assets'));
  const newsletterAiAuthority=new NewsletterAiProjectAuthority();
  window.webContents.on('render-process-gone',()=>aiService.cancel());
  window.webContents.on('will-navigate',()=>aiService.cancel());
  window.on('closed',()=>aiService.dispose());
  const aiHandlers=createAiHandlers(window.webContents,url,aiService);
  for(const [action,handler] of Object.entries(aiHandlers))ipcMain.handle(`p2:ai:${action}`,async(event,...args:unknown[])=>{
   const result=await handler(event,...args);
   if(action==='connectFromClipboard'||action==='restore'||action==='selectModel'||action==='disconnect')newsletterAiCandidates.invalidateOwner(newsletterAiOwnerId);
   return result;
  });
  const newsletterAiLivePort={
   status:async()=>{const status=await aiService.status();return {connected:status.connected,provider:status.provider,textModel:status.textModel,imageModel:status.imageModel,textAvailable:status.connected&&status.textModel!==null,imageAvailable:status.connected&&status.imageModel!==null,textUnavailableReason:status.connected&&status.textModel!==null?null:'구조화 텍스트 모델을 선택해 주세요.',imageUnavailableReason:status.connected&&status.imageModel!==null?null:'이미지 생성 모델을 선택해 주세요.'};},
   proposeText:async(request:Parameters<typeof aiService.proposeNewsletterText>[0])=>{const proposal=await aiService.proposeNewsletterText(request);if(proposal===null)throw new TypeError('Newsletter AI transmission declined');return proposal;},
   generateImageCandidate:(request:Parameters<typeof aiService.generateNewsletterImageCandidate>[0],references:Parameters<typeof aiService.generateNewsletterImageCandidate>[1])=>aiService.generateNewsletterImageCandidate(request,references),
   cancel:async()=>{aiService.cancel();},
  };
  const newsletterChatGptPort=new NewsletterChatGptAdapter(chatgptService);
  const newsletterAiConnections=new NewsletterAiConnectionRouter(newsletterAiLivePort,newsletterChatGptPort);
  const newsletterAiPort=createNewsletterAiComposition({qaProfile:qaPaths.qa,packaged:app.isPackaged,nodeEnv:process.env.NODE_ENV,mockOptIn:process.env.NEWSLETTER_AI_MOCK,seed:process.env.NEWSLETTER_AI_MOCK_SEED??testRun??'newsletter-windows-qa',live:newsletterAiConnections});
  for(const action of NEWSLETTER_AI_ACTIONS)ipcMain.handle(`p2:newsletter:ai:${action}`,createNewsletterAiHandler({action,contents:window.webContents,url,service:newsletterAiPort,store:newsletterAiCandidates,assets:newsletterAiAssets,authority:newsletterAiAuthority,sessionId:`newsletter-${newsletterAiOwnerId}`}));
  ipcMain.handle('p2:ai:openWriter',async(event,...args:unknown[])=>{
   assertSender(event,window.webContents,url);if(args.length!==1)return {ok:false,error:{code:'INVALID_INPUT',message:'작성 요청을 확인하세요.',retryable:false}};
   try{return {ok:true,data:await openLowWriter(window,aiService,join(app.getAppPath(),'preload','low-writer-preload.cjs'),args[0],{exit:quitConsent,available:()=>!quitting&&!installingRequest&&!quitConsent.id&&!window.isDestroyed(),image:async(generated,options)=>{
    if(!options.baseline||!options.topicId)throw Error('Missing image target');const candidate={...generated,topicId:options.topicId,target:{kind:'topic' as const,topicId:options.topicId}};
    const candidateToken=newsletterAiCandidates.issue({ownerId:newsletterAiOwnerId,sessionId:`newsletter-${newsletterAiOwnerId}`,connectionKey:`${generated.provenance.provider}:${generated.provenance.model}`,baseline:options.baseline,candidate});
    if(!candidateToken)throw Error('Candidate unavailable');newsletterAiAuthority.grant(newsletterAiOwnerId,`newsletter-${newsletterAiOwnerId}`,options.baseline.projectId);
    const {bytesBase64:omitted,...metadata}=candidate;void omitted;return {kind:'education-image' as const,value:{candidateToken,candidate:metadata}};
   }})};}catch{return {ok:false,error:{code:'INTERNAL_ERROR',message:'일반 작성 창을 열지 못했습니다. 기존 원고는 유지됩니다.',retryable:false}};}
  });
  window.on('closed',()=>{newsletterAiCandidates.dispose();newsletterAiAuthority.disposeOwner(newsletterAiOwnerId);});window.webContents.on('will-navigate',()=>{newsletterAiCandidates.dispose();newsletterAiAuthority.disposeOwner(newsletterAiOwnerId);});window.webContents.on('render-process-gone',()=>{newsletterAiCandidates.dispose();newsletterAiAuthority.disposeOwner(newsletterAiOwnerId);});app.on('will-quit',()=>newsletterAiCandidates.dispose());
  window.on('closed',()=>aiService.dispose());window.webContents.on('will-navigate',()=>aiService.dispose());window.webContents.on('render-process-gone',()=>aiService.dispose());app.on('will-quit',()=>aiService.dispose());
  const financeWorker=new FinanceProcess(app.isPackaged?join(process.resourcesPath,'my-finance-cli','my-finance-cli.exe'):join(app.getAppPath(),'../../tools/my-finance-cli/target/debug/my-finance-cli.exe'),join(userData,'work-data','my-finance'));
  const financeService=new FinanceService({worker:financeWorker,protectedRoot:userData,
   pickBackup:async()=>{const r=await dialog.showOpenDialog(window,{title:'MY FINANCE 암호화 백업 선택',properties:['openFile','dontAddToRecent'],filters:[{name:'암호화 백업',extensions:['bgfnbk']}]});return r.canceled?undefined:r.filePaths[0];},
   saveBackup:async()=>{const r=await dialog.showSaveDialog(window,{title:'MY FINANCE 암호화 백업 새 파일 저장',defaultPath:'my-finance.bgfnbk',properties:['dontAddToRecent'],filters:[{name:'암호화 백업',extensions:['bgfnbk']}]});return r.canceled?undefined:r.filePath;},
   reviewRestore:async()=>(await showRoseConfirmation(window,{title:'검사한 암호화 백업을 Electron 금융 저장소에 복원할까요?',message:'기존 Tauri 저장소는 변경하지 않습니다. 현재 상태와 이력이 다시 검사되며 복구 실패 시 원본을 보존합니다.',action:'확인 후 복원'}))});
  const financeHandlers=createFinanceHandlers(window.webContents,url,financeService);
  for(const [action,handler] of Object.entries(financeHandlers))ipcMain.handle(`p2:finance:${action}`,handler);
  window.on('closed',()=>{void financeService.close();});window.webContents.on('will-navigate',()=>{void financeService.close();});window.webContents.on('render-process-gone',()=>{void financeService.close();});
  const meta = JSON.parse(await readFile(join(app.getAppPath(),'build-meta.json'),'utf8')) as {sourceSha:string};
  for (const channel of ['p0:info','p0:read-settings','p0:write-settings']) ipcMain.handle(channel,async(event,...args: unknown[])=>{
    assertSender(event,window.webContents,url);
    if (args.length !== (channel === 'p0:write-settings' ? 1 : 0)) throw new Error('Invalid PoC IPC arguments');
    if (channel === 'p0:info') return {appId:APP_ID,productName:PRODUCT_NAME,version:app.getVersion(),userData,sourceSha:meta.sourceSha,electron:process.versions.electron,onboardingComplete,...(qaPaths.qa?{qaProfile:{root:qaPaths.root,appData:app.getPath('appData'),sessionData:app.getPath('sessionData'),stores:['poc-settings','work-data/local-tasks','work-data/local-events','work-data/purchase-settings','work-data/quick-memo','work-data/work-folders','work-data/drop-import-tmp','work-data/education-video','work-data/school-profile','work-data/bogunon-account','work-data/school-admin','work-data/smart-launcher','work-data/inventory','work-data/ai','work-data/chatgpt','work-data/my-finance','work-data/youtube-search','work-data/newsletter-projects','work-data/newsletter-ai-assets','work-data/official-import-tmp','work-data/purchase-import-tmp'].map(p=>join(userData,p))}}:{})};
    if (channel === 'p0:read-settings') return store.read();
    await store.write(args[0]);
    desktopSurface.notifySettingsChanged();
  });
  for(const action of ['read','save','test','open'] as const)ipcMain.handle(`p0:online-health-room:${action}`,async(event,...args:unknown[])=>{
    assertSender(event,window.webContents,url);
    if(args.length===(action==='save'||action==='test'?1:0)){
      if(action==='read')return onlineHealthRoom.read();
      if(action==='open')return onlineHealthRoom.open();
      if(action==='test')return onlineHealthRoom.test(args[0]);
      const saved=await onlineHealthRoom.save(args[0]);window.webContents.send('p0:online-health-room:changed');desktopSurface.notifySettingsChanged();return saved;
    }
    throw Error('Invalid online health room request');
  });
  ipcMain.handle('p0:desktop-surface:read',(event,...args:unknown[])=>{assertSender(event,window.webContents,url);if(args.length)throw Error('Invalid Desktop Surface request');return desktopSurface.read();});
  ipcMain.handle('p0:desktop-surface:place-board',(event,placement:unknown)=>{assertSender(event,window.webContents,url);return desktopSurface.placeBoard(parseBoardPlacement(placement));});
  ipcMain.handle('p0:desktop-surface:set-width',(event,preset:unknown,...args:unknown[])=>{assertSender(event,window.webContents,url);if(args.length)throw Error('Invalid workspace width request');return desktopSurface.setWorkspaceWidth(preset===null?null:parseWorkspaceWidth(preset));});
  ipcMain.handle('p0:onboarding:complete',async(event,mode:unknown,...args:unknown[])=>{
    assertSender(event,window.webContents,url);
    if(args.length||mode!=='palette'||onboardingComplete)throw Error('Invalid onboarding choice');
    await desktopSurface.setMode(mode);
    try{await onboardingStore.write(true);}catch(error){window.show();window.focus();throw error;}
    window.setBounds(fitBounds(desktop.bounds,screen.getAllDisplays().map(d=>d.workArea)));
    window.setMenuBarVisibility(false);
    if(desktop.maximized)window.maximize();
    onboardingComplete=true;
  });
  ipcMain.handle('p0:desktop-surface:write',async(event,mode:unknown,...args:unknown[])=>{assertSender(event,window.webContents,url);if(args.length||mode!=='palette')throw Error('Palette Only mode is required');return desktopSurface.setMode('palette');});
  for(const [action,handler] of Object.entries(createPurchaseSettingsHandlers(window.webContents,url,purchaseSettingsStore)))ipcMain.handle(`p2:purchase:settings:${action}`,handler);
  const officialService=new OfficialDocumentService(app.isPackaged?join(process.resourcesPath,'official-document-cli',process.platform==='win32'?'official-document-cli.exe':'official-document-cli'):join(app.getAppPath(),'../../tools/official-document-cli/target/debug',process.platform==='win32'?'official-document-cli.exe':'official-document-cli'),join(userData,'work-data','official-import-tmp'));
  const officialFiles=createOfficialDocumentHandlers(window.webContents,url,{service:officialService,
   pick:async()=>{const dropped=dropSelections.take('official');if(dropped)return dropped[0];const r=await dialog.showOpenDialog(window,{title:'합성 공문 가져오기',properties:['openFile'],filters:[{name:'공문 PDF/HWPX/ODT',extensions:['pdf','hwpx','odt']}]});return r.canceled?undefined:r.filePaths[0];},
   save:async()=>{const r=await dialog.showSaveDialog(window,{title:'검토한 공문을 새 ODT로 저장',defaultPath:'공문_초안.odt',filters:[{name:'OpenDocument Text',extensions:['odt']}],properties:['dontAddToRecent']});return r.canceled?undefined:r.filePath;},
   review:async()=>(await showRoseConfirmation(window,{title:'미리보기와 개인정보 경고를 확인하고 승인 템플릿으로 저장할까요?',message:'새 파일만 저장합니다. 기존 파일을 선택하면 덮어쓰지 않고 거절합니다. 원본 서식과 표 구조 보존은 지원하지 않습니다.',action:'검토 후 저장'}))});
  ipcMain.handle('p2:official-document:pick',officialFiles.pick);ipcMain.handle('p2:official-document:save',officialFiles.save);ipcMain.handle('p2:official-document:cancel',officialFiles.cancel);
  window.on('closed',officialFiles.dispose);app.on('will-quit',officialFiles.dispose);
  const installed=app.isPackaged?await installedDocuments(app.getAppPath(),userData,app.getPath('documents'),qaPaths.qa||!!testRun,safeStorage,async(name,preview,read)=>{
   if(read){
    const result=await dialog.showMessageBox(window,{
     type:'question',title:'외부 문서 읽기 승인',message:'출처를 신뢰하고 민감정보가 없는 문서인가요?',
     detail:name+'\n문서 폴더의 일반 텍스트 중심 HWP 5·HWPX만 읽습니다. 암호·첨부·외부 참조 문서는 지원하지 않습니다. 원본은 변경하지 않습니다.',
     buttons:['취소','확인 후 읽기'],cancelId:0,defaultId:0,noLink:true
    });
    return result.response===1;
   }
   const result=await dialog.showMessageBox(window,{
    type:'question',title:'로컬 문서 저장 승인',message:'직접 검토한 비민감 원고만 새 파일로 저장합니다.',
    detail:'학생·건강·금융 정보와 출처를 모르는 자료는 처리할 수 없습니다. 문서 폴더에 새 HWPX로 저장합니다. 사본 편집은 직접 생성한 HWPX만 가능합니다.\n'+name+'\n'+preview.slice(0,400)+(preview.length>400?'… (일부 표시)':''),
    buttons:['취소','비민감 원고 확인 및 저장'],cancelId:0,defaultId:0,noLink:true
   });
   return result.response===1;
  }):undefined;
  const documentEngineEnabled=!!installed||documentEngineC1Enabled({packaged:app.isPackaged,qaProfile:qaPaths.qa,optIn:process.env.DESK22_C1_DOCUMENT_ENGINE});
  const productDocuments=createProductDocumentHandlers({enabled:documentEngineEnabled,authorize:(event,value)=>{try{assertSender(event as Electron.IpcMainInvokeEvent,window.webContents,url);}catch{const consumer=documentConsumerForWriterSender(event as Electron.IpcMainInvokeEvent);if(value&&typeof value==='object'&&'consumer' in value&&(value as {consumer:unknown}).consumer!==consumer)throw Error('FORBIDDEN');}},factory:()=>{
   const root=installed?.root??qaPaths.root??userData;
   if(process.env.DESK22_C1_DOCUMENT_ENGINE_ROOT)throw Error('ENGINE_UNAVAILABLE');
   const resourcesRoot=installed?.resourcesRoot??join(app.getAppPath(),'../../electron-p0/resources/document-engine');
   const service=new DocumentProcessingService({runtimePath:process.execPath,resourcesRoot,...(installed?{internal:installed.policy}:{}),allowedRoots:[installed?.documents??root],tempRoot:join(userData,'work-data','document-engine-tmp')});
   return new ProductDocumentAdapter(service,new DocumentGrantStore(60_000,Date.now,new DocumentPathPolicy([installed?.documents??root])),{
    pickInput:async (_consumer,operation)=>{const result=await dialog.showOpenDialog(window,{...(installed?{defaultPath:root}:{}),title:operation==='read-document'?'HWP·HWPX 문서 읽기':'편집할 HWPX 사본 원본 선택',properties:['openFile','dontAddToRecent'],filters:[{name:operation==='read-document'?'한글 문서 HWP/HWPX':'HWPX 문서',extensions:operation==='read-document'?['hwp','hwpx']:['hwpx']}]});return result.canceled?undefined:result.filePaths[0];},
    pickOutput:async (consumer,operation)=>{const general=consumer==='general-writer',newsletter=consumer==='newsletter',sudari=consumer==='sudari';const result=await dialog.showSaveDialog(window,{title:newsletter?'검토한 보건소식지 원고를 새 HWPX로 저장':sudari?'수다리에서 검토한 원고를 새 HWPX로 저장':general?'검토한 일반 문서를 새 HWPX로 저장':operation==='create-hwpx'?'검토한 공문을 새 HWPX로 저장':'편집 결과를 새 HWPX 사본으로 저장',defaultPath:join(root,newsletter?'보건소식지_원고.hwpx':sudari?'수다리_검토_원고.hwpx':general?'일반_문서.hwpx':operation==='create-hwpx'?'공문_초안.hwpx':'공문_편집본.hwpx'),properties:['dontAddToRecent'],filters:[{name:'HWPX 문서',extensions:['hwpx']}]});return result.canceled?undefined:result.filePath;},
   });
  }});
  ipcMain.handle('p2:document-engine:capabilities',productDocuments.capabilities);
  ipcMain.handle('p2:document-engine:selectInput',productDocuments.selectInput);ipcMain.handle('p2:document-engine:selectOutput',productDocuments.selectOutput);
  ipcMain.handle('p2:document-engine:read',productDocuments.read);ipcMain.handle('p2:document-engine:createHwpx',productDocuments.createHwpx);ipcMain.handle('p2:document-engine:editHwpxCopy',productDocuments.editHwpxCopy);
  ipcMain.handle('p2:document-engine:cancel',productDocuments.cancel);ipcMain.handle('p2:document-engine:status',productDocuments.status);
  window.on('closed',()=>{void productDocuments.dispose();});window.webContents.on('render-process-gone',()=>{void productDocuments.dispose();});app.on('will-quit',()=>{void productDocuments.dispose();});
  const excelService=new ExcelService(app.isPackaged?join(process.resourcesPath,'purchase-excel-cli','purchase-excel-cli.exe'):join(app.getAppPath(),'../../tools/purchase-excel-cli/target/debug',process.platform==='win32'?'purchase-excel-cli.exe':'purchase-excel-cli'),join(userData,'work-data','purchase-import-tmp'));
  const adminProbeSession=session.fromPartition('admin-launcher-check');
  adminProbeSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));adminProbeSession.setPermissionCheckHandler(()=>false);
  adminProbeSession.on('will-download',event=>event.preventDefault());
  adminProbeSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:details.method!=='HEAD'||!allowedAdminProbeUrl(details.url)}));
  adminProbeSession.allowNTLMCredentialsForDomains('');
  const adminProbe=createAdminProbeClient((target,init)=>adminProbeSession.fetch(target,init));
  app.on('select-client-certificate',adminProbe.denyCertificate);
  const releaseAdminProbe=()=>app.removeListener('select-client-certificate',adminProbe.denyCertificate);
  window.on('closed',releaseAdminProbe);app.on('will-quit',releaseAdminProbe);
  let adminReviewPending=false;
  const reviewAdmin=async(message:string,detail:string,event?:Parameters<typeof assertSender>[0],presentation?:Omit<import('../admin-protocol.js').AdminDialogReview,'id'|'title'|'detail'|'action'>):Promise<boolean>=>{
   const target=event?.sender as Electron.WebContents|undefined;
   if(adminReviewPending||!target||target.isDestroyed())return false;
   const targetUrl=target.getURL();
   try{assertSender(event!,target,targetUrl);}catch{return false;}
   adminReviewPending=true;
   const id=randomUUID(),review:import('../admin-protocol.js').AdminDialogReview={id,title:message,detail,action:presentation?.kind==='portal'?'브라우저에서 열기':'확인 후 진행',kind:presentation?.kind??'confirm',...(presentation?.portal?{portal:presentation.portal}:{})};
   return new Promise<boolean>(resolve=>{
    let finished=false;
    const finish=(accepted:boolean)=>{if(finished)return;finished=true;clearTimeout(timer);ipcMain.removeListener('p2:admin:review-response',answer);target.removeListener('destroyed',destroyed);adminReviewPending=false;resolve(accepted);};
    const answer=(answerEvent:IpcMainEvent,input:unknown)=>{try{assertSender(answerEvent,target,targetUrl);}catch{return;}if(!input||typeof input!=='object'||Array.isArray(input))return;const value=input as Record<string,unknown>;if(value.id!==id||typeof value.accepted!=='boolean')return;finish(value.accepted);};
    const destroyed=()=>finish(false),timer=setTimeout(()=>finish(false),120_000);
    ipcMain.on('p2:admin:review-response',answer);target.once('destroyed',destroyed);target.send('p2:admin:review',review);
   });
  };
  const adminHandlers=createAdminHandlers(window.webContents,url,{store:adminStore,smartLauncher:smartLauncherStore,excel:excelService,protectedRoot:userData,
   school:async()=>(await schoolStore.load()).document.school,schoolProfile:()=>schoolStore.load(),
   inspect:(target,signal)=>inspectAdminConnection(adminProbe.fetch,target,signal),
   pick:async()=>{const r=await dialog.showOpenDialog(window,{title:'학교 행정 검토용 CSV/XLSX 선택',properties:['openFile','dontAddToRecent'],filters:[{name:'검토용 표',extensions:['csv','xlsx']}]});return r.canceled?undefined:r.filePaths[0];},
   save:async()=>{const r=await dialog.showSaveDialog(window,{title:'학교 행정 검토용 CSV 저장',defaultPath:'학교행정_검토용.csv',properties:['dontAddToRecent'],filters:[{name:'검토용 CSV',extensions:['csv']}]});return r.canceled?undefined:r.filePath;},
   openExternal:target=>shell.openExternal(target,{activate:true}),copy:text=>clipboard.writeText(text),
   review:reviewAdmin},event=>desktopSurface.assertPaletteSender(event),()=>desktopSurface.notifySettingsChanged());
  for(const [action,handler] of Object.entries(adminHandlers))if(action!=='dispose'&&action!=='flush')ipcMain.handle(`p2:admin:${action}`,handler);
  window.on('closed',adminHandlers.dispose);window.webContents.on('will-navigate',adminHandlers.dispose);window.webContents.on('render-process-gone',adminHandlers.dispose);
  const ocrRuntime=app.isPackaged?join(process.resourcesPath,'purchase-ocr'):join(app.getAppPath(),'../purchase-ocr');
  let purchaseAi:PurchaseAiService|undefined;
  const imageImport=createImageImportHandlers(window.webContents,url,{
   tempRoot:app.getPath('temp'),onInvalidate:()=>purchaseAi?.cancel(),ready:()=>verifyOcrRuntime(ocrRuntime),
   select:async()=>{const dropped=dropSelections.take('images');if(dropped)return dropped;const r=await dialog.showOpenDialog(window,{title:'장바구니 이미지 선택 — 합성 자료만 사용',properties:['openFile','multiSelections','dontAddToRecent'],filters:[{name:'JPG/JPEG/PNG',extensions:['jpg','jpeg','png']}]});return r.canceled?undefined:r.filePaths;},
   decode:bytes=>{const image=nativeImage.createFromBuffer(bytes);if(image.isEmpty())throw Error('이미지를 해독하지 못했습니다.');const size=image.getSize(),scale=Math.min(240/size.width,160/size.height,1);return {...size,png:image.toPNG(),perceptualHash:perceptualHash(image.resize({width:9,height:8}).toBitmap()),thumbnail:image.resize({width:Math.max(1,Math.round(size.width*scale)),height:Math.max(1,Math.round(size.height*scale)),quality:'good'}).toDataURL()};},
   recognize:(path,signal,options)=>recognizeImage(ocrRuntime,path,signal,undefined,undefined,options),
   preview:(bytes,region)=>{const image=nativeImage.createFromBuffer(bytes).crop({x:region[0],y:region[1],width:region[2]-region[0],height:region[3]-region[1]});if(image.isEmpty())throw Error('Invalid image crop');const size=image.getSize();let scale=Math.min(1,1600/Math.max(size.width,size.height));for(let i=0;i<4;i++){const url=image.resize({width:Math.max(1,Math.round(size.width*scale)),height:Math.max(1,Math.round(size.height*scale)),quality:'best'}).toDataURL();if(url.length<=4*1024*1024)return url;scale*=.65;}throw Error('Preview limit');},
  });
  const officialCapture=new OfficialCaptureInbox(app.getPath('temp'));
  const officialImages=createOfficialImageHandlers(window.webContents,url,{
   tempRoot:app.getPath('temp'),ready:()=>verifyOcrRuntime(ocrRuntime),
   select:async()=>{const staged=officialCapture.take();if(staged)return staged;const r=await dialog.showOpenDialog(window,{title:'공문 이미지 선택 — 전송 전 개인정보 확인',properties:['openFile','multiSelections','dontAddToRecent'],filters:[{name:'JPG/JPEG/PNG',extensions:['jpg','jpeg','png']}]});return r.canceled?undefined:r.filePaths;},
   clipboard:async()=>{for(const item of await clipboard.read()){for(const type of ['image/png','image/jpeg']){if(!item.types.includes(type))continue;const blob=await item.getType(type);if(!('arrayBuffer' in blob)||blob.size>10*1024*1024)throw Error('Clipboard image limit');return Buffer.from(await blob.arrayBuffer());}}return undefined;},
   redact:(bytes,boxes)=>{const image=nativeImage.createFromBuffer(bytes);if(image.isEmpty())throw Error('Invalid image');const {width,height}=image.getSize();return nativeImage.createFromBitmap(redactBitmap(image.toBitmap(),width,height,boxes),{width,height,scaleFactor:1}).toPNG();},
   display:bytes=>{const image=nativeImage.createFromBuffer(bytes);const {width,height}=image.getSize();const scale=Math.min(1,1400/Math.max(width,height));return image.resize({width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))}).toDataURL();},
   decode:bytes=>{const image=nativeImage.createFromBuffer(bytes);if(image.isEmpty())throw Error('이미지를 해독하지 못했습니다.');const size=image.getSize(),scale=Math.min(240/size.width,160/size.height,1);return {...size,png:image.toPNG(),perceptualHash:perceptualHash(image.resize({width:9,height:8}).toBitmap()),thumbnail:image.resize({width:Math.max(1,Math.round(size.width*scale)),height:Math.max(1,Math.round(size.height*scale)),quality:'good'}).toDataURL()};},
   recognize:(path,signal,options)=>recognizeImage(ocrRuntime,path,signal,undefined,undefined,options),
   preview:(bytes,region)=>{const image=nativeImage.createFromBuffer(bytes).crop({x:region[0],y:region[1],width:region[2]-region[0],height:region[3]-region[1]});if(image.isEmpty())throw Error('Invalid image crop');const size=image.getSize();let scale=Math.min(1,1600/Math.max(size.width,size.height));for(let i=0;i<4;i++){const url=image.resize({width:Math.max(1,Math.round(size.width*scale)),height:Math.max(1,Math.round(size.height*scale)),quality:'best'}).toDataURL();if(url.length<=4*1024*1024)return url;scale*=.65;}throw Error('Preview limit');},
  });
  ipcMain.handle('p0:palette:official-capture',async(event,...args:unknown[])=>{desktopSurface.assertPaletteSender(event);if(args.length!==1||quitting||officialCapture.pending)return {ok:false};try{await officialCapture.stage(args[0]);desktopSurface.assertPaletteSender(event);desktopSurface.openOfficialCapture(event);return {ok:true};}catch{await officialCapture.clear();return {ok:false,message:'이미지를 가져오지 못했습니다. 현재 열린 업무 창이나 편집을 마친 뒤 PNG/JPEG를 다시 넣어 주세요.'};}});
  ipcMain.handle('p2:official-images:take',async(event,...args:unknown[])=>{assertSender(event,window.webContents,url);if(args.length||!officialCapture.pending)return {ok:true,data:null};try{return await officialImages.pick(event);}finally{await officialCapture.clear();}});
  window.on('closed',()=>{void officialCapture.clear();});app.on('will-quit',()=>{void officialCapture.clear();});
  for(const action of ['pick','paste','prepare','analyze','cancel','clear'] as const)ipcMain.handle('p2:official-images:'+action,officialImages[action]);
  window.on('closed',officialImages.dispose);window.webContents.on('will-navigate',officialImages.dispose);window.webContents.on('render-process-gone',officialImages.dispose);app.on('will-quit',officialImages.dispose);
  purchaseAi=new PurchaseAiService({images:imageImport,backends:{
   openai:{context:()=>{const c=aiService.imageContext();return c?.provider==='openai'?c:null;},generate:(...args)=>aiService.generateImages(...args)},
   gemini:{context:()=>{const c=aiService.imageContext();return c?.provider==='gemini'?c:null;},generate:(...args)=>aiService.generateImages(...args)},
   chatgpt:{context:()=>chatgptService.imageContext(),generate:(...args)=>chatgptService.generateImages(...args)}},
   redact:(bytes,boxes)=>{const image=nativeImage.createFromBuffer(bytes);if(image.isEmpty())throw Error('Invalid image');const {width,height}=image.getSize();const copy=redactBitmap(image.toBitmap(),width,height,boxes);return {png:nativeImage.createFromBitmap(copy,{width,height,scaleFactor:1}).toPNG(),width,height};},
   review:async prepared=>(await showRoseConfirmation(window,{title:`${prepared.provider} · ${prepared.model}에 이미지 ${prepared.images.length}장을 전송할까요?`,message:'실제 학생·교직원·학교 개인정보나 배송지·연락처가 없는지 전송본을 확인하세요. API 이용료 또는 ChatGPT plan/credits 사용이 발생할 수 있습니다. 이미 전송된 이미지는 취소해도 회수되지 않습니다. 자동 재시도·다른 제공자 전환은 하지 않습니다.\n\n'+prepared.images.map((image,i)=>`${i+1}. ${image.name} · 가림 ${image.redactions}곳 · SHA-256 ${image.sha256}`).join('\n'),action:'확인 후 이미지 전송'}))});
  for(const [action,handler] of Object.entries(createPurchaseAiHandlers(window.webContents,url,purchaseAi)))ipcMain.handle(`p2:purchase:images:ai:${action}`,handler);
  window.on('closed',()=>purchaseAi?.dispose());window.webContents.on('will-navigate',()=>purchaseAi?.dispose());window.webContents.on('render-process-gone',()=>purchaseAi?.dispose());app.on('will-quit',()=>purchaseAi?.dispose());
  ipcMain.handle('p2:purchase:images:preview',imageImport.preview);
  ipcMain.handle('p2:purchase:images:pick',imageImport.pick);ipcMain.handle('p2:purchase:images:analyze',imageImport.analyze);ipcMain.handle('p2:purchase:images:cancel',imageImport.cancel);
  window.on('closed',imageImport.dispose);window.webContents.on('will-navigate',imageImport.dispose);window.webContents.on('render-process-gone',imageImport.dispose);app.on('will-quit',imageImport.dispose);
  const purchaseExport=createPurchaseExportHandler(window.webContents,url,{review:async summary=>(await showRoseConfirmation(window,{title:'선택 품목·수량·단가·합계를 확인하고 출력할까요?',message:summary,action:'확인 후 저장 위치 선택'})),generate:(request,signal)=>excelService.generateExport(request,signal),pick:async format=>{const r=await dialog.showSaveDialog(window,{title:'구매 품목 출력 저장',defaultPath:purchaseExportFileName(format),filters:[{name:format==='csv'?'CSV':'Excel',extensions:[format]}],properties:['dontAddToRecent']});return r.canceled?undefined:r.filePath;},confirm:async()=>(await showRoseConfirmation(window,{title:'선택한 기존 파일을 덮어쓸까요?',message:'저장 직전에 변경 여부를 다시 확인합니다. 다른 프로그램에서 편집 중이면 취소하고 새 파일로 저장해 주세요.',action:'덮어쓰기',danger:true}))});
  ipcMain.handle('p2:purchase:export',purchaseExport.handle);
  window.on('closed',purchaseExport.dispose);app.on('will-quit',purchaseExport.dispose);
  const specialOutputs=(['settlement','edufine'] as const).map(kind=>{
   const preview=createSpecialPreview(window.webContents,url,kind,excelService);
   const output=createPurchaseExportHandler<SpecialOutput>(window.webContents,url,{
    review:async summary=>(await showRoseConfirmation(window,{title:'출력 품목·수량·금액·고정 열을 확인할까요?',message:summary,action:'확인 후 저장 위치 선택'})),
    generate:(request,signal)=>excelService.generateSpecial(request,signal),
    pick:async()=>{const r=await dialog.showSaveDialog(window,{title:kind==='edufine'?'에듀파인 XLSX 저장':'구매결과 XLSX 저장',defaultPath:specialFileName(kind),filters:[{name:'Excel',extensions:['xlsx']}],properties:['dontAddToRecent']});return r.canceled?undefined:r.filePath;},
    confirm:async()=>(await showRoseConfirmation(window,{title:'선택한 기존 XLSX를 덮어쓸까요?',message:'저장 직전에 변경을 다시 검사합니다. 외부 편집 중이면 새 파일을 선택해 주세요.',action:'덮어쓰기',danger:true})),
   },{validate:value=>validateSpecialOutput(value,kind),summary:specialSummary});
   ipcMain.handle(`p2:purchase:${kind}:preview`,preview.handle);ipcMain.handle(`p2:purchase:${kind}:export`,output.handle);
   const dispose=()=>{preview.dispose();output.dispose();};window.on('closed',dispose);app.on('will-quit',dispose);
   return {dispose,flush:()=>output.flush()};
  });
  const excelHandlers=createExcelHandlers(window.webContents,url,async()=>{const dropped=dropSelections.take('excel');if(dropped)return dropped[0];const r=await dialog.showOpenDialog(window,{title:'Purchase Helper Excel 가져오기',properties:['openFile'],filters:[{name:'Excel',extensions:['xlsx','xls']}]});return r.canceled?undefined:r.filePaths[0];},excelService);
  const pdfHandlers=createExcelHandlers(window.webContents,url,async()=>{const dropped=dropSelections.take('pdf');if(dropped)return dropped[0];const r=await dialog.showOpenDialog(window,{title:'Purchase Helper PDF 가져오기',properties:['openFile'],filters:[{name:'텍스트 PDF',extensions:['pdf']}]});return r.canceled?undefined:r.filePaths[0];},{analyze:(path,signal)=>excelService.analyzePdf(path,signal),map:(...args)=>excelService.map(...args)},'PDF');
  ipcMain.handle('p2:purchase:pdf:pick',pdfHandlers.pick);
  ipcMain.handle('p2:purchase:pdf:cancel',pdfHandlers.cancel);
  ipcMain.handle('p2:purchase:pdf:map',pdfHandlers.map);
  window.on('closed',pdfHandlers.dispose);app.on('will-quit',pdfHandlers.dispose);
  ipcMain.handle('p2:purchase:excel:pick',excelHandlers.pick);
  ipcMain.handle('p2:purchase:excel:cancel',excelHandlers.cancel);
  ipcMain.handle('p2:purchase:excel:map',excelHandlers.map);
  window.on('closed',excelHandlers.dispose);
  app.on('will-quit',excelHandlers.dispose);
  const purchaseImport=createPurchaseImportHandlers(window.webContents,url,async()=>{const dropped=dropSelections.take('csv');if(dropped)return dropped[0];const result=await dialog.showOpenDialog(window,{title:'Purchase Helper CSV 가져오기',properties:['openFile'],filters:[{name:'CSV',extensions:['csv']}]});return result.canceled?undefined:result.filePaths[0];});
  const fileDrop=createFileDropHandlers(window.webContents,url,join(userData,'work-data','drop-import-tmp'),dropSelections,{
   official:event=>officialFiles.pick(event) as Promise<import('../protocol.js').IpcResult<import('../protocol.js').OfficialDocumentImported|null>>,
   record:event=>recordHandlers.pick(event),
   purchase:(kind,event)=>kind==='csv'?purchaseImport.pick(event):kind==='pdf'?pdfHandlers.pick(event):excelHandlers.pick(event),
   images:event=>imageImport.pick(event),
   cancelImport:kind=>{if(kind==='record')void recordHandlers.cancelImport({sender:window.webContents,senderFrame:window.webContents.mainFrame});else if(kind==='official')officialFiles.dispose();else if(kind==='images')imageImport.dispose();else if(kind==='csv')void purchaseImport.cancel({sender:window.webContents,senderFrame:window.webContents.mainFrame});else if(kind==='pdf')pdfHandlers.dispose();else if(kind==='excel')excelHandlers.dispose();},
  },result=>{if(!window.webContents.isDestroyed())window.webContents.send('p2:drop:offer',result);});
  for(const action of ['stage','status','approve','cancel','official','record','purchase','images'] as const)ipcMain.handle(`p2:drop:${action}`,fileDrop[action]);
  window.on('closed',()=>fileDrop.dispose());window.webContents.on('will-navigate',()=>fileDrop.dispose());window.webContents.on('render-process-gone',()=>fileDrop.dispose());
  ipcMain.handle('p2:purchase:csv:pick',purchaseImport.pick);
  ipcMain.handle('p2:purchase:csv:cancel',purchaseImport.cancel);
  ipcMain.handle('p2:purchase:csv:map',purchaseImport.map);
  ipcMain.handle('p2:purchase:copy',createPurchaseClipboardHandler(window.webContents,url,content=>clipboard.write([new ClipboardItem({'text/plain':content.text,...(content.html?{'text/html':content.html}:{})})])));
  const taskHandlers=createLocalTaskHandlers(window.webContents,url,taskStore,authorizeCalendarSender);
  const eventHandlers=createLocalEventHandlers(window.webContents,url,eventStore,authorizeCalendarSender);
  for(const action of ['load','save','remove'] as const){
    ipcMain.handle(`p2:events:${action}`,async(event,...args:unknown[])=>{
      const result=await eventHandlers[action](event,...args);
      if(result.ok&&action!=='load'){
        for(const target of calendarWindows()){
          if(target===event.sender||target.isDestroyed())continue;
          try{target.send('p2:events:changed');}
          catch(error){if(!target.isDestroyed())console.warn('Local calendar refresh notification failed',error);}
        }
      }
      return result;
    });
  }
  ipcMain.handle('p2:tasks:load',taskHandlers.load);
  ipcMain.handle('p2:tasks:save',async(event,...args:unknown[])=>{
    const result=await taskHandlers.save(event,...args);
    if(result.ok)for(const target of calendarWindows()){
      if(target===event.sender||target.isDestroyed())continue;
      try{target.send('p2:tasks:changed');}catch(error){if(!target.isDestroyed())console.warn('Task refresh notification failed',error);}
    }
    return result;
  });
  ipcMain.handle(SAMPLE_SUMMARY_CHANNEL,createSampleHandler(window.webContents,url));
  const memoHandlers=createMemoHandlers(window.webContents,url,memoStore);
  const workFolderHandlers=createWorkFolderHandlers(window.webContents,url,workFoldersStore,{
   pick:async()=>{const r=await dialog.showOpenDialog(window,{title:'로컬 업무 폴더 등록',properties:['openDirectory','dontAddToRecent']});return r.canceled?undefined:r.filePaths[0];},
   openPath:path=>shell.openPath(path),openExternal:target=>shell.openExternal(target),
   confirmRemove:async name=>showRoseConfirmation(window,{title:'즐겨찾기 해제',message:`${name} 즐겨찾기를 등록 목록에서 해제할까요? 실제 폴더와 파일은 삭제되지 않습니다.`,action:'등록 해제'}),
  });
  for(const action of ['load','pick','rename','remove','reorder','open'] as const)ipcMain.handle(`p2:work-folders:${action}`,async(event,...args:unknown[])=>{
    const result=await workFolderHandlers[action](event,...args);
    if(action!=='load'&&action!=='open'&&result.ok&&result.data)desktopSurface.notifySettingsChanged();
    return result;
  });
  ipcMain.handle('p2:memo:open-url',workFolderHandlers.openMemoUrl);
  window.on('closed',()=>workFolderHandlers.dispose());window.webContents.on('will-navigate',()=>workFolderHandlers.dispose());window.webContents.on('render-process-gone',()=>workFolderHandlers.dispose());
  ipcMain.handle('p2:memo:read',memoHandlers.read);
  ipcMain.handle('p2:memo:write',memoHandlers.write);
  const finderSession=session.fromPartition('youtube-search-egress');
  finderSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));finderSession.setPermissionCheckHandler(()=>false);finderSession.on('will-download',event=>event.preventDefault());
  finderSession.webRequest.onBeforeRequest((details,callback)=>callback({cancel:details.method!=='GET'||!allowedYoutubeUrl(details.url)}));
  const finderSearch=new FinderSearchService({vault:new EncryptedYoutubeVault(join(userData,'work-data','youtube-search'),{
   available:process.platform==='win32'&&safeStorage.isEncryptionAvailable(),encrypt:text=>safeStorage.encryptString(text),decrypt:bytes=>safeStorage.decryptString(bytes)}),
   fetch:(target,init)=>finderSession.fetch(target,init),readClipboard:()=>clipboard.readText(),clearClipboard:async expected=>{if((await clipboard.readText()).trim()===expected)await clipboard.clear();},
   reviewKey:async remember=>(await showRoseConfirmation(window,{title:'클립보드의 Key를 YouTube Data API v3 전용으로 등록할까요?',message:`Google Cloud에서 YouTube Data API v3를 활성화하고 키 제한을 확인하세요. Gemini API 연결과 별도입니다. 지금은 Key만 등록하며 실제 검색·이용 권한 확인은 하지 않습니다. ${remember?'Windows 보안 저장에 암호화합니다.':'이 실행 동안 메모리에서만 사용하며 이전 YouTube 저장 Key는 제거합니다.'} 기존 AI Key는 변경하지 않습니다.`,action:'Key 등록'})),
   reviewSearch:async(query,page)=>(await showRoseConfirmation(window,{title:`YouTube 공식 API로 교육영상을 검색할까요? (${page}/3페이지)`,message:`전송할 검색어: ${query}\n\n검색어에 학생·교직원 개인정보가 없는지 확인하세요. 보관함·메모·원고는 전송하지 않습니다. YouTube Data API 할당량이 사용됩니다. 자동 추가 검색·다른 제공자 전환은 없습니다.`,action:'검색어 외부 전송'})),
   openExternal:target=>shell.openExternal(target,{activate:true}),library:async()=>(await educationVideoStore.load()).library});
  for(const [action,handler] of Object.entries(createFinderSearchHandlers(window.webContents,url,finderSearch)))ipcMain.handle(`p2:education-video:search:${action}`,handler);
  window.on('closed',()=>finderSearch.dispose());window.webContents.on('will-navigate',()=>finderSearch.dispose());window.webContents.on('render-process-gone',()=>finderSearch.dispose());app.on('will-quit',()=>finderSearch.dispose());
  const educationVideoHandlers=createEducationVideoHandlers(window.webContents,url,educationVideoStore);
  ipcMain.handle('p2:education-video:load',educationVideoHandlers.load);
  ipcMain.handle('p2:education-video:save',educationVideoHandlers.save);
  ipcMain.handle('p2:education-video:import',educationVideoHandlers.import);
  ipcMain.handle('p2:education-video:export',educationVideoHandlers.export);
  const educationVideoExport=createEducationVideoExport(window.webContents,url,educationVideoStore,{protectedRoot:userData,pick:async()=>{const r=await dialog.showSaveDialog(window,{title:'교육영상 라이브러리 JSON 저장',defaultPath:'education-video-library-v1.json',filters:[{name:'JSON',extensions:['json']}],properties:['dontAddToRecent']});return r.canceled?undefined:r.filePath;},confirm:async()=>(await showRoseConfirmation(window,{title:'선택한 기존 JSON 파일을 덮어쓸까요?',message:'저장 직전에 파일 변경 여부를 확인합니다. 기존 라이브러리와 백업은 변경하지 않습니다.',action:'덮어쓰기',danger:true}))});
  ipcMain.handle('p2:education-video:export-file',educationVideoExport.handle);
  window.webContents.on('will-navigate',()=>educationVideoExport.dispose());window.webContents.on('render-process-gone',()=>educationVideoExport.dispose());
  ipcMain.handle('p2:education-video:recover',educationVideoHandlers.recover);
  const finderCompat=createFinderCompatHandlers(window.webContents,url,educationVideoStore,{pick:async()=>{const r=await dialog.showOpenDialog(window,{title:'Finder V1/V2 JSON 선택 · 검토 후 적용',filters:[{name:'Finder JSON',extensions:['json']}],properties:['openFile','dontAddToRecent']});return r.canceled?undefined:r.filePaths[0];}});
  for(const [action,handler] of Object.entries(finderCompat))if(action!=='dispose'&&action!=='flush')ipcMain.handle(`p2:education-video:compat:${action}`,handler);
  const finderV2Export=createEducationVideoExport(window.webContents,url,educationVideoStore,{version:2,protectedRoot:userData,pick:async()=>{const r=await dialog.showSaveDialog(window,{title:'Finder V2 원본·교사·AI 기록 JSON 저장',defaultPath:'education-video-library-v2.json',filters:[{name:'JSON',extensions:['json']}],properties:['dontAddToRecent']});return r.canceled?undefined:r.filePath;},confirm:async()=>(await showRoseConfirmation(window,{title:'선택한 기존 V2 JSON 파일을 덮어쓸까요?',message:'',action:'덮어쓰기',danger:true}))});
  ipcMain.handle('p2:education-video:compat:exportV2File',finderV2Export.handle);
  window.on('closed',()=>{finderCompat.dispose();finderV2Export.dispose();});window.webContents.on('will-navigate',()=>{finderCompat.dispose();finderV2Export.dispose();});window.webContents.on('render-process-gone',()=>{finderCompat.dispose();finderV2Export.dispose();});

  const inventoryQa=new InventoryQaService({readExecutionState:()=>({packaged:app.isPackaged,devUrl:dev,optIn:process.env.INVENTORY_LOCAL_QA})},()=>process.env.INVENTORY_LOCAL_QA_PUBLIC_KEY??'');
  for(const action of INVENTORY_QA_ACTIONS)ipcMain.handle(`p2:inventory-local-qa:${action}`,inventoryQaHandler(inventoryQa,action,window.webContents,url));
  window.on('closed',()=>inventoryQa.close());window.webContents.on('will-navigate',()=>inventoryQa.close());window.webContents.on('render-process-gone',()=>inventoryQa.close());
  ipcMain.handle('p2:inventory-local-qa:status',createInventoryQaStatusHandler(window.webContents,url,{packaged:app.isPackaged,devUrl:dev,optIn:process.env.INVENTORY_LOCAL_QA}));
  ipcMain.handle('p2:inventory:load',async(event,...args:unknown[])=>{try{assertSender(event,window.webContents,url);if(args.length)throw Error('Invalid input');return {ok:true,data:await inventoryStore.load()};}catch{return {ok:false,error:{code:'STORAGE_ERROR',message:'격리된 재고를 불러오지 못했습니다. 기존 파일은 유지됩니다.',retryable:true}};}});
  ipcMain.handle('p2:inventory:save',async(event,document:unknown,...args:unknown[])=>{try{assertSender(event,window.webContents,url);if(args.length>1||(args.length===1&&args[0]!==null&&typeof args[0]!=='string'))throw Error('Invalid input');return {ok:true,data:await inventoryStore.save(document,args[0] as string|null|undefined)};}catch(error){return {ok:false,error:{code:error instanceof InventoryConflict?'CONFLICT':'STORAGE_ERROR',message:error instanceof InventoryConflict?'재고가 변경됐습니다. 다시 불러온 뒤 확인해 주세요.':'재고 기록을 저장하지 못했습니다. 기존 파일은 유지됩니다.',retryable:true}};}});
  ipcMain.handle('p2:newsletter:save-json',createNewsletterSaveHandler(window.webContents,url,{
   validate:async json=>{await callOwnedNewsletter('validateStoredNewsletter',{json,barrier:{ids:[],hashes:[]}},renderer,dev);},
   pick:async()=>{const r=await dialog.showSaveDialog(window,{title:'원고·디자인 JSON 저장',defaultPath:'newsletter.json',filters:[{name:'Newsletter JSON',extensions:['json']}]});return r.canceled?undefined:r.filePath;},
   confirm:async()=>(await showRoseConfirmation(window,{title:'선택한 JSON 파일을 덮어쓸까요?',message:'',action:'덮어쓰기',danger:true})),
  }));
  ipcMain.handle('p2:newsletter:export',createNewsletterExportHandler(window.webContents,url,{
   generate:r=>generateInOwnedWindow(r,renderer,dev),
   approve:async _summary=>showRoseConfirmation(window,{title:'보건소식지 저장',message:'현재 편집한 내용으로 파일을 저장할까요?',action:'저장하기'}),
   pick:async selection=>{if(selection==='card-pngs'){const r=await dialog.showOpenDialog(window,{title:'카드 PNG 새 묶음 폴더를 만들 위치',properties:['openDirectory']});return r.canceled?undefined:r.filePaths[0];}const png=selection==='a4-png';const r=await dialog.showSaveDialog(window,{title:'소식지 출력 저장',defaultPath:selection==='cards-pdf'?'newsletter-cards.pdf':png?'newsletter-a4.png':'newsletter-a4.pdf',filters:[{name:png?'PNG':'PDF',extensions:[png?'png':'pdf']}]});return r.canceled?undefined:r.filePath;},
   confirm:async()=>(await showRoseConfirmation(window,{title:'선택한 출력 파일을 덮어쓸까요?',message:'',action:'덮어쓰기',danger:true})),
  }));
  finishedNewsletters=new FinishedNewsletterStore(join(userData,'work-data','finished-newsletters'),async bytes=>{const image=finishedPngImage.createFromBuffer(bytes);if(image.isEmpty())throw Error('Invalid PNG');return image.getSize();});
  const newsletterRoot=app.isPackaged?join(process.resourcesPath,'newsletter'):join(app.getAppPath(),'../../resources/newsletter');
  ipcMain.handle('p2:newsletter:finished',createFinishedHandler(window.webContents,url,finishedNewsletters,{
   cancelGeneration:()=>aiService.cancel(),
   generate:(month,model,guard,options)=>aiService.generateFinishedIssue(newsletterRoot,month,model,(page,bytes)=>decodePage(finishedPngImage,page,bytes),guard,options,progress=>{
    if(!window.isDestroyed()&&!window.webContents.isDestroyed())window.webContents.send('p2:newsletter:progress',progress);
   }),
   prepare:async month=>{
    const root=newsletterRoot;
    const folder=await prepareProduction(root,join(userData,'work-data','newsletter-jobs'),month);
    if(await shell.openPath(folder))throw Error('작업 폴더 열기 실패');
    return folder;
   },
   available:()=>!quitting&&!installingRequest&&!quitConsent.id,
   approve:async page=>showRoseConfirmation(window,{title:'이 이미지의 현재 버전을 승인할까요?',message:`${FINISHED_LABELS[page as keyof typeof FINISHED_LABELS]} · 한글 문구, 학교 식별자, 삽화와 출처를 확인한 완성 이미지만 승인해 주세요. 교체한 이미지는 다시 승인이 필요합니다.`,action:'현재 버전 승인'}),
   save:async(selection,files,recheck)=>{let path:string|undefined;if(selection==='card-pngs'){const r=await dialog.showOpenDialog(window,{title:'완성 카드 PNG 저장 위치',properties:['openDirectory']});path=r.canceled?undefined:r.filePaths[0];}else{const png=selection==='a4-png';const r=await dialog.showSaveDialog(window,{title:'승인된 완성 이미지 출력',defaultPath:files[0]?.fileName,filters:[{name:png?'PNG':'PDF',extensions:[png?'png':'pdf']}]});path=r.canceled?undefined:r.filePath;}if(!path)return {saved:false};await recheck();return saveFinishedFiles(files,selection,path,async()=>{const ok=await showRoseConfirmation(window,{title:'출력 파일을 덮어쓸까요?',message:'승인된 원본으로 저장합니다.',action:'덮어쓰기',danger:true});await recheck();return ok;});},
  }));
  const projects=new NewsletterProjects(join(userData,'work-data','newsletter-projects'),async(json,barrier)=>{const normalized=await callOwnedNewsletter('validateStoredNewsletter',{json,barrier},renderer,dev);if(typeof normalized!=='string')throw Error('Invalid validated document');return normalized;});
  for(const action of PROJECT_ACTIONS)ipcMain.handle(`p2:newsletter:projects:${action}`,createProjectHandler(action,window.webContents,url,projects,async _info=>(await showRoseConfirmation(window,{title:'미리 본 원고와 디자인으로 복구할까요?',message:'현재 편집 내용은 선택한 저장 이력으로 바뀝니다. 다른 저장 이력은 남습니다. 이전 출력 승인은 복구되지 않으므로 출력 전 내용을 다시 확인해 주세요.',action:'복구하기',danger:true})),projectId=>newsletterAiAuthority.grant(newsletterAiOwnerId,`newsletter-${newsletterAiOwnerId}`,projectId)));
  // A prevented close only hides this live window. Terminal service cleanup
  // observes 'closed' (or quit/security disposal), never a tray-hide request.
  const show=()=>{if(quitting||window.isDestroyed())return;if(!onboardingComplete){if(window.isMinimized())window.restore();window.show();window.focus();return;}if(desktopSurface.isSettingsPresented()){window.webContents.send('p0:settings:close-requested',true);return;}if(desktopSurface.isToolPresented()){window.webContents.send('p0:tool:close-requested');return;}void desktopSurface.restorePaletteVisibility().catch(()=>{});};
  const persist=async()=>{
    try{await desktopStore.write(desktop);return true;}
    catch{desktop.closeBehavior='quit';refreshMenu();return false;}
  };
  const capture=()=>{if(onboardingComplete&&!window.isDestroyed()&&!window.isMinimized()&&!desktopSurface.isSettingsPresented()&&!desktopSurface.isToolPresented()){desktop.bounds=fitBounds(window.getNormalBounds(),screen.getAllDisplays().map(d=>d.workArea));desktop.maximized=window.isMaximized();}};
  const quit=()=>{if(quitting)return;quitting=true;void skillEngine.stop().catch(()=>{});updateConsent.cancel();quitConsent.seal();updates.cancel();clearInterval(updateCheckTimer);activeNotification?.close();desktopSurface.beginQuit();instructorFiles.dispose();accountHandlers.dispose();fileDrop.dispose();workFolderHandlers.dispose();recordHandlers.dispose();finderCompat.dispose();finderV2Export.dispose();finderSearch.dispose();purchaseAi?.dispose();chatgptService.dispose();aiService.dispose();inventoryQa.close();imageImport.dispose();officialImages.dispose();schoolHandlers.dispose();adminHandlers.dispose();officialFiles.dispose();educationVideoExport.dispose();specialOutputs.forEach(o=>o.dispose());purchaseExport.dispose();excelHandlers.dispose();pdfHandlers.dispose();clearTimeout(timer);capture();void persist().then(()=>Promise.allSettled([skillEngine.flush(),instructorFiles.flush(),accountHandlers.flush(),fileDrop.flush(),workFoldersStore.flush(),recordHandlers.flush(),finderSearch.flush(),finderV2Export.flush(),chatgptService.flush(),imageImport.flush(),officialImages.flush(),officialCapture.clear(),adminStore.flush(),smartLauncherStore.flush(),schoolStore.flush(),financeService.close(),store.flush(),onlineHealthRoomStore.flush(),purchaseSettingsStore.flush(),desktopStore.flush(),desktopSurfaceStore.flush(),sudari.flush(),memoStore.flush(),taskStore.flush(),eventStore.flush(),educationVideoStore.flush(),educationVideoExport.flush(),inventoryStore.flush(),projects.flush(),finishedNewsletters?.flush(),excelService.flush(),officialService.flush(),purchaseExport.flush(),...specialOutputs.map(o=>o.flush())])).then(results=>{
    if(results.some(result=>result.status==='rejected'))console.error('A data store failed to flush during shutdown');
  }).finally(()=>workspaceProduct.dispose()).finally(()=>{tray?.destroy();app.quit();}).catch(()=>console.error('Shutdown cleanup failed'));};
  const requestQuit=()=>{
    if(quitting||quitConsent.id||installingRequest)return;
    void protectWorkWindows().then(approved=>{if(approved&&quitConsent.canCommit())quit();});
  };
  const checkForUpdates=()=>{
    void routeUpdate(true).catch(()=>{});
    const phase=updates.status().phase;
    if(phase!=='available'&&phase!=='downloading'&&phase!=='ready'&&phase!=='installing')void updates.check();
  };
  const mayShowSudari=()=>!quitting&&!BrowserWindow.getAllWindows().some(candidate=>candidate.isVisible()&&candidate.isFullScreen());
  for(const action of ['read','save','claim','updates','quit','capture','assistant'] as const){
    ipcMain.handle(`p0:sudari:${action}`,(event,...args:unknown[])=>{
      desktopSurface.assertPaletteSender(event);
      if(quitting||args.length!==(action==='save'||action==='claim'?1:0))throw Error('Invalid SUDARI action');
      switch(action){
        case 'assistant':return assistantLauncher.show(event.sender);
        case 'read':return sudari.preferences();
        case 'save':return sudari.save(args[0]);
        case 'claim':return sudari.claim(args[0],async()=>mayShowSudari()&&await systemAllowsSudariNotice()&&mayShowSudari());
        case 'updates':return checkForUpdates();
        case 'quit':return requestQuit();
        case 'capture':return desktopSurface.openOfficialCapture(event);
      }
    });
  }
  ipcMain.handle('p0:sudari:status',(event,...args:unknown[])=>{
    desktopSurface.assertPaletteSender(event);
    if(args.length)throw Error('Invalid SUDARI status request');
    const state=updates.status();
    return {version:['available','downloading','ready'].includes(state.phase)?state.nextVersion??null:null,suppressed:!mayShowSudari()};
  });
  for(const action of ['status','check','download','cancel','install','answer'] as const){
    ipcMain.handle(`p0:sudari:update:${action}`,async(event,...args:unknown[])=>{
      const owner=desktopSurface.assertSudariUpdateSender(event);
      const preferences=await sudari.preferences();
      if(quitting||owner.isDestroyed()||!preferences.enabled||preferences.hidden||args.length!==(action==='answer'?2:0))throw Error('Invalid SUDARI update request');
      switch(action){
        case 'status':return {
          state:{...updates.status(),confirmationId:confirmationOwner===owner?updateConsent.id:undefined},
          outcome:previousUpdateOutcome,presentation,
          suppressed:!mayShowSudari()||preferences.pausedUntil>Date.now(),
        };
        case 'install':return requestInstall(owner);
        case 'answer':
          if(confirmationOwner!==owner||!updateConsent.answer(args[0],args[1]))throw Error('Invalid or expired installation response');
          return;
        default:return updates[action]();
      }
    });
  }
  const notifySudari=()=>desktopSurface.notifySudariStatus();
  app.on('browser-window-created',(_event,created)=>{
    created.on('enter-full-screen',notifySudari);
    created.on('leave-full-screen',notifySudari);
  });
  window.on('enter-full-screen',notifySudari);
  window.on('leave-full-screen',notifySudari);
  const refreshMenu=()=>{
    const items:Electron.MenuItemConstructorOptions[]=[
      {label:'바탕화면 다시 표시',click:show},
      {type:'separator'},
      {label:'업데이트 확인',click:checkForUpdates},
      ...(updates.status().phase==='available'||updates.status().phase==='ready'?[{label:'새 버전 보기',click:()=>{void routeUpdate(true).catch(()=>{});}} satisfies Electron.MenuItemConstructorOptions]:[]),
      {type:'separator'},{label:'완전 종료',click:requestQuit}
    ];
    tray?.setContextMenu(Menu.buildFromTemplate(items));
    Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'창',submenu:items}]));
  };
  refreshUpdateMenu=refreshMenu;
  try{const icon=nativeImage.createFromPath(join(app.getAppPath(),'tray.png'));if(icon.isEmpty())throw Error('No tray icon');tray=new Tray(icon);tray.setToolTip(PRODUCT_NAME);tray.on('double-click',show);}catch{desktop.closeBehavior='quit';}
  refreshMenu();
  window.setAutoHideMenuBar(true);window.setMenuBarVisibility(false);
  const updateCheckTimer=setInterval(()=>{if(quitting)return;const phase=updates.status().phase;if(phase==='idle'||phase==='current'||phase==='available'||phase==='failed')void updates.check();},UPDATE_CHECK_INTERVAL_MS);
  updateCheckTimer.unref();
  const changed=()=>{if(desktopSurface.isSettingsPresented()||desktopSurface.isToolPresented())return;clearTimeout(timer);timer=setTimeout(()=>{if(desktopSurface.isSettingsPresented()||desktopSurface.isToolPresented())return;capture();void persist();},250);};
  window.on('move',changed);window.on('resize',changed);window.on('maximize',changed);window.on('unmaximize',changed);
  const adjust=()=>{const bounds=fitBounds(window.getNormalBounds(),screen.getAllDisplays().map(d=>d.workArea));window.setBounds(bounds);changed();};
  screen.on('display-added',adjust);screen.on('display-removed',adjust);screen.on('display-metrics-changed',adjust);

  window.once('ready-to-show',()=>{if(!onboardingComplete)return;if(desktop.maximized)window.maximize();if(!desktopSurface.isPaletteMode())window.show();});
  window.on('close',event=>{if(quitting)return;event.preventDefault();if(desktopSurface.isSettingsPresented()){window.webContents.send('p0:settings:close-requested');return;}if(desktopSurface.isToolPresented()){window.webContents.send('p0:tool:close-requested');return;}if(desktopSurface.isPaletteMode()){capture();window.hide();void persist().then(ok=>{if(!ok)show();});}else if(desktop.closeBehavior==='tray'&&tray){capture();window.hide();void persist().then(ok=>{if(!ok)show();});}else requestQuit();});
  app.on('before-quit',event=>{if(!quitting){event.preventDefault();requestQuit();}});
  if(process.platform==='win32'){
    window.on('query-session-end',event=>{
      if(quitting||event.reasons.includes('critical'))return;
      event.preventDefault();
      requestQuit();
    });
    window.on('session-end',quit);
  }
  app.on('window-all-closed',quit);
  await window.loadURL(url);
  let paletteStarted=false;
  while(!paletteStarted&&!quitting){
    try{await desktopSurface.start();paletteStarted=true;}
    catch{
      const choice=await dialog.showMessageBox({type:'error',title:'Desktop Palette 시작 오류',message:'Desktop Palette를 열지 못했습니다.',detail:'기존 설정과 업무 자료는 그대로 유지됩니다. 다시 시도하거나 BOGUNON DESK를 정상 종료할 수 있습니다.',buttons:['다시 시도','종료'],defaultId:0,cancelId:1,noLink:true});
      if(choice.response===1){requestQuit();break;}
    }
  }
  if(!onboardingComplete&&!window.isDestroyed()){
    const area=screen.getPrimaryDisplay().workArea;
    const width=Math.min(720,area.width),height=Math.min(650,area.height);
    window.setBounds({x:area.x+Math.floor((area.width-width)/2),y:area.y+Math.floor((area.height-height)/2),width,height});
    window.setMenuBarVisibility(false);
    window.show();window.focus();
  }
  instanceActivation.ready(()=>activateExistingInstance({window,quitting:()=>quitting,onboardingComplete:()=>onboardingComplete,paletteMode:()=>desktopSurface.isPaletteMode(),restorePalette:()=>desktopSurface.restorePaletteVisibility()}));
  if(previousUpdateOutcome)void routeUpdate(false).catch(()=>{});
  if(updates.status().phase==='idle')setTimeout(()=>{if(!quitting)void updates.check();},30000).unref();
  }).catch((error: unknown)=>{ console.error('Electron P0 startup failed:', error instanceof Error ? error.message : 'unknown'); app.exit(1); });
}
