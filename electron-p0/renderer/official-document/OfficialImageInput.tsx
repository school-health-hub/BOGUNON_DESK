import {useEffect,useRef,useState} from 'react';
import {useWorkConfirmation} from '../WorkConfirmation';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import type {ImageSelection,ImageBox} from '../../purchase-image-protocol';
import type {OfficialImagePreview} from '../../protocol';
type Page={id:string;boxes:ImageBox[]};
export function OfficialImageInput({onText,onInvalidate,onPending,locked:blocked=false,initialSelection,compact=false}:{compact?:boolean;initialSelection?:ImageSelection|null;locked?:boolean;onText:(text:string)=>void|Promise<boolean>;onInvalidate:()=>void;onPending:(pending:boolean)=>void}){
 const api=window.electronWork?.officialImages,confirm=useWorkConfirmation();
 const [selection,setSelection]=useState<ImageSelection|null>(null),[pages,setPages]=useState<Page[]>([]);
 const [preview,setPreview]=useState<OfficialImagePreview|null>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[reviewed,setReviewed]=useState(false);
 const epoch=useRef(0),locked=useRef(false),live=useRef(true),props=useRef({onText,onInvalidate,onPending});props.current={onText,onInvalidate,onPending};
 const drag=useRef<{id:string;x:number;y:number}|null>(null);
 useUpdateWorkGuard('공문 이미지 검토',busy||pages.length>0);
 useEffect(()=>{props.current.onPending(busy||pages.length>0);},[busy,pages.length]);
 useEffect(()=>{live.current=true;return()=>{live.current=false;epoch.current++;void api?.clear();props.current.onPending(false);};},[api]);
 const adopted=useRef<string|null>(null);
 useEffect(()=>{if(!initialSelection||adopted.current===initialSelection.token)return;adopted.current=initialSelection.token;setSelection(initialSelection);setPages(initialSelection.sources.map(source=>({id:source.id,boxes:[]})));setPreview(null);setReviewed(false);props.current.onInvalidate();setNotice(compact?'':'달력에서 가져온 이미지입니다. 개인정보를 확인하고 필요한 영역을 가려 주세요.');},[initialSelection]);
 const invalidate=()=>{epoch.current++;setPreview(null);setReviewed(false);props.current.onInvalidate();};
 const pick=async(paste=false)=>{
  if(!api||blocked||locked.current)return;
  if(pages.length&&!await confirm({title:'공문 이미지',message:'새 이미지로 바꿀까요? 현재 원문과 이미 등록한 할 일은 유지됩니다.',action:'이미지 바꾸기'}))return;
  locked.current=true;setBusy(true);const token=++epoch.current;
  try{const r=await (paste?api.paste():api.pick());if(!live.current||epoch.current!==token)return;
   if(!r.ok){setNotice(r.error.message);return;}if(!r.data){setNotice(paste?'클립보드에 PNG/JPEG 이미지가 없거나 붙여넣기를 취소했습니다. 기존 입력을 유지합니다.':'선택을 취소했습니다. 기존 입력을 유지합니다.');return;}
   setSelection(r.data);setPages(r.data.sources.map(s=>({id:s.id,boxes:[]})));setPreview(null);setReviewed(false);props.current.onInvalidate();setNotice('이미지 순서와 개인정보를 확인하고 필요한 영역을 가려 주세요. 아직 분석·전송하지 않았습니다.');
  }catch{if(live.current)setNotice('이미지를 읽지 못했습니다. 기존 입력을 유지합니다.');}finally{locked.current=false;if(live.current)setBusy(false);}
 };
 const change=(next:Page[])=>{if(busy||blocked)return;invalidate();setPages(next);};
 const prepare=async()=>{
  if(!api||!selection||!pages.length||locked.current)return;locked.current=true;setBusy(true);const token=++epoch.current;
  try{const r=await api.prepare({token:selection.token,pages});if(!live.current||epoch.current!==token)return;if(!r.ok){setNotice(r.error.message);return;}setPreview(r.data);setReviewed(false);setNotice('아래 가림 적용본을 확인하세요. 이 이미지로 로컬 OCR만 실행하며 이미지는 외부 AI에 보내지 않습니다.');}
  catch{if(live.current)setNotice('가림 미리보기를 만들지 못했습니다. 기존 입력을 유지합니다.');}
  finally{locked.current=false;if(live.current)setBusy(false);}
 };
 const analyze=async()=>{
  if(!api||!preview||!reviewed||locked.current)return;locked.current=true;setBusy(true);const token=++epoch.current;
  try{const r=await api.analyze({revision:preview.revision});if(!live.current||epoch.current!==token)return;if(!r.ok){setNotice(r.error.message);return;}
   if(await props.current.onText(r.data.text)===false){setNotice('원문 교체를 취소했습니다. OCR 입력과 기존 원문을 유지합니다.');return;}setNotice('가림 적용본의 OCR 텍스트를 원문에 반영했습니다. 오인식·개인정보를 수정한 뒤 기존 AI 전송 검토에서 직접 승인하세요.');
  }catch{if(live.current)setNotice('OCR을 완료하지 못했습니다. 기존 원문과 이미지는 유지합니다.');}
  finally{locked.current=false;if(live.current)setBusy(false);}
 };
 const cancel=()=>{epoch.current++;void api?.cancel();setNotice('처리를 취소했습니다. 원문과 선택 이미지를 유지합니다.');};
 const draw=(id:string,e:React.PointerEvent<SVGSVGElement>,finish:boolean)=>{
  const source=selection?.sources.find(s=>s.id===id);if(!source||busy||blocked)return;
  const matrix=e.currentTarget.getScreenCTM();if(!matrix)return;const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()),x=Math.max(0,Math.min(source.width,Math.round(point.x))),y=Math.max(0,Math.min(source.height,Math.round(point.y)));
  if(!finish){drag.current={id,x,y};e.currentTarget.setPointerCapture(e.pointerId);return;}
  const start=drag.current;drag.current=null;if(!start||start.id!==id)return;
  const box:ImageBox=[Math.min(x,start.x),Math.min(y,start.y),Math.max(x,start.x),Math.max(y,start.y)];
  if(box[2]>box[0]&&box[3]>box[1])change(pages.map(p=>p.id===id?{...p,boxes:[...p.boxes,box].slice(0,24)}:p));
 };
 const controls=<><details className="od-help"><summary>지원 형식·용량 및 처리 방식</summary>  <p>PNG/JPEG 최소 256×128 · 한 변 최대 8192px · 최대 10장 · 장당 10MiB · 1,200만 픽셀 · 순서대로 로컬 OCR. 이 영역에서 Ctrl+V로 붙여넣을 수 있습니다.</p>
  <p>직접 이미지 AI 전송은 이 경로에서 지원하지 않습니다. 기존 AI 연결에 검토한 OCR 텍스트만 전달합니다. 원본 이미지는 외부로 보내지 않습니다.</p>
</details>
  <div className="od-ai-actions"><button type="button" className="rose-primary" disabled={!api||busy||blocked} onClick={()=>void pick()}>공문 이미지 선택</button><button type="button" className="rose-primary" disabled={!api||busy||blocked} onClick={()=>void pick(true)}>클립보드 이미지 붙여넣기</button>
   {!!pages.length&&<button type="button" disabled={busy||blocked} onClick={async()=>{if(await confirm({title:'공문 이미지',message:'선택 이미지와 가림을 지울까요? 원문과 등록한 업무는 유지됩니다.',action:'이미지 정리'})){invalidate();void api?.clear();setSelection(null);setPages([]);}}}>이미지 정리</button>}
  </div></>;
 return <section className="od-image-input" tabIndex={0} aria-label="공문 캡처 이미지" onPaste={event=>{if([...event.clipboardData.items].some(i=>i.kind==='file'&&['image/png','image/jpeg'].includes(i.type))){event.preventDefault();void pick(true);}}}>
  <h2>{compact&&pages.length?'1. 공문 이미지 확인':'1. 공문 입력'}</h2>{compact&&pages.length?null:<p>공문을 캡처한 뒤 이 영역에서 <strong>Ctrl+V</strong>를 누르거나 이미지를 선택하세요.</p>}{blocked&&<p>AI 검토·미등록 업무 후보를 먼저 정리한 뒤 이미지를 변경할 수 있습니다.</p>}
  {compact&&pages.length>0?<details className="od-image-manage"><summary>이미지 변경·관리</summary>{controls}</details>:controls}
  {!api&&<p role="status">이 실행본에는 공문 이미지 연결이 없습니다. 텍스트·문서 가져오기를 이용하세요.</p>}
  <div className="od-image-pages">{pages.map((p,index)=>{const s=selection!.sources.find(s=>s.id===p.id)!;return <article key={p.id}>
   <strong>이미지 {index+1} · {s.width} × {s.height}</strong>
   {(!compact||pages.length>1)&&<div className="od-ai-actions"><button disabled={busy||blocked||index===0} onClick={()=>{const next=[...pages];[next[index-1],next[index]]=[next[index],next[index-1]];change(next);}}>이미지 {index+1} 앞으로</button><button disabled={busy||blocked||index===pages.length-1} onClick={()=>{const next=[...pages];[next[index+1],next[index]]=[next[index],next[index+1]];change(next);}}>이미지 {index+1} 뒤로</button><button disabled={busy||blocked} onClick={()=>change(pages.filter(x=>x.id!==p.id))}>이미지 {index+1} 제거</button></div>}
   <svg aria-label={'이미지 '+(index+1)+' 개인정보 가림'} role="img" viewBox={'0 0 '+s.width+' '+s.height} onPointerDown={ev=>draw(p.id,ev,false)} onPointerUp={ev=>draw(p.id,ev,true)} onPointerCancel={()=>{drag.current=null;}}>
    <image href={s.thumbnail} width={s.width} height={s.height}/>{p.boxes.map((b,i)=><rect key={i} x={b[0]} y={b[1]} width={b[2]-b[0]} height={b[3]-b[1]} fill="black"/>)}
   </svg>
   <p>개인정보가 있는 부분을 드래그해 가리세요. 적용본에서 한 번 더 확인합니다.</p>
   <details className="od-help"><summary>가림 상세 옵션 · 숫자로 영역 지정</summary><form onSubmit={ev=>{ev.preventDefault();const f=new FormData(ev.currentTarget),v=['x','y','w','h'].map(k=>Number(f.get(k)));if(v.some(n=>!Number.isFinite(n))||v[2]<=0||v[3]<=0||v[0]+v[2]>100||v[1]+v[3]>100)return;const b:ImageBox=[Math.floor(v[0]*s.width/100),Math.floor(v[1]*s.height/100),Math.ceil((v[0]+v[2])*s.width/100),Math.ceil((v[1]+v[3])*s.height/100)];change(pages.map(x=>x.id===p.id?{...x,boxes:[...x.boxes,b].slice(0,24)}:x));}}>
    {['x','y','w','h'].map((k,i)=><label key={k}>{['왼쪽','위','너비','높이'][i]} %<input aria-label={'이미지 '+(index+1)+' 가림 '+k} name={k} type="number" min="0" max="100" defaultValue={i<2?0:10} disabled={busy||blocked}/></label>)}<button disabled={busy||blocked}>가림 추가</button>
   </form></details>
   {p.boxes.map((_,i)=><button key={i} disabled={busy||blocked} onClick={()=>change(pages.map(x=>x.id===p.id?{...x,boxes:x.boxes.filter((_,j)=>j!==i)}:x))}>이미지 {index+1} 가림 {i+1} 해제</button>)}
  </article>;})}</div>
  {!!pages.length&&<button type="button" disabled={busy||blocked} onClick={()=>void prepare()}>가림 적용본 확인</button>}
  {preview&&<div aria-label="실제 OCR 입력 이미지">{preview.pages.map((p,i)=><figure key={p.id}><img src={p.dataUrl} alt={'가림 적용본 '+(i+1)}/><figcaption>로컬 OCR 입력 {i+1} · 원본 파일은 변경하지 않음</figcaption></figure>)}<label><input type="checkbox" checked={reviewed} disabled={busy||blocked} onChange={ev=>setReviewed(ev.target.checked)}/>가림 적용본과 순서를 확인했습니다</label><button disabled={busy||blocked||!reviewed} onClick={()=>void analyze()}>확인한 이미지 로컬 OCR</button></div>}
  {busy&&<button onClick={cancel}>공문 이미지 처리 취소</button>}{(!compact||notice)&&<p role="status">{notice}</p>}
 </section>;
}
