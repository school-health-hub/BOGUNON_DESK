const {contextBridge,ipcRenderer}=require('electron') as typeof import('electron');
if(process.sandboxed&&process.contextIsolated)contextBridge.exposeInMainWorld('writer',Object.freeze({
 status:()=>ipcRenderer.invoke('p2:low-writer:status'),execute:(input:unknown)=>ipcRenderer.invoke('p2:low-writer:execute',input),cancel:()=>ipcRenderer.invoke('p2:low-writer:cancel'),deliver:()=>ipcRenderer.invoke('p2:low-writer:deliver'),close:()=>ipcRenderer.invoke('p2:low-writer:close'),dirty:(value:boolean)=>ipcRenderer.invoke('p2:low-writer:dirty',value),
}));
