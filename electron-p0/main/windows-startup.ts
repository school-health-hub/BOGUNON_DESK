import type {App} from 'electron';
import type {WindowsStartupStatus} from '../protocol.js';

type LoginApi = Pick<App,'getLoginItemSettings'|'setLoginItemSettings'>;

export function createWindowsStartup(app:LoginApi,path:string,name:string,available:boolean) {
  const items=()=>app.getLoginItemSettings({path}).launchItems;
  const status=(entries:ReturnType<typeof items>):WindowsStartupStatus=>({
    available:true,
    enabled:entries.some(entry=>entry.enabled),
    writable:!entries.some(entry=>entry.scope==='machine'&&entry.enabled),
  });

  return {
    read():WindowsStartupStatus {
      return available?status(items()):{available:false,enabled:false,writable:false};
    },
    set(enabled:boolean):WindowsStartupStatus {
      if(!available)throw new Error('Windows startup settings unavailable');
      const before=items();
      if(!status(before).writable)throw new Error('Windows startup is controlled by machine policy');
      if(enabled&&!status(before).enabled){
        const existing=before.find(entry=>entry.scope==='user');
        app.setLoginItemSettings({path,args:existing?.args??[],name:existing?.name??name,openAtLogin:true,enabled:true});
      }else if(!enabled){
        for(const entry of before.filter(entry=>entry.scope==='user')){
          app.setLoginItemSettings({path,args:entry.args,name:entry.name,openAtLogin:false});
        }
      }
      const after=items();
      if(status(after).enabled!==enabled||(!enabled&&after.some(entry=>entry.scope==='user'))){
        throw new Error('Windows startup registration could not be verified');
      }
      return status(after);
    },
  };
}