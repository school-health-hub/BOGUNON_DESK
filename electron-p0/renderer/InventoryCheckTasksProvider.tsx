import {useEffect,useState,type ReactNode} from 'react';
import {InventoryTasksProvider,type InventoryCheckTasks} from '../../src/inventory-tasks/InventoryTasksContext';
import type {DesktopWorkspaceApi} from '../workspace-desktop-protocol';
import {inventoryCheckTasks} from './inventory-check-tasks';
import type {SchoolState} from '../../school-workspace/school02/core/types';
import type {State} from '../../school-workspace/school07/core/types';
export function InventoryCheckTasksProvider({children,onOpen,revision}:{children:ReactNode;onOpen:()=>void;revision?:boolean}){
 const api=(window as Window&{electronWorkspaceDesktop?:DesktopWorkspaceApi}).electronWorkspaceDesktop;
 const [value,setValue]=useState<Omit<InventoryCheckTasks,'open'>>({tasks:[]});
 useEffect(()=>{if(!api?.inventory)return;let live=true,epoch=0;let running=false;
 const clear=()=>{epoch++;if(live)setValue({tasks:[]});};
 const load=async()=>{if(running)return;running=true;const g=++epoch;
 try{const connection=await api.status();if(!live||g!==epoch)return;if(!connection.connected){setValue({tasks:[]});return;}
 const school=await api.school.state() as SchoolState;if(!live||g!==epoch)return;
 // Read only the server's currently selected, approved school. Never select a school on the user's behalf.
 if(school.workspace.phase!=='approved'||!school.selected){setValue({tasks:[]});return;}
 const selected=school.selected,stock=await api.inventory!.selectSchool({school:selected}) as State;
 if(!live||g!==epoch)return;
 setValue(stock.phase==='ready'&&stock.school_id===selected?{tasks:inventoryCheckTasks(stock,selected)}:{tasks:[],notice:'학교 재고의 최신 상태를 확인하지 못했습니다.'});
 }catch{if(live&&g===epoch)setValue({tasks:[],notice:'학교 재고의 최신 상태를 확인하지 못했습니다.'});}finally{running=false;}};
 const changed=()=>{clear();void load();};const off=api.onChanged(changed);
 const focus=()=>{clear();void load();};const hidden=()=>{if(document.visibilityState==='hidden')clear();else void load();};
 window.addEventListener('focus',focus);window.addEventListener('online',focus);document.addEventListener('visibilitychange',hidden);void load();
 return()=>{live=false;epoch++;off();window.removeEventListener('focus',focus);window.removeEventListener('online',focus);document.removeEventListener('visibilitychange',hidden);};},[api,revision]);
 return <InventoryTasksProvider value={{...value,open:onOpen}}>{children}</InventoryTasksProvider>;
}
