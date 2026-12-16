import {useEffect,useId,useRef,type CSSProperties,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
export function SurfaceDialog({title,onClose,children,modal=true,shouldRestoreFocus=()=>true,closeDisabled=false,overlayClassName='',overlayStyle,restoreScroll=false,initialFocus,role='dialog',describedBy,hideCloseButton=false,nativeWindow=false,headerAction,closeOnBackdrop=false}:{title:string;onClose:()=>void;children:ReactNode;modal?:boolean;shouldRestoreFocus?:()=>boolean;closeDisabled?:boolean;overlayClassName?:string;overlayStyle?:CSSProperties;restoreScroll?:boolean;initialFocus?:string;role?:'dialog'|'alertdialog';describedBy?:string;hideCloseButton?:boolean;nativeWindow?:boolean;headerAction?:ReactNode;closeOnBackdrop?:boolean}){
 const cannotClose=useRef(closeDisabled);cannotClose.current=closeDisabled;
 const ref=useRef<HTMLElement>(null),close=useRef(onClose),restore=useRef(shouldRestoreFocus),id=useId();close.current=onClose;restore.current=shouldRestoreFocus;
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null,dialog=ref.current!;
  const siblings=modal?[...document.body.children].filter(el=>el!==dialog.parentElement) as HTMLElement[]:[];
  const scrollParents:{element:HTMLElement;top:number;left:number}[]=[];if(restoreScroll)for(let el=previous?.parentElement;el;el=el.parentElement)scrollParents.push({element:el,top:el.scrollTop,left:el.scrollLeft});
  const states=siblings.map(el=>[el,el.inert??false] as const);siblings.forEach(el=>{el.inert=true});
  const visible=(el:HTMLElement)=>{for(let node:HTMLElement|null=el;node;node=node.parentElement){if(node.hidden||node.inert||getComputedStyle(node).display==='none'||getComputedStyle(node).visibility==='hidden')return false;}return true;};
  const focusables=()=>[...dialog.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')].filter(visible);
  const isActive=()=>{const modals=[...document.querySelectorAll('.rose-overlay:not(.is-nonmodal)')];return modals.length===0||modals[modals.length-1]===dialog.parentElement;};
  const target=initialFocus?dialog.querySelector<HTMLElement>(initialFocus):null;
  (target??focusables()[0]??dialog).focus();
  // A lazy workspace may paint after the modal mounts. Focus it only while
  // the dialog itself still owns focus; never steal a user's later choice.
  const pendingFocus=initialFocus&&!target?new MutationObserver(()=>{
   const next=dialog.querySelector<HTMLElement>(initialFocus);
   if(next){if(isActive()&&document.activeElement===dialog&&visible(next))next.focus();pendingFocus?.disconnect();}
  }):null;
  pendingFocus?.observe(dialog,{childList:true,subtree:true});
  const key=(event:KeyboardEvent)=>{
   if(!isActive())return;
   if(event.key==='Escape'&&(modal||dialog.contains(document.activeElement))){event.preventDefault();event.stopPropagation();if(!cannotClose.current)close.current();}
   if(modal&&event.key==='Tab'){const list=focusables(),first=list[0],last=list[list.length-1];if(!first){event.preventDefault();dialog.focus();}else if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){event.preventDefault();last?.focus();}else if(!event.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){event.preventDefault();first.focus();}}
  };
  const containFocus=(event:FocusEvent)=>{if(modal&&isActive()&&event.target instanceof Node&&!dialog.contains(event.target))(focusables()[0]??dialog).focus();};
  document.addEventListener('keydown',key,true);
  document.addEventListener('focusin',containFocus);
  return()=>{pendingFocus?.disconnect();document.removeEventListener('keydown',key,true);document.removeEventListener('focusin',containFocus);states.forEach(([el,value])=>{el.inert=value});if(restore.current()&&previous?.isConnected&&visible(previous)&&(modal||document.activeElement===document.body||dialog.contains(document.activeElement)))previous.focus(restoreScroll?{preventScroll:true}:undefined);for(const s of scrollParents)if(s.element.isConnected){s.element.scrollTop=s.top;s.element.scrollLeft=s.left;}};
 },[modal,restoreScroll,initialFocus]);
 return createPortal(<div style={overlayStyle} className={`rose-overlay${modal?'':' is-nonmodal'}${nativeWindow?' is-native-window':''}${overlayClassName?' '+overlayClassName:''}`} onMouseDown={event=>{if(closeOnBackdrop&&!closeDisabled&&event.target===event.currentTarget)onClose();}}><section ref={ref} className={`rose-dialog${overlayClassName.includes('quick-memo-surface')||overlayClassName.includes('instructor-preview-overlay')?'':' td2-dialog'}`} role={role} aria-describedby={describedBy} aria-modal={modal?true:undefined} aria-labelledby={id} tabIndex={-1}><header className="rose-dialog-header"><h1 id={id}>{title}</h1>{headerAction}{!hideCloseButton&&!nativeWindow&&<button type="button" disabled={closeDisabled} aria-label={`${title} 닫기`} onClick={onClose}><X size={20}/></button>}</header><div className="rose-dialog-content">{children}</div></section></div>,document.body);
}
