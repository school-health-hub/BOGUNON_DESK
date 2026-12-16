const GOOGLE_CALENDAR_ENABLED = true; // Sandbox-local copy checked by release tests.
import {contextBridge,ipcRenderer,type IpcRendererEvent} from 'electron';
import type {PaletteBridge,PaletteRect,PaletteSurface,PaletteWidgetAction,PaletteToolId} from '../palette-protocol.js';
import type {P0Settings,MemoDocument,IpcResult} from '../protocol.js';
import type {EventLoad} from '../local-events.js';
import type {LocalTaskLoad} from '../local-tasks.js';
if(!process.sandboxed||!process.contextIsolated)throw new Error('Desktop Palette requires a sandboxed isolated preload');
const call=<T,>(channel:string,...args:readonly unknown[])=>ipcRenderer.invoke(channel,...args) as Promise<T>;
const bridge:PaletteBridge=Object.freeze({
  captureOfficial:(images:readonly Uint8Array[])=>call<Readonly<{ok:boolean;message?:string}>>('p0:palette:official-capture',images),
  readOnlineHealthRoom:()=>call<import('../online-health-room-protocol.js').OnlineHealthRoomSettings>('p0:palette:read-online-health-room'),openOnlineHealthRoom:()=>call<import('../online-health-room-protocol.js').OnlineHealthRoomOpenResult>('p0:palette:open-online-health-room'),
  openBogunon:()=>call<boolean>('p0:palette:open-bogunon'),
  openWorkFolder:()=>call<Awaited<ReturnType<PaletteBridge['openWorkFolder']>>>('p0:palette:open-work-folder'),
  readSurface:()=>call<PaletteSurface>('p0:palette:read-surface'),writeLayout:(layout:unknown)=>call<PaletteSurface>('p0:palette:write-layout',layout),
  updateWidget:(action:PaletteWidgetAction)=>call<PaletteSurface>('p0:palette:update-widget',action),setDockMonitor:()=>call<PaletteSurface>('p0:palette:set-dock-monitor'),onSurfaceChanged:(listener:()=>void)=>{const run=()=>listener();ipcRenderer.on('p0:palette:surface-changed',run);return()=>ipcRenderer.removeListener('p0:palette:surface-changed',run);},
  onSettingsActive:(listener:(active:boolean)=>void)=>{const run=(_event:IpcRendererEvent,active:unknown)=>listener(active===true);ipcRenderer.on('p0:palette:settings-active',run);return()=>ipcRenderer.removeListener('p0:palette:settings-active',run);},
  applyStarter:()=>call<PaletteSurface>('p0:palette:apply-starter'),
  beginEdit:()=>call<void>('p0:palette:begin-edit'),finishEdit:(commit:boolean)=>call<PaletteSurface>('p0:palette:finish-edit',commit),
  readSettings:()=>call<P0Settings|null>('p0:palette:read-settings'),ready:()=>call<void>('p0:palette:ready'),setHitRegions:(regions:readonly PaletteRect[])=>call<void>('p0:palette:set-hit-regions',regions),setInteractive:(interactive:boolean)=>call<void>('p0:palette:set-interactive',interactive),
  openWorkspace:()=>call<void>('p0:palette:open-workspace'),openSettings:(category?:'onlineHealthRoom'|'school')=>category?call<void>('p0:palette:open-settings',category):call<void>('p0:palette:open-settings'),openTool:(tool:Exclude<PaletteToolId,'work-folder'>)=>call<void>('p0:palette:open-tool',tool),
  readMemo:()=>call<IpcResult<MemoDocument>>('p0:palette:memo:read'),writeMemo:(document:MemoDocument)=>call<IpcResult<MemoDocument>>('p0:palette:memo:write',document),readEvents:()=>call<IpcResult<EventLoad>>('p0:palette:events:load'),readTasks:()=>call<IpcResult<LocalTaskLoad>>('p0:palette:tasks:load'),
});
contextBridge.exposeInMainWorld('electronPalette',bridge);
contextBridge.exposeInMainWorld('electronSchoolShortcuts',Object.freeze({
 load:()=>call('p2:admin:shortcutState'),
 onChange:(listener:()=>void)=>{const run=()=>listener();ipcRenderer.on('p0:palette:surface-changed',run);return()=>ipcRenderer.removeListener('p0:palette:surface-changed',run);},
 environment:(mode:import('../admin-protocol.js').AdminEnvironment,revision:number)=>call('p2:admin:shortcutEnvironment',mode,revision),
 open:(system:import('../school-launcher.js').SchoolSystem,revision:number)=>call('p2:admin:shortcutOpen',system,revision),
} satisfies import('../school-launcher.js').ShortcutBridge));
contextBridge.exposeInMainWorld('electronAdminReview',Object.freeze({
 onRequest:(listener:(review:import('../admin-protocol.js').AdminDialogReview)=>void)=>{const callback=(_event:IpcRendererEvent,review:import('../admin-protocol.js').AdminDialogReview)=>listener(review);ipcRenderer.on('p2:admin:review',callback);return()=>ipcRenderer.removeListener('p2:admin:review',callback);},
 answer:(answer:Readonly<{id:string;accepted:boolean}>)=>ipcRenderer.send('p2:admin:review-response',answer)
} satisfies import('../admin-protocol.js').AdminReviewBridge));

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

contextBridge.exposeInMainWorld('electronPaletteCalendarEvents', Object.freeze({
  load: () => ipcRenderer.invoke('p2:events:load'),
  save: (input: import('../local-events.js').EventSave) => ipcRenderer.invoke('p2:events:save', input),
  remove: (input: import('../local-events.js').EventRemove) => ipcRenderer.invoke('p2:events:remove', input),
  onChange:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p2:events:changed',callback);return()=>ipcRenderer.removeListener('p2:events:changed',callback);},
} satisfies import('../local-events.js').LocalEventsBridge));

const bogunonCalendar=Object.freeze({
 status:()=>ipcRenderer.invoke('p2:bogunon-calendar:status'),
 list:(input:import('../bogunon-calendar-protocol.js').BogunonIdentity&{start:string;endExclusive:string})=>ipcRenderer.invoke('p2:bogunon-calendar:list',input),
 write:(input:import('../bogunon-calendar-protocol.js').BogunonCommand)=>ipcRenderer.invoke('p2:bogunon-calendar:write',input),
 onChange:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p2:bogunon-calendar:changed',callback);return()=>ipcRenderer.removeListener('p2:bogunon-calendar:changed',callback);},
 onData:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p2:bogunon-calendar:data-changed',callback);return()=>ipcRenderer.removeListener('p2:bogunon-calendar:data-changed',callback);},
} satisfies import('../bogunon-calendar-protocol.js').BogunonCalendarBridge);
contextBridge.exposeInMainWorld('electronBogunonCalendar',bogunonCalendar);

contextBridge.exposeInMainWorld('electronPaletteTasks',Object.freeze({
 load:()=>ipcRenderer.invoke('p2:tasks:load'),
 save:(document:import('../local-tasks.js').LocalTaskDocument,expectedRevision:number)=>ipcRenderer.invoke('p2:tasks:save',document,expectedRevision),
 onChange:(listener:()=>void)=>{const callback=()=>listener();ipcRenderer.on('p2:tasks:changed',callback);return()=>ipcRenderer.removeListener('p2:tasks:changed',callback);},
} satisfies import('../protocol.js').WorkBridge['tasks']));

type SudariPreferences = import('../sudari-protocol.js').SudariPreferences;
contextBridge.exposeInMainWorld('electronSudari',Object.freeze({
  read:()=>call<SudariPreferences>('p0:sudari:read'),
  save:(preferences:SudariPreferences)=>call<SudariPreferences>('p0:sudari:save',preferences),
  claim:(keys:readonly string[])=>call<import('../sudari-protocol.js').SudariClaim>('p0:sudari:claim',keys),
  action:(action:'updates'|'quit'|'capture'|'assistant')=>call<void>(`p0:sudari:${action}`),
  update:Object.freeze({
    status:()=>call<import('../update-protocol.js').SudariUpdateStatus>('p0:sudari:update:status'),
    check:()=>call<void>('p0:sudari:update:check'),
    download:()=>call<void>('p0:sudari:update:download'),
    cancel:()=>call<void>('p0:sudari:update:cancel'),
    install:()=>call<void>('p0:sudari:update:install'),
    answer:(id:string,accepted:boolean)=>call<void>('p0:sudari:update:answer',id,accepted),
    onChange:(listener:()=>void)=>{
      const run=()=>listener();
      ipcRenderer.on('p0:sudari:update-changed',run);
      ipcRenderer.on('p0:sudari:status-changed',run);
      return()=>{ipcRenderer.removeListener('p0:sudari:update-changed',run);ipcRenderer.removeListener('p0:sudari:status-changed',run);};
    },
  }),
  status:()=>call<{version:string|null;suppressed:boolean}>('p0:sudari:status'),
  onStatusChanged:(listener:()=>void)=>{
    const run=()=>listener();
    ipcRenderer.on('p0:sudari:status-changed',run);
    return()=>ipcRenderer.removeListener('p0:sudari:status-changed',run);
  },
}));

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
