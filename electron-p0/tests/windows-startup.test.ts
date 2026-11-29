import {describe,expect,it,vi} from 'vitest';
import type {App} from 'electron';
import {createWindowsStartup} from '../main/windows-startup';

type Entry=ReturnType<App['getLoginItemSettings']>['launchItems'][number];
function fixture(initial:Entry[]=[]) {
  let entries=initial;
  const getLoginItemSettings=vi.fn<App['getLoginItemSettings']>(()=>({
    openAtLogin:entries.some(entry=>entry.enabled),executableWillLaunchAtLogin:entries.some(entry=>entry.enabled),
    wasOpenedAtLogin:false,wasOpenedAsHidden:false,restoreState:false,status:'not-registered',launchItems:entries,
  }));
  const setLoginItemSettings=vi.fn<App['setLoginItemSettings']>(options=>{
    entries=entries.filter(entry=>entry.scope!=='user'||entry.name!==options.name);
    if(options.openAtLogin)entries.push({name:options.name!,path:options.path!,args:options.args??[],scope:'user',enabled:true});
  });
  return {getLoginItemSettings,setLoginItemSettings};
}
const path='C:/app/BOGUNON-DESK.exe';

describe('Windows login registration',()=>{
  it('starts off without writing and reflects verified ON/OFF',()=>{
    const app=fixture();
    const settings=createWindowsStartup(app,path,'app-id',true);
    expect(settings.read()).toEqual({available:true,enabled:false,writable:true});
    expect(app.setLoginItemSettings).not.toHaveBeenCalled();
    expect(settings.set(true).enabled).toBe(true);
    expect(settings.set(false).enabled).toBe(false);
    expect(app.setLoginItemSettings).toHaveBeenLastCalledWith({path,args:[],name:'app-id',openAtLogin:false});
  });

  it('preserves an enabled user registration and its arguments',()=>{
    const app=fixture([{name:'existing',path,args:['--existing'],scope:'user',enabled:true}]);
    const settings=createWindowsStartup(app,path,'app-id',true);
    expect(settings.set(true).enabled).toBe(true);
    expect(app.setLoginItemSettings).not.toHaveBeenCalled();
    settings.set(false);
    expect(app.setLoginItemSettings).toHaveBeenCalledWith({path,args:['--existing'],name:'existing',openAtLogin:false});
  });

  it('re-enables an existing Windows-disabled entry under the same name',()=>{
    const app=fixture([{name:'existing',path,args:[],scope:'user',enabled:false}]);
    const settings=createWindowsStartup(app,path,'app-id',true);
    expect(settings.read().enabled).toBe(false);
    expect(settings.set(true).enabled).toBe(true);
    expect(app.setLoginItemSettings).toHaveBeenCalledWith({path,args:[],name:'existing',openAtLogin:true,enabled:true});
  });

  it('protects machine scope and isolates QA from any OS registration',()=>{
    const app=fixture([{name:'machine',path,args:[],scope:'machine',enabled:true}]);
    const settings=createWindowsStartup(app,path,'app-id',true);
    expect(settings.read()).toEqual({available:true,enabled:true,writable:false});
    expect(()=>settings.set(false)).toThrow();
    const isolated=createWindowsStartup(app,path,'app-id',false);
    expect(isolated.read().available).toBe(false);
    expect(()=>isolated.set(true)).toThrow();
    expect(app.getLoginItemSettings).toHaveBeenCalledTimes(2);
    expect(app.setLoginItemSettings).not.toHaveBeenCalled();
  });

  it('fails on a registry change that Electron could not apply',()=>{
    const app=fixture();
    app.setLoginItemSettings.mockImplementation(()=>{});
    const settings=createWindowsStartup(app,path,'app-id',true);
    expect(()=>settings.set(true)).toThrow('could not be verified');
    expect(settings.read().enabled).toBe(false);
  });
});
