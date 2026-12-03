import {it,expect,vi} from 'vitest';
vi.mock('electron',()=>({ipcMain:{handle:vi.fn(),removeHandler:vi.fn()}}));
import {calendarCommand,createBogunonCalendarHandlers} from '../main/bogunon-calendar-ipc';
import type {AccountService} from '../main/account-service';
const id='11111111-1111-4111-8111-111111111111',identity={accountId:id,epoch:1},draft={title:'합성',area:'healthWork',startDate:'2026-12-04',endDate:'2026-12-04',allDay:true,startTime:null,endTime:null,location:'',description:''};
it('rejects arbitrary action, URL, extra identity/token, missing fields and malformed version at IPC',()=>{
 const valid={...identity,action:'insert',requestId:id,draft};expect(calendarCommand(valid)).toEqual(valid);
 for(const input of [{...valid,url:'https://evil.test'},{...valid,accessToken:'bad'},{...valid,action:'rpc'},{...valid,draft:{...draft,user_id:id}},{...identity,action:'delete',eventId:id,expectedUpdatedAt:'latest'}])expect(()=>calendarCommand(input)).toThrow();
});
it('checks exact sender and arity before session or network and keeps missing configuration disabled',async()=>{
 const service={calendarStatus:vi.fn(async()=>({configured:false,status:'disabled',identity:null})),withCalendarSession:vi.fn()} as unknown as Pick<AccountService,'calendarStatus'|'withCalendarSession'>;
 const network=vi.fn(),denied=createBogunonCalendarHandlers(service,null,network,()=>{throw Error();});
 expect(await denied.status({} as never)).toMatchObject({ok:false,code:403});
 expect(service.calendarStatus).not.toHaveBeenCalled();
 const allowed=createBogunonCalendarHandlers(service,null,network,()=>{});
 expect(await allowed.status({} as never,'extra')).toMatchObject({ok:false,code:400});
 expect(await allowed.status({} as never)).toMatchObject({ok:true,data:{configured:false,identity:null}});
 expect(await allowed.write({} as never,{...identity,action:'insert',requestId:id,draft})).toMatchObject({ok:false,code:503});
 expect(service.withCalendarSession).not.toHaveBeenCalled();expect(network).not.toHaveBeenCalled();
});
