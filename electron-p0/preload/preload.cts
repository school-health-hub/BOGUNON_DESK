// Keep sandbox preload self-contained; checked against calendar-release.ts by regression test.
const GOOGLE_CALENDAR_ENABLED = true;
import type {SchoolQuery,SchoolSelection} from '../school-protocol.js';
import type {AdminDocument,AdminEnvironment,AdminSystem,LeaveDraft,AdminMapping,AdminSelection} from '../admin-protocol.js';
import type {FinanceIdentity,IncomeRecord,Phase2Data} from '../finance-protocol.js';
import type {InventoryQaApi} from '../inventory-qa-protocol.js';
import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from 'electron';
import type { P0Bridge, P0Settings, WorkBridge, SyntheticSummaryRequest, MemoDocument, NewsletterExportRequest, NewsletterProjectsBridge, PurchaseClipboardRequest, PurchaseCsvMappingRequest, PurchaseExportRequest, SettlementRequest, EdufineRequest, EducationVideoLibraryItem,InventoryDocument,OfficialDocumentSave,AiConnect,AiRequest } from '../protocol.js';
import type {PaletteToolId} from '../palette-protocol.js';
if (!process.sandboxed || !process.contextIsolated) throw new Error('PoC requires a sandboxed isolated preload');
const bridge: P0Bridge = Object.freeze({
  info: () => ipcRenderer.invoke('p0:info'),
  onlineHealthRoom:Object.freeze({read:()=>ipcRenderer.invoke('p0:online-health-room:read'),save:(value:import('../online-health-room-protocol.js').OnlineHealthRoomSettings)=>ipcRenderer.invoke('p0:online-health-room:save',value),test:(url:string)=>ipcRenderer.invoke('p0:online-health-room:test',url),open:()=>ipcRenderer.invoke('p0:online-health-room:open'),onChanged:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p0:online-health-room:changed',callback);return()=>ipcRenderer.removeListener('p0:online-health-room:changed',callback);}}),
  updates:Object.freeze({status:()=>ipcRenderer.invoke('p0:update:status'),check:()=>ipcRenderer.invoke('p0:update:check'),download:()=>ipcRenderer.invoke('p0:update:download'),cancel:()=>ipcRenderer.invoke('p0:update:cancel'),install:()=>ipcRenderer.invoke('p0:update:install'),onState:(listener:(state:import('../protocol.js').P0UpdateState)=>void)=>{const callback=(_event:IpcRendererEvent,state:import('../protocol.js').P0UpdateState)=>listener(state);ipcRenderer.on('p0:update:state',callback);return()=>ipcRenderer.removeListener('p0:update:state',callback);}}),
  readSettings: () => ipcRenderer.invoke('p0:read-settings'),
  writeSettings: (settings: P0Settings) => ipcRenderer.invoke('p0:write-settings',settings),
  desktopSurface:Object.freeze({read:()=>ipcRenderer.invoke('p0:desktop-surface:read'),write:(mode:import('../desktop-surface-protocol.js').DesktopSurfaceMode)=>ipcRenderer.invoke('p0:desktop-surface:write',mode),placeBoard:(placement:import('../desktop-surface-protocol.js').BoardPlacement)=>ipcRenderer.invoke('p0:desktop-surface:place-board',placement),setWorkspaceWidth:(preset:import('../desktop-surface-protocol.js').WorkspaceWidthPreset|null)=>ipcRenderer.invoke('p0:desktop-surface:set-width',preset)}),
  completeOnboarding:(mode:'window'|'palette')=>ipcRenderer.invoke('p0:onboarding:complete',mode),
  onOpenSettings:(listener:(returnToPalette:boolean,category?:'onlineHealthRoom'|'school'|'ai')=>void)=>{const callback=(_event:IpcRendererEvent,returnToPalette:unknown,category:unknown)=>listener(returnToPalette===true,category==='onlineHealthRoom'||category==='school'||category==='ai'?category:undefined);ipcRenderer.on('p0:open-settings',callback);return()=>ipcRenderer.removeListener('p0:open-settings',callback);},
  onAppQuitRequested:(listener:(id:string)=>void)=>{const callback=(_event:IpcRendererEvent,id:unknown)=>{if(typeof id==='string')listener(id);};ipcRenderer.on('p0:quit:request',callback);return()=>ipcRenderer.removeListener('p0:quit:request',callback);},
  windowsStartup:()=>ipcRenderer.invoke('p0:windows-startup:read'),
  setWindowsStartup:(enabled:boolean)=>ipcRenderer.invoke('p0:windows-startup:set',enabled),
  reportNewsletterPending:(pending:boolean)=>ipcRenderer.send('p0:quit:newsletter-pending',pending),
  appQuitReady:()=>ipcRenderer.invoke('p0:quit:ready'),
  resolveAppQuit:(id:string,approved:boolean)=>ipcRenderer.invoke('p0:quit:resolve',id,approved),
  onSettingsCloseRequested:(listener:(keepWorkspace:boolean)=>void)=>{const callback=(_event:IpcRendererEvent,keepWorkspace:unknown)=>listener(keepWorkspace===true);ipcRenderer.on('p0:settings:close-requested',callback);return()=>ipcRenderer.removeListener('p0:settings:close-requested',callback);},
  settingsReady:()=>ipcRenderer.invoke('p0:settings:ready'),
  settingsDismissed:(keepWorkspace=false)=>ipcRenderer.invoke('p0:settings:dismissed',keepWorkspace),
  onOpenTool:(listener:(tool:PaletteToolId,returnToPalette:boolean)=>void)=>{const callback=(_event:IpcRendererEvent,tool:PaletteToolId,returnToPalette:unknown)=>listener(tool,returnToPalette===true);ipcRenderer.on('p0:open-tool',callback);return()=>ipcRenderer.removeListener('p0:open-tool',callback);},
  toolRendererReady:()=>ipcRenderer.invoke('p0:tool:renderer-ready'),
  onToolCloseRequested:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p0:tool:close-requested',callback);return()=>ipcRenderer.removeListener('p0:tool:close-requested',callback);},
  toolReady:()=>ipcRenderer.invoke('p0:tool:ready'),
  toolDismissed:()=>ipcRenderer.invoke('p0:tool:dismissed'),
});
contextBridge.exposeInMainWorld('electronP0',bridge);

const projectCall=async(channel:string,...args:unknown[])=>{try{return await ipcRenderer.invoke(channel,...args);}catch{return {ok:false as const,error:{code:'STORAGE_ERROR' as const,message:'프로젝트 연결에 실패했습니다.',retryable:true}};}};
const projects:NewsletterProjectsBridge=Object.freeze({
 list:()=>projectCall('p2:newsletter:projects:list'),
 load:r=>projectCall('p2:newsletter:projects:load',r),
 save:r=>projectCall('p2:newsletter:projects:save',r),
 history:r=>projectCall('p2:newsletter:projects:history',r),
 preview:r=>projectCall('p2:newsletter:projects:preview',r),
 restore:r=>projectCall('p2:newsletter:projects:restore',r),
});
const newsletterAi:import('../newsletter-ai-bridge.js').NewsletterAiBridge=Object.freeze({
 status:()=>projectCall('p2:newsletter:ai:status'),
 selectConnection:request=>projectCall('p2:newsletter:ai:selectConnection',request),
 proposeText:request=>projectCall('p2:newsletter:ai:proposeText',request),
 generateImageCandidate:request=>projectCall('p2:newsletter:ai:generateImageCandidate',request),
 cancel:request=>projectCall('p2:newsletter:ai:cancel',request),
 discardCandidate:request=>projectCall('p2:newsletter:ai:discardCandidate',request),
 previewCandidate:request=>projectCall('p2:newsletter:ai:previewCandidate',request),
 commitCandidateAsset:request=>projectCall('p2:newsletter:ai:commitCandidateAsset',request),
 commitCandidateAssets:request=>projectCall('p2:newsletter:ai:commitCandidateAssets',request),
 loadProjectAssets:request=>projectCall('p2:newsletter:ai:loadProjectAssets',request),
});
const inventoryBusiness:InventoryQaApi=Object.freeze<InventoryQaApi>({
 login:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:login',input),
 logout:()=>ipcRenderer.invoke('p2:inventory-local-qa:logout'),
 authState:()=>ipcRenderer.invoke('p2:inventory-local-qa:authState'),
 dispose:()=>ipcRenderer.invoke('p2:inventory-local-qa:dispose'),
 selectSchool:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:selectSchool',input),
 listItems:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:listItems',input),
 itemDetail:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:itemDetail',input),
 movements:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:movements',input),
 purchaseBatches:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:purchaseBatches',input),
 purchaseProgress:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:purchaseProgress',input),
 registerItem:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:registerItem',input),
 prepare:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:prepare',input),
 execute:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:execute',input),
 discard:(input)=>ipcRenderer.invoke('p2:inventory-local-qa:discard',input),
});
const workFolders:import('../work-folders-protocol.js').WorkFoldersBridge=Object.freeze({
 load:()=>projectCall('p2:work-folders:load'),
 pick:request=>projectCall('p2:work-folders:pick',request),
 rename:request=>projectCall('p2:work-folders:rename',request),
 remove:request=>projectCall('p2:work-folders:remove',request),
 reorder:request=>projectCall('p2:work-folders:reorder',request),
 open:request=>projectCall('p2:work-folders:open',request),
});
const documentProcessing:import('../product-document-protocol.js').ProductDocumentBridge=Object.freeze({
 getCapabilities:()=>projectCall('p2:document-engine:capabilities'),
 selectInput:(input:import('../product-document-protocol.js').ProductDocumentSelectInput)=>projectCall('p2:document-engine:selectInput',input),
 selectOutput:(input:import('../product-document-protocol.js').ProductDocumentSelectOutput)=>projectCall('p2:document-engine:selectOutput',input),
 readDocument:(input:import('../product-document-protocol.js').ProductDocumentRead)=>projectCall('p2:document-engine:read',input),
 createHwpx:(input:import('../product-document-protocol.js').ProductDocumentCreateHwpx)=>projectCall('p2:document-engine:createHwpx',input),
 editHwpxCopy:(input:import('../product-document-protocol.js').ProductDocumentEditHwpx)=>projectCall('p2:document-engine:editHwpxCopy',input),
 cancelJob:(input:import('../product-document-protocol.js').ProductDocumentJob)=>projectCall('p2:document-engine:cancel',input),
 getJobStatus:(input:import('../product-document-protocol.js').ProductDocumentJob)=>projectCall('p2:document-engine:status',input),
});
contextBridge.exposeInMainWorld('electronDocuments',documentProcessing);
const work: WorkBridge = Object.freeze({account:Object.freeze({status:()=>projectCall('p2:account:status'),signIn:()=>projectCall('p2:account:signIn'),signOut:()=>projectCall('p2:account:signOut'),cancel:()=>projectCall('p2:account:cancel'),refresh:()=>projectCall('p2:account:refresh'),applySchool:(input:import('../account-protocol.js').AccountApply)=>projectCall('p2:account:applySchool',input),onReview:(listener:(review:import('../account-protocol.js').AccountReview)=>void)=>{const callback=(_event:unknown,review:import('../account-protocol.js').AccountReview)=>listener(review);ipcRenderer.on('p2:account:review',callback);return()=>ipcRenderer.removeListener('p2:account:review',callback);},answerReview:(answer:Readonly<{id:string;accepted:boolean}>)=>ipcRenderer.send('p2:account:review-response',answer)}),events:Object.freeze<import('../local-events.js').LocalEventsBridge>({load:()=>projectCall('p2:events:load'),save:input=>projectCall('p2:events:save',input),remove:input=>projectCall('p2:events:remove',input),onChange:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p2:events:changed',callback);return()=>ipcRenderer.removeListener('p2:events:changed',callback);}}),fileDrop:Object.freeze<import('../file-drop-protocol.js').FileDropBridge>({status:()=>projectCall('p2:drop:status'),onOffer:listener=>{const callback=(_event:unknown,result:import('../protocol.js').IpcResult<import('../file-drop-protocol.js').DropOffer>)=>listener(result);ipcRenderer.on('p2:drop:offer',callback);return()=>{ipcRenderer.removeListener('p2:drop:offer',callback);};},approve:request=>projectCall('p2:drop:approve',request),cancel:request=>projectCall('p2:drop:cancel',request),official:request=>projectCall('p2:drop:official',request),record:request=>projectCall('p2:drop:record',request),purchase:request=>projectCall('p2:drop:purchase',request),images:request=>projectCall('p2:drop:images',request)}),workFolders,memoLinks:Object.freeze({open:(request:{url:string})=>projectCall('p2:memo:open-url',request)}),recordHelper:Object.freeze({pick:()=>projectCall('p2:record:pick'),cancelImport:()=>projectCall('p2:record:cancelImport'),generateReviewed:(request:import('../record-helper-protocol.js').RecordReviewedRequest)=>projectCall('p2:record:generateReviewed',request),cancelAi:(request:{reportId:string})=>projectCall('p2:record:cancelAi',request),clear:()=>projectCall('p2:record:clear')}),chatgpt:Object.freeze({status:()=>projectCall('p2:chatgpt:status'),signIn:()=>projectCall('p2:chatgpt:signIn'),refreshModels:()=>projectCall('p2:chatgpt:refreshModels'),selectModel:(input:{model:string})=>projectCall('p2:chatgpt:selectModel',input),acknowledge:()=>projectCall('p2:chatgpt:acknowledge'),disconnect:()=>projectCall('p2:chatgpt:disconnect'),generate:(input:import('../chatgpt-protocol.js').ChatGptRequest)=>projectCall('p2:chatgpt:generate',input),cancel:()=>projectCall('p2:chatgpt:cancel')}),tasks:Object.freeze({load:()=>projectCall('p2:tasks:load'),save:(document:import('../local-tasks.js').LocalTaskDocument,expectedRevision:number)=>projectCall('p2:tasks:save',document,expectedRevision),onChange:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p2:tasks:changed',callback);return()=>ipcRenderer.removeListener('p2:tasks:changed',callback);}}),inventoryLocalQa:Object.freeze({business:inventoryBusiness,status:()=>projectCall("p2:inventory-local-qa:status")}),officialImages:Object.freeze<import('../protocol.js').OfficialImageBridge>({take:()=>projectCall('p2:official-images:take'),pick:()=>projectCall('p2:official-images:pick'),paste:()=>projectCall('p2:official-images:paste'),prepare:input=>projectCall('p2:official-images:prepare',input),analyze:input=>projectCall('p2:official-images:analyze',input),cancel:()=>projectCall('p2:official-images:cancel'),clear:()=>projectCall('p2:official-images:clear')}),officialDocument:Object.freeze({pick:()=>projectCall('p2:official-document:pick'),save:(document:OfficialDocumentSave)=>projectCall('p2:official-document:save',document),cancel:()=>projectCall('p2:official-document:cancel')}),school:Object.freeze({load:()=>projectCall('p2:school:load'),search:(input:SchoolQuery)=>projectCall('p2:school:search',input),select:(input:SchoolSelection)=>projectCall('p2:school:select',input),cancel:()=>projectCall('p2:school:cancel')}),admin:Object.freeze({smartLauncher:Object.freeze({catalog:()=>projectCall('p2:admin:smartLauncherCatalog'),load:()=>projectCall('p2:admin:smartLauncherLoad'),toggleFavorite:(id:import('../smart-work-launcher.js').WorkActionId,revision:number)=>projectCall('p2:admin:smartLauncherToggleFavorite',id,revision),reorderFavorites:(ids:readonly import('../smart-work-launcher.js').WorkActionId[],revision:number)=>projectCall('p2:admin:smartLauncherReorderFavorites',ids,revision),setRecentEnabled:(enabled:boolean,revision:number)=>projectCall('p2:admin:smartLauncherSetRecentEnabled',enabled,revision),clearRecent:(revision:number)=>projectCall('p2:admin:smartLauncherClearRecent',revision),launch:(id:import('../smart-work-launcher.js').WorkActionId)=>projectCall('p2:admin:smartLauncherLaunch',id)}),schoolAddresses:()=>projectCall('p2:admin:schoolAddresses'),applySchoolAddresses:(request:import('../school-launcher.js').ApplySchoolAddresses)=>projectCall('p2:admin:applySchoolAddresses',request),checkSystem:(system:import('../admin-protocol.js').AdminSystem|'evpn')=>projectCall('p2:admin:checkSystem',system),openEvpn:()=>projectCall('p2:admin:openEvpn'),setEnvironment:(environment:AdminEnvironment,revision:number)=>projectCall('p2:admin:setEnvironment',environment,revision),load:()=>projectCall('p2:admin:load'),save:(document:AdminDocument,revision:number)=>projectCall('p2:admin:save',document,revision),openSystem:(system:AdminSystem)=>projectCall('p2:admin:openSystem',system),copyDraft:(draft:LeaveDraft)=>projectCall('p2:admin:copyDraft',draft),pickTable:()=>projectCall('p2:admin:pickTable'),cancel:()=>projectCall('p2:admin:cancel'),close:()=>projectCall('p2:admin:close'),mapTable:(input:AdminMapping)=>projectCall('p2:admin:mapTable',input),copyRows:(input:AdminSelection)=>projectCall('p2:admin:copyRows',input),exportRows:(input:AdminSelection)=>projectCall('p2:admin:exportRows',input)}),finance:Object.freeze({status:()=>projectCall('p2:finance:status'),load:()=>projectCall('p2:finance:load'),createIncome:(input:{expected:FinanceIdentity;entry:IncomeRecord})=>projectCall('p2:finance:createIncome',input),updateIncome:(input:{expected:FinanceIdentity;entry:IncomeRecord})=>projectCall('p2:finance:updateIncome',input),deleteIncome:(input:{expected:FinanceIdentity;id:string})=>projectCall('p2:finance:deleteIncome',input),replacePhase2:(input:{expected:FinanceIdentity;phase2:Phase2Data})=>projectCall('p2:finance:replacePhase2',input),exportBackup:(input:{expected:FinanceIdentity;password:string})=>projectCall('p2:finance:exportBackup',input),selectBackup:()=>projectCall('p2:finance:selectBackup'),inspectBackup:(input:{token:string;password:string})=>projectCall('p2:finance:inspectBackup',input),restoreBackup:(input:{token:string;confirmDatasetChange:boolean})=>projectCall('p2:finance:restoreBackup',input),cancelBackup:(input:{token:string})=>projectCall('p2:finance:cancelBackup',input),close:()=>projectCall('p2:finance:close')}),ai:Object.freeze({openWriter:(input:import('../low-writer-protocol.js').WriterOptions)=>projectCall('p2:ai:openWriter',input),safety:Object.freeze<import('../main/ai-safety/protocol.js').AiSafetyBridge>({prepare:input=>projectCall('p2:ai:safetyPrepare',input),approve:input=>projectCall('p2:ai:safetyApprove',input),execute:input=>projectCall('p2:ai:safetyExecute',input),cancel:()=>projectCall('p2:ai:safetyCancel')}),status:()=>projectCall('p2:ai:status'),connectFromClipboard:(input:AiConnect)=>projectCall('p2:ai:connectFromClipboard',input),restore:()=>projectCall('p2:ai:restore'),selectModel:(input:{model:string})=>projectCall('p2:ai:selectModel',input),disconnect:()=>projectCall('p2:ai:disconnect'),cancel:()=>projectCall('p2:ai:cancel'),generate:(input:AiRequest)=>projectCall('p2:ai:generate',input)}),inventory:Object.freeze({load:()=>projectCall('p2:inventory:load'),save:(document:InventoryDocument,expectedUpdatedAt?:string|null)=>expectedUpdatedAt===undefined?projectCall('p2:inventory:save',document):projectCall('p2:inventory:save',document,expectedUpdatedAt)}),educationVideo:Object.freeze({compat:Object.freeze({loadV2:()=>projectCall('p2:education-video:compat:loadV2'),prepareImport:()=>projectCall('p2:education-video:compat:prepareImport'),applyImport:(request:import('../finder-v2-protocol.js').FinderImportApply)=>projectCall('p2:education-video:compat:applyImport',request),discardImport:()=>projectCall('p2:education-video:compat:discardImport'),editV2:(request:import('../finder-v2-protocol.js').FinderV2Edit)=>projectCall('p2:education-video:compat:editV2',request),exportV2File:()=>projectCall('p2:education-video:compat:exportV2File')}),searchProvider:Object.freeze({status:()=>projectCall('p2:education-video:search:status'),connectFromClipboard:(input:{remember:boolean})=>projectCall('p2:education-video:search:connectFromClipboard',input),restore:()=>projectCall('p2:education-video:search:restore'),disconnect:()=>projectCall('p2:education-video:search:disconnect'),search:(input:import('../finder-search-protocol.js').FinderSearchRequest)=>projectCall('p2:education-video:search:search',input),cancel:()=>projectCall('p2:education-video:search:cancel'),openVideo:(input:{videoId:string})=>projectCall('p2:education-video:search:openVideo',input)}),exportFile:()=>projectCall('p2:education-video:export-file'),load:()=>projectCall('p2:education-video:load'),save:(item:EducationVideoLibraryItem)=>projectCall('p2:education-video:save',item),import:(json:string)=>projectCall('p2:education-video:import',json),export:()=>projectCall('p2:education-video:export'),recover:()=>projectCall('p2:education-video:recover')}),purchase:Object.freeze({settings:Object.freeze({load:()=>projectCall('p2:purchase:settings:load'),save:(document:import('../purchase-settings-protocol.js').PurchaseSettingsDocument,expectedRevision:number)=>projectCall('p2:purchase:settings:save',document,expectedRevision)}),images:Object.freeze({ai:Object.freeze({connections:()=>projectCall('p2:purchase:images:ai:connections'),prepare:(input:import('../purchase-ai-protocol.js').ImageAiPrepare)=>projectCall('p2:purchase:images:ai:prepare',input),execute:(input:{preparedId:string})=>projectCall('p2:purchase:images:ai:execute',input),cancel:()=>projectCall('p2:purchase:images:ai:cancel')}),pick:()=>projectCall('p2:purchase:images:pick'),preview:(request:import('../purchase-image-protocol.js').ImagePreviewRequest)=>projectCall('p2:purchase:images:preview',request),analyze:(request:{readonly token:string;readonly settings?:readonly import('../purchase-image-protocol.js').ImageProcessing[]})=>projectCall('p2:purchase:images:analyze',request),cancel:()=>projectCall('p2:purchase:images:cancel')}),previewSettlement:(r:SettlementRequest)=>projectCall('p2:purchase:settlement:preview',r),exportSettlement:(r:SettlementRequest)=>projectCall('p2:purchase:settlement:export',r),previewEdufine:(r:EdufineRequest)=>projectCall('p2:purchase:edufine:preview',r),exportEdufine:(r:EdufineRequest)=>projectCall('p2:purchase:edufine:export',r),exportItems:(request:PurchaseExportRequest)=>projectCall('p2:purchase:export',request),pickPdf:()=>projectCall('p2:purchase:pdf:pick'),cancelPdf:()=>projectCall('p2:purchase:pdf:cancel'),mapPdf:(request:PurchaseCsvMappingRequest)=>projectCall('p2:purchase:pdf:map',request),pickExcel:()=>projectCall('p2:purchase:excel:pick'),cancelExcel:()=>projectCall('p2:purchase:excel:cancel'),mapExcel:(request:PurchaseCsvMappingRequest)=>projectCall('p2:purchase:excel:map',request),pickCsv:()=>projectCall('p2:purchase:csv:pick'),cancelCsv:()=>projectCall('p2:purchase:csv:cancel'),mapCsv:(request:PurchaseCsvMappingRequest)=>projectCall('p2:purchase:csv:map',request),copy:(request:PurchaseClipboardRequest)=>projectCall('p2:purchase:copy',request)}),sample:Object.freeze({
  summarize: async (request:SyntheticSummaryRequest) => {
    try{return await ipcRenderer.invoke('p2:sample:summary',request);}
    catch{return {ok:false as const,error:{code:'INTERNAL_ERROR' as const,message:'샘플 연결을 완료하지 못했습니다.',retryable:true}};}
  },
}),newsletter:Object.freeze({finished:Object.freeze({
 onProgress:(listener:(event:import('../finished-newsletter-protocol.js').IssueProgress)=>void)=>{
  const callback=(_event:IpcRendererEvent,progress:import('../finished-newsletter-protocol.js').IssueProgress)=>listener(progress);
  ipcRenderer.on('p2:newsletter:progress',callback);
  return ()=>{ipcRenderer.removeListener('p2:newsletter:progress',callback);};
 },
 call:(request:import('../finished-newsletter-protocol.js').FinishedRequest)=>projectCall('p2:newsletter:finished',request)}),projects,ai:newsletterAi,exportOutput:async(request:NewsletterExportRequest)=>{try{return await ipcRenderer.invoke('p2:newsletter:export',request);}catch{return {ok:false as const,error:{code:'STORAGE_ERROR' as const,message:'출력 연결에 실패했습니다.',retryable:true}};}},saveJson:async(request:{readonly json:string})=>{try{return await ipcRenderer.invoke('p2:newsletter:save-json',request);}catch{return {ok:false as const,error:{code:'STORAGE_ERROR' as const,message:'JSON 저장 연결을 완료하지 못했습니다.',retryable:true}};}}}),memo:Object.freeze({
  read:async()=>{try{return await ipcRenderer.invoke('p2:memo:read');}catch{return {ok:false as const,error:{code:'STORAGE_ERROR' as const,message:'메모 연결을 완료하지 못했습니다.',retryable:true}};}},
  write:async(document:MemoDocument)=>{try{return await ipcRenderer.invoke('p2:memo:write',document);}catch{return {ok:false as const,error:{code:'STORAGE_ERROR' as const,message:'메모 연결을 완료하지 못했습니다.',retryable:true}};}},
})});
contextBridge.exposeInMainWorld('electronWork',work);
if(GOOGLE_CALENDAR_ENABLED){
const googleCalendar = Object.freeze({
  status: () => ipcRenderer.invoke('p2:google-calendar:status'),
  connect: () => ipcRenderer.invoke('p2:google-calendar:connect'),
  cancel: () => ipcRenderer.invoke('p2:google-calendar:cancel'),
  disconnect: () => ipcRenderer.invoke('p2:google-calendar:disconnect'),
  reconnect: () => ipcRenderer.invoke('p2:google-calendar:reconnect'),
  switchAccount: () => ipcRenderer.invoke('p2:google-calendar:switchAccount'),
  refreshStatus: () => ipcRenderer.invoke('p2:google-calendar:refreshStatus'),
} satisfies import('../google-calendar-protocol.js').GoogleCalendarBridge);
contextBridge.exposeInMainWorld('electronGoogleCalendar', googleCalendar);
contextBridge.exposeInMainWorld('electronGoogleCalendarPrivacy', Object.freeze({
  open: (): Promise<void> => ipcRenderer.invoke('p2:google-calendar:open-privacy'),
}));
contextBridge.exposeInMainWorld('electronGoogleCalendarWrite', Object.freeze({
  submit: (command: import('../renderer/google-calendar/write-model.js').GoogleWriteCommand) =>
    ipcRenderer.invoke('p2:google-calendar:write', command),
}));
contextBridge.exposeInMainWorld('electronGoogleCalendarRead', Object.freeze({
  calendars: () => ipcRenderer.invoke('p2:google-calendar-read:calendars'),
  events: (calendarId: string, range: import('../renderer/google-calendar/read-model.js').CalendarRange) =>
    ipcRenderer.invoke('p2:google-calendar-read:events', calendarId, range),
  instances: (calendarId: string, range: import('../renderer/google-calendar/read-model.js').CalendarRange, masterId: string) =>
    ipcRenderer.invoke('p2:google-calendar-read:events', calendarId, range, masterId),
  event: (calendarId: string, eventId: string) => ipcRenderer.invoke('p2:google-calendar-read:event', calendarId, eventId),
}));

}

// File paths never cross the main-world bridge. Only trusted native File drops enter this private channel.
if(typeof window!=='undefined'&&typeof document!=='undefined'&&process.isMainFrame!==false&&webUtils){
 const files=(e:DragEvent)=>e.dataTransfer&&Array.from(e.dataTransfer.types).includes('Files');
 window.addEventListener('dragover',e=>{if(files(e)){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy';}},true);
 window.addEventListener('drop',e=>{
  if(!files(e))return;e.preventDefault();e.stopImmediatePropagation();
  if(!e.isTrusted)return;
  let paths:string[]=[];try{const selected=Array.from(e.dataTransfer!.files);if(!selected.length||selected.length>50)throw Error();paths=selected.map(file=>{const path=webUtils.getPathForFile(file);if(!path)throw Error();return path;});}catch{paths=[];}
  void projectCall('p2:drop:stage',paths);
 },true);
}

// Canonical WEB handoff: no tokens, URLs, browser cookies or caller-selected identities.
contextBridge.exposeInMainWorld('electronWorkspaceWeb',Object.freeze({
 status:()=>ipcRenderer.invoke('p2:workspace-web:status'),
 open:(destination:import('../workspace-web-protocol.js').WorkspaceWebDestination)=>ipcRenderer.invoke('p2:workspace-web:open',destination),
}));
// Direct WEB transport stays in Main; this bridge never exposes tokens or session grants.
const desktopMethods={"school":["state","signIn","signOut","findSchool","selectSchool","refresh","requestJoin","requestSpace","withdraw","decideJoin","setRole","setMembership","setExpiry","leave","proposeAdmin","acceptAdmin","verifyAdminMfa","cancelAdminMfa"],"tasks":["selectSchool","refresh","getTask","createTask","editTask","assignTask","changeStatus","closeTask","history"],"activity":["selectSchool","refresh","getEvent","saveEvent","cancelEvent","eventHistory","getHandover","createHandover","editHandover","acknowledge","completeHandover","handoverHistory"],"inventory":["selectSchool","refresh","getItem","createItem","editItem","saveLocation","receive","use","adjust","dispose","setLotState"],"instructor":["read","settings","save","remove","import","replace","settlement","budget","link","history"]};
contextBridge.exposeInMainWorld('electronWorkspaceDesktop',Object.freeze({
 status:()=>ipcRenderer.invoke('p2:desktop-workspace:status'),
 switchAccount:()=>ipcRenderer.invoke('p2:desktop-workspace:school:signOut',{}),
 ...Object.fromEntries(Object.entries(desktopMethods).map(([group,methods])=>[group,Object.freeze(Object.fromEntries(methods.map(method=>[method,(input:Record<string,unknown>={})=>ipcRenderer.invoke('p2:desktop-workspace:'+group+':'+method,input)])))])),
 extras:Object.freeze(Object.fromEntries(['conditions','summary','insurance','academicStatus','academicSave'].map(method=>[method,(input:Record<string,unknown>)=>ipcRenderer.invoke('p2:desktop-workspace:extra:'+method,input)]))),
 health:Object.freeze(Object.fromEntries(['status','read','save_device','check_device','save_event','add_prep','set_prepared','delegate_use','preview_import','commit_import'].map(method=>[method,(input:Record<string,unknown>)=>ipcRenderer.invoke('p2:desktop-workspace:health:'+method,input)]))),
 onChanged:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p2:desktop-workspace:changed',callback);return()=>ipcRenderer.removeListener('p2:desktop-workspace:changed',callback);},
}));

// SCHOOL05 isolated, purpose-only API; Main decides availability.
contextBridge.exposeInMainWorld('electronWorkspace',Object.freeze({status:()=>ipcRenderer.invoke('p2:workspace:status'),switchAccount:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:switch-account',i),
inventory:Object.freeze({selectSchool:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:selectSchool',i),refresh:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:refresh',i),getItem:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:getItem',i),createItem:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:createItem',i),editItem:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:editItem',i),saveLocation:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:saveLocation',i),receive:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:receive',i),use:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:use',i),adjust:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:adjust',i),dispose:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:dispose',i),setLotState:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:inventory:setLotState',i)}),
instructor:Object.freeze({read:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:read',i),settings:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:settings',i),save:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:save',i),remove:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:remove',i),import:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:import',i),replace:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:replace',i),settlement:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:settlement',i),budget:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:budget',i),link:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:link',i),history:(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:workspace:instructor:history',i)}),
school:Object.freeze({state:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:state',i),signIn:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:signIn',i),signOut:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:signOut',i),findSchool:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:findSchool',i),selectSchool:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:selectSchool',i),refresh:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:refresh',i),requestJoin:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:requestJoin',i),requestSpace:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:requestSpace',i),withdraw:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:withdraw',i),decideJoin:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:decideJoin',i),setRole:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:setRole',i),setMembership:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:setMembership',i),setExpiry:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:setExpiry',i),leave:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:leave',i),proposeAdmin:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:proposeAdmin',i),acceptAdmin:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:acceptAdmin',i),verifyAdminMfa:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:verifyAdminMfa',i),cancelAdminMfa:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:school:cancelAdminMfa',i)}),
tasks:Object.freeze({selectSchool:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:tasks:selectSchool',i),refresh:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:tasks:refresh',i),getTask:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:tasks:getTask',i),createTask:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:tasks:createTask',i),editTask:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:tasks:editTask',i),assignTask:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:tasks:assignTask',i),changeStatus:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:tasks:changeStatus',i),closeTask:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:tasks:closeTask',i),history:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:tasks:history',i)}),
activity:Object.freeze({selectSchool:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:selectSchool',i),refresh:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:refresh',i),getEvent:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:getEvent',i),saveEvent:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:saveEvent',i),cancelEvent:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:cancelEvent',i),eventHistory:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:eventHistory',i),getHandover:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:getHandover',i),createHandover:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:createHandover',i),editHandover:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:editHandover',i),acknowledge:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:acknowledge',i),completeHandover:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:completeHandover',i),handoverHistory:(i:Record<string,unknown>={})=>ipcRenderer.invoke('p2:workspace:activity:handoverHistory',i)})
}));

contextBridge.exposeInMainWorld('electronInstructorFiles',Object.freeze(Object.fromEntries(['stampRead','stampPick','stampRemove','workbookPick','workbookSave','print'].map(a=>[a,(i:Record<string,unknown>)=>ipcRenderer.invoke('p2:instructor-files:'+a,i)]))));

const bogunonCalendar=Object.freeze({
 status:()=>ipcRenderer.invoke('p2:bogunon-calendar:status'),
 list:(input:import('../bogunon-calendar-protocol.js').BogunonIdentity&{start:string;endExclusive:string})=>ipcRenderer.invoke('p2:bogunon-calendar:list',input),
 write:(input:import('../bogunon-calendar-protocol.js').BogunonCommand)=>ipcRenderer.invoke('p2:bogunon-calendar:write',input),
 onChange:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p2:bogunon-calendar:changed',callback);return()=>ipcRenderer.removeListener('p2:bogunon-calendar:changed',callback);},
 onData:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p2:bogunon-calendar:data-changed',callback);return()=>ipcRenderer.removeListener('p2:bogunon-calendar:data-changed',callback);},
} satisfies import('../bogunon-calendar-protocol.js').BogunonCalendarBridge);
contextBridge.exposeInMainWorld('electronBogunonCalendar',bogunonCalendar);
contextBridge.exposeInMainWorld('electronSchoolShortcuts',Object.freeze({
 load:()=>projectCall('p2:admin:shortcutState'),
 save:(visibility:import('../admin-protocol.js').ShortcutVisibility,revision:number)=>projectCall('p2:admin:shortcutSave',visibility,revision),
} satisfies import('../school-launcher.js').ShortcutBridge));
contextBridge.exposeInMainWorld('electronAdminReview',Object.freeze({
 onRequest:(listener:(review:import('../admin-protocol.js').AdminDialogReview)=>void)=>{const callback=(_event:IpcRendererEvent,review:import('../admin-protocol.js').AdminDialogReview)=>listener(review);ipcRenderer.on('p2:admin:review',callback);return()=>ipcRenderer.removeListener('p2:admin:review',callback);},
 answer:(answer:Readonly<{id:string;accepted:boolean}>)=>ipcRenderer.send('p2:admin:review-response',answer)
} satisfies import('../admin-protocol.js').AdminReviewBridge));

// Fixed, ownership-checked graceful-exit channels; no generic IPC access.
contextBridge.exposeInMainWorld('electronWorkExit',Object.freeze({
 ready:(value=true)=>ipcRenderer.invoke('p0:quit:ready',value),
 answer:(id:string,approved:boolean)=>ipcRenderer.invoke('p0:quit:resolve',id,approved),
 onRequest:(listener:(id:string)=>void)=>{const callback=(_event:IpcRendererEvent,id:unknown)=>{if(typeof id==='string')listener(id);};ipcRenderer.on('p0:quit:request',callback);return()=>{ipcRenderer.removeListener('p0:quit:request',callback);};},
 onRelease:(listener:(id:string)=>void)=>{const callback=(_event:IpcRendererEvent,id:unknown)=>{if(typeof id==='string')listener(id);};ipcRenderer.on('p0:quit:release',callback);return()=>{ipcRenderer.removeListener('p0:quit:release',callback);};}
}));
// Fixed methods only; no arbitrary IPC channel or code execution surface.
const skillBridge:import('../skill-protocol.js').SkillBridge=Object.freeze({
 state:()=>ipcRenderer.invoke('p0:skills:state'),
 setEnabled:(id:import('../skill-protocol.js').SkillId,enabled:boolean)=>ipcRenderer.invoke('p0:skills:setEnabled',id,enabled),
 prepare:(id:import('../skill-protocol.js').SkillId,input:unknown)=>ipcRenderer.invoke('p0:skills:prepare',id,input),
 execute:(grant:string)=>ipcRenderer.invoke('p0:skills:execute',grant),
 check:(id:string)=>ipcRenderer.invoke('p0:skills:check',id),
 cancel:()=>ipcRenderer.invoke('p0:skills:cancel'),
 finish:(id:string,outcome:'saved'|'cancelled'|'failed',taskId?:string)=>ipcRenderer.invoke('p0:skills:finish',id,outcome,taskId)
});
contextBridge.exposeInMainWorld('electronSkills',skillBridge);

const skillOperations:import('../skill-protocol.js').SkillOperationBridge=Object.freeze({
 open:(runId:string)=>ipcRenderer.invoke('p0:skill-operations:open',runId),
 prepare:(runId:string,input:import('../main/ai-safety/protocol.js').SafetyInput)=>ipcRenderer.invoke('p0:skill-operations:prepare',runId,input),
 approve:(runId:string,input:{requestId:string})=>ipcRenderer.invoke('p0:skill-operations:approve',runId,input),
 execute:(runId:string,input:{requestId:string})=>ipcRenderer.invoke('p0:skill-operations:execute',runId,input),
 cancel:(runId:string)=>ipcRenderer.invoke('p0:skill-operations:cancel',runId)
});contextBridge.exposeInMainWorld('electronSkillOperations',skillOperations);
contextBridge.exposeInMainWorld('electronWorkItems',Object.freeze({
 status:()=>ipcRenderer.invoke('p2:work-items:status'),
 snapshot:(identity:import('../bogunon-calendar-protocol.js').BogunonIdentity)=>ipcRenderer.invoke('p2:work-items:snapshot',identity),
 mutate:(input:Parameters<import('../work-items-protocol.js').WorkBridge['mutate']>[0])=>ipcRenderer.invoke('p2:work-items:mutate',input),
 retry:(identity:import('../bogunon-calendar-protocol.js').BogunonIdentity)=>ipcRenderer.invoke('p2:work-items:retry',identity),
 resolve:(input:Parameters<import('../work-items-protocol.js').WorkBridge['resolve']>[0])=>ipcRenderer.invoke('p2:work-items:resolve',input),
} satisfies import('../work-items-protocol.js').WorkBridge));
