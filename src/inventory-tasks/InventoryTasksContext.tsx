import {createContext,useContext,type ReactNode} from 'react';
export interface InventoryCheckTask {id:string;title:string}
export interface InventoryCheckTasks {tasks:InventoryCheckTask[];notice?:string;open:()=>void}
const Context=createContext<InventoryCheckTasks>({tasks:[],open:()=>{}});
export const useInventoryCheckTasks=()=>useContext(Context);
export function InventoryTasksProvider({value,children}:{value:InventoryCheckTasks;children:ReactNode}){return <Context.Provider value={value}>{children}</Context.Provider>;}
