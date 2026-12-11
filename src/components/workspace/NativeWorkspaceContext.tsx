import {createContext,useContext,useLayoutEffect,type MutableRefObject,type ReactNode} from 'react';
type Close=(()=>void)|null;
const NativeWorkspaceContext=createContext<{native:boolean;closeRef?:MutableRefObject<Close>}>({native:false});
export function NativeWorkspaceProvider({native,closeRef,children}:{native:boolean;closeRef:MutableRefObject<Close>;children:ReactNode}){
 return <NativeWorkspaceContext.Provider value={{native,closeRef}}>{children}</NativeWorkspaceContext.Provider>;
}
export function useNativeWorkspace(){return useContext(NativeWorkspaceContext).native;}
/** Native X must use the same dirty-state guard as the in-app close button. */
export function useNativeWorkspaceClose(handler:()=>void){
 const {native,closeRef}=useContext(NativeWorkspaceContext);
 useLayoutEffect(()=>{if(!native||!closeRef)return;closeRef.current=handler;return()=>{if(closeRef.current===handler)closeRef.current=null;};},[native,closeRef,handler]);
}
