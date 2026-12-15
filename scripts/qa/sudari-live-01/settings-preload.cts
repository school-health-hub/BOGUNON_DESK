const {contextBridge,ipcRenderer}=require('electron') as typeof import('electron');
contextBridge.exposeInMainWorld('live',Object.freeze({
  status:()=>ipcRenderer.invoke('sudari-live:status'),
  signIn:()=>ipcRenderer.invoke('sudari-live:sign-in'),
  models:()=>ipcRenderer.invoke('sudari-live:models'),
  select:(model:unknown)=>ipcRenderer.invoke('sudari-live:select',model),
  open:()=>ipcRenderer.invoke('sudari-live:open'),
}));
