import {useLayoutEffect,useRef} from 'react';

/** Memory-only flags, never documents, filenames or authentication data. */
export class UpdateWorkRegistry {
 private readonly listeners=new Set<()=>void>();
 subscribe(listener:()=>void){this.listeners.add(listener);return()=>{this.listeners.delete(listener);};}
 private notify(){for(const listener of this.listeners)listener();}
 private readonly entries=new Map<symbol,string>();
 set(owner:symbol,label:string,pending:boolean){const previous=this.entries.get(owner);if(pending)this.entries.set(owner,label);else this.entries.delete(owner);if(previous!==this.entries.get(owner))this.notify();}
 remove(owner:symbol){if(this.entries.delete(owner))this.notify();}
 pending():readonly string[]{return [...new Set(this.entries.values())];}
}
export const updateWorkRegistry=new UpdateWorkRegistry();
/** Conservative update/quit barrier; only the module's existing UI may save or discard work. */
export function useUpdateWorkGuard(label:string,pending:boolean){
 const owner=useRef(Symbol(label));
 useLayoutEffect(()=>{updateWorkRegistry.set(owner.current,label,pending);return()=>updateWorkRegistry.remove(owner.current);},[label,pending]);
}
