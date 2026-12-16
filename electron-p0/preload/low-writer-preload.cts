const {contextBridge,ipcRenderer}=require('electron') as typeof import('electron');
const documents=Object.freeze({
 getCapabilities:()=>ipcRenderer.invoke('p2:document-engine:capabilities'),
 selectOutput:()=>ipcRenderer.invoke('p2:document-engine:selectOutput',{consumer:'general-writer',operation:'create-hwpx'}),
 createHwpx:(markdown:string,outputGrantId:string)=>ipcRenderer.invoke('p2:document-engine:createHwpx',{consumer:'general-writer',markdown,outputGrantId}),
 cancelJob:(jobId:string)=>ipcRenderer.invoke('p2:document-engine:cancel',{consumer:'general-writer',jobId}),
 getJobStatus:(jobId:string)=>ipcRenderer.invoke('p2:document-engine:status',{consumer:'general-writer',jobId}),
});
if(process.sandboxed&&process.contextIsolated)contextBridge.exposeInMainWorld('writer',Object.freeze({
 onExit:(listener:(id:string)=>void):void=>{ipcRenderer.on('p0:quit:request',(_event,id:unknown)=>{if(typeof id==='string')listener(id);});},
 exit:(id:string,dirty:boolean)=>ipcRenderer.invoke('p2:low-writer:exit',id,dirty),
 navigate:(action:'settings'|'tasks')=>ipcRenderer.invoke('p2:low-writer:navigate',action),
 status:()=>ipcRenderer.invoke('p2:low-writer:status'),execute:(input:unknown)=>ipcRenderer.invoke('p2:low-writer:execute',input),cancel:()=>ipcRenderer.invoke('p2:low-writer:cancel'),deliver:()=>ipcRenderer.invoke('p2:low-writer:deliver'),close:()=>ipcRenderer.invoke('p2:low-writer:close'),dirty:(value:boolean)=>ipcRenderer.invoke('p2:low-writer:dirty',value),documents,
}));
