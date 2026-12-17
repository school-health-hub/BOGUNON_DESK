import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {SurfaceDialog} from './SurfaceDialog';

type Copy={title:string;message:string;action:string;danger?:boolean};
type Request=(copy:Copy,signal:AbortSignal)=>Promise<boolean>;
type Pending={copy:Copy;finish:(approved:boolean)=>void};
const ConfirmationContext=createContext<Request|null>(null);

export function WorkConfirmationProvider({children}:{children:ReactNode}){
  const pending=useRef<Pending|null>(null);
  const [copy,setCopy]=useState<Copy|null>(null);
  const request=useCallback<Request>((next,signal)=>{
    if(signal.aborted||pending.current)return Promise.resolve(false);
    return new Promise(resolve=>{
      const abort=()=>finish(false);
      const finish=(approved:boolean)=>{
        if(pending.current?.finish!==finish)return;
        pending.current=null;
        signal.removeEventListener('abort',abort);
        setCopy(null);
        resolve(approved);
      };
      pending.current={copy:next,finish};
      signal.addEventListener('abort',abort,{once:true});
      setCopy(next);
    });
  },[]);
  useEffect(()=>()=>pending.current?.finish(false),[]);
  const finish=(approved:boolean)=>pending.current?.finish(approved);
  return <ConfirmationContext.Provider value={request}>
    {children}
    {copy&&<SurfaceDialog title={copy.title} onClose={()=>finish(false)}
      overlayClassName="work-confirmation" initialFocus="[data-work-cancel]">
      <p className="work-confirmation-message">{copy.message}</p>
      <footer className="work-confirmation-actions">
        <button type="button" data-work-cancel onClick={()=>finish(false)}>취소</button>
        <button type="button" className={copy.danger?'is-danger':'rose-primary'} onClick={()=>finish(true)}>{copy.action}</button>
      </footer>
    </SurfaceDialog>}
  </ConfirmationContext.Provider>;
}

export function useWorkConfirmation(){
  const request=useContext(ConfirmationContext);
  const lifetime=useRef<AbortController|null>(null);
  useEffect(()=>{
    const scope=new AbortController();
    lifetime.current=scope;
    return()=>scope.abort();
  },[]);
  return useCallback((copy:Copy)=>{
    if(!request||!lifetime.current)return Promise.resolve(false);
    return request(copy,lifetime.current.signal);
  },[request]);
}