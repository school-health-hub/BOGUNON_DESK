import {describe,it,expect,vi} from 'vitest';
import {WORKSPACE_WEB_DESTINATIONS,WORKSPACE_WEB_ORIGIN,workspaceWebUrl} from '../workspace-web-protocol';
import {registerWorkspaceWeb} from '../main/workspace-web';
function fixture(){
 const handlers=new Map<string,(event:any,...args:unknown[])=>Promise<unknown>>();
 const contents={mainFrame:{},getURL:()=> 'file:///qa/index.html'};
 const event={sender:contents,senderFrame:contents.mainFrame};
 const open=vi.fn< (url:string)=>Promise<void> >().mockResolvedValue(undefined);
 const api=registerWorkspaceWeb({handle:(c,h)=>{handlers.set(c,h);},removeHandler:c=>{handlers.delete(c);}},contents,contents.getURL(),open);
 return {handlers,contents,event,open,api,call:(name:string,...args:unknown[])=>handlers.get('p2:workspace-web:'+name)!(event,...args)};
}
describe('canonical WEB school handoff',()=>{
 it('uses only verified WEB views and one canonical origin, with no identity query',()=>{
  const routes=Object.values(WORKSPACE_WEB_DESTINATIONS).map(x=>x.path);
  expect(routes).toEqual(['/workspace','/workspace?view=events','/workspace?view=tasks','/workspace?view=notes','/workspace?view=inventory','/workspace?view=instructor','/account']);
  for(const key of Object.keys(WORKSPACE_WEB_DESTINATIONS)){const u=new URL(workspaceWebUrl(key));expect(u.origin).toBe(WORKSPACE_WEB_ORIGIN);expect([...u.searchParams.keys()].every(k=>k==='view')).toBe(true);}
 });
 it.each(['https://evil.test','//evil.test','__proto__','constructor','/workspace',null,{},['home']])('rejects non-purpose navigation %j',value=>{expect(()=>workspaceWebUrl(value)).toThrow();});
 it('status never claims browser authentication, role or save success',async()=>{
  const f=fixture();expect(await f.call('status')).toEqual({available:true,transport:'system-browser',origin:WORKSPACE_WEB_ORIGIN,authentication:'web-session-not-inspected'});expect(f.open).not.toHaveBeenCalled();
 });
 it('opens the instructor production UI without touching any data',async()=>{
  const f=fixture();expect(await f.call('open','instructor')).toEqual({opened:true});expect(f.open).toHaveBeenCalledExactlyOnceWith('https://app.bogunon.com/workspace?view=instructor');
 });
 it('rejects arbitrary URLs, extra inputs and spoofed/subframe senders before opening',async()=>{
  const f=fixture(),h=f.handlers.get('p2:workspace-web:open')!;
  await expect(f.call('open','https://evil.test')).rejects.toThrow();
  await expect(f.call('open','home',{user:'spoof'})).rejects.toThrow();
  await expect(h({sender:{},senderFrame:f.contents.mainFrame},'home')).rejects.toThrow();
  await expect(h({sender:f.contents,senderFrame:{}},'home')).rejects.toThrow();
  await expect(f.call('status',{})).rejects.toThrow();expect(f.open).not.toHaveBeenCalled();
 });
 it('does not open after the caller navigates away',async()=>{
  const f=fixture();f.contents.getURL=()=> 'https://app.bogunon.com';await expect(f.call('open','home')).rejects.toThrow();expect(f.open).not.toHaveBeenCalled();
 });
 it('blocks duplicate pending handoffs and never turns an OS failure into success',async()=>{
  const f=fixture();let finish!:()=>void;f.open.mockImplementationOnce(()=>new Promise<void>(resolve=>{finish=resolve;}));
  const first=f.call('open','tasks');expect(await f.call('open','tasks')).toMatchObject({opened:false});expect(f.open).toHaveBeenCalledTimes(1);finish();await first;
  f.open.mockRejectedValueOnce(Error('private OS details'));expect(await f.call('open','home')).toEqual({opened:false,message:'브라우저를 열지 못했습니다. 잠시 후 다시 시도해 주세요.'});
 });
 it('disposes owned handlers exactly once and invalidates a late result',async()=>{
  const f=fixture();let finish!:()=>void;f.open.mockImplementationOnce(()=>new Promise<void>(resolve=>{finish=resolve;}));const pending=f.call('open','home');
  f.api.dispose();f.api.dispose();expect(f.handlers.size).toBe(0);finish();expect(await pending).toMatchObject({opened:false});
 });
});
