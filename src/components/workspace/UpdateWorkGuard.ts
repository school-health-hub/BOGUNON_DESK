import {useLayoutEffect,useRef} from 'react';

/** Memory-only flags, never documents, filenames or authentication data. */
export class UpdateWorkRegistry {
 private readonly entries=new Map<symbol,string>();
 set(owner:symbol,label:string,pending:boolean){if(pending)this.entries.set(owner,label);else this.entries.delete(owner);}
 remove(owner:symbol){this.entries.delete(owner);}
 pending():readonly string[]{return [...new Set(this.entries.values())];}
}
export const updateWorkRegistry=new UpdateWorkRegistry();
/** Conservative update/quit barrier; only the module's existing UI may save or discard work. */
export function useUpdateWorkGuard(label:string,pending:boolean){
 const owner=useRef(Symbol(label));
 useLayoutEffect(()=>{updateWorkRegistry.set(owner.current,label,pending);return()=>updateWorkRegistry.remove(owner.current);},[label,pending]);
}
