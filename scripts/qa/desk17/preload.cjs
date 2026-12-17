const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('electronWorkItems',Object.freeze(Object.fromEntries(['status','snapshot','mutate','retry','resolve'].map(name=>[name,(...args)=>ipcRenderer.invoke('p2:work-items:'+name,...args)]))));
contextBridge.exposeInMainWorld('desk17QA',Object.freeze({logout:()=>ipcRenderer.invoke('desk17:logout'),switchAccount:()=>ipcRenderer.invoke('desk17:switch-account')}));
contextBridge.exposeInMainWorld('electronBogunonCalendar',Object.freeze(Object.fromEntries(['status','list','write'].map(name=>[name,(...args)=>ipcRenderer.invoke('p2:bogunon-calendar:'+name,...args)]))));
