export {noCompactor} from 'react-grid-layout';
import { GridLayout as ExistingGridLayout } from 'react-grid-layout';
import { useCallback,useLayoutEffect,useRef,useState,type ComponentProps } from 'react';
/** Electron layout only: measure the grid itself, excluding its parent's
 * padding and classic Windows scrollbar. Stored grid units are unchanged. */
export function GridLayout(props: ComponentProps<typeof ExistingGridLayout>) {
  const grid=useRef<HTMLDivElement|null>(null),[contentWidth,setContentWidth]=useState<number|null>(null);
  const attach=useCallback((element:HTMLDivElement|null)=>{
    grid.current=element;
    if(typeof props.innerRef==='function')props.innerRef(element);
    else if(props.innerRef)props.innerRef.current=element;
  },[props.innerRef]);
  useLayoutEffect(()=>{
    const element=grid.current;if(!element)return;
    const update=(width:number)=>{if(Number.isFinite(width)&&width>0)setContentWidth(width);};
    const updateFromElement=()=>update(element.clientWidth);
    updateFromElement();
    const observer=new ResizeObserver(([entry])=>{if(entry)update(entry.contentRect.width);});
    observer.observe(element);
    window.addEventListener('resize',updateFromElement);
    return()=>{observer.disconnect();window.removeEventListener('resize',updateFromElement);};
  },[]);
  useLayoutEffect(()=>{
    const width=grid.current?.clientWidth;
    if(width!==undefined&&width>0)setContentWidth(width);
  },[props.width]);
  const cancel=props.dragConfig?.cancel?.replace(/\bbutton\b(?!:not\(\.widget-frame__drag\))/g,'button:not(.widget-frame__drag)');
  // Visibility/viewport changes may compact the rendered grid. Only an explicit
  // drag/resize completion may replace the user's persisted coordinates.
  return <ExistingGridLayout {...props} innerRef={attach} width={contentWidth??props.width} dragConfig={{...props.dragConfig,cancel}}
    onLayoutChange={undefined}
    onDragStop={(...args)=>{props.onDragStop?.(...args);props.onLayoutChange?.(args[0]);}}
    onResizeStop={(...args)=>{props.onResizeStop?.(...args);props.onLayoutChange?.(args[0]);}}/>;
}
