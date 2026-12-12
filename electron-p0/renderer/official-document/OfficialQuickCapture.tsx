import {useCallback,useEffect,useState} from 'react';
import {createEmptyOfficialDocumentInput} from '../../../src/official-document/documentGenerator';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {useNativeWorkspace,useNativeWorkspaceClose} from '../../../src/components/workspace/NativeWorkspaceContext';
import {SurfaceDialog} from '../SurfaceDialog';
import {useWorkConfirmation} from '../WorkConfirmation';
import {OfficialImageInput} from './OfficialImageInput';
import {OfficialAiWorkflow} from './OfficialAiWorkflow';
import type {ImageSelection} from '../../purchase-image-protocol';
export function OfficialQuickCapture({onClose,onSettings}:{onClose:()=>void;onSettings:()=>void}){
 const native=useNativeWorkspace(),confirm=useWorkConfirmation();
 const [seed,setSeed]=useState<ImageSelection|null>(null),[loading,setLoading]=useState(true),[source,setSource]=useState(''),[version,setVersion]=useState(0),[stale,setStale]=useState(false),[pending,setPending]=useState(false),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const onDirty=useCallback((value:boolean)=>setDirty(value),[]),onBusy=useCallback((value:boolean)=>setBusy(value),[]);
 useEffect(()=>{let active=true;void window.electronWork.officialImages?.take?.().then(r=>{if(!active)return;if(r.ok)setSeed(r.data);else setNotice(r.error.message);}).catch(()=>{if(active)setNotice('달력에서 이미지를 가져오지 못했습니다. 다시 선택할 수 있습니다.');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
 useUpdateWorkGuard('공문 간편 업무 생성',pending||dirty||busy||!!source);
 const close=async()=>{if(busy)return;if((pending||dirty||source)&&!await confirm({title:'공문 업무 생성',message:'등록하지 않은 분석 내용과 이미지를 닫을까요? 이미 등록한 업무는 유지됩니다.',action:'닫기',danger:true}))return;onClose();};
 useNativeWorkspaceClose(()=>void close());
 return <SurfaceDialog title="공문으로 업무 만들기" nativeWindow={native} onClose={()=>void close()} closeDisabled={busy}><div className="od-quick-capture">
 <nav aria-label="간편 업무 생성 단계"><ol className="od-flow"><li><b>1</b>공문 입력</li><li><b>2</b>내용 확인</li><li><b>3</b>업무 등록</li></ol></nav>
 <p>이미지를 확인하고 필요한 업무만 등록하세요. 원본 이미지는 외부 AI나 Calendar에 보내지 않습니다.</p>
 {notice&&<p role="status">{notice}</p>}
 <OfficialImageInput compact initialSelection={seed} locked={loading||dirty||busy} onPending={setPending} onInvalidate={()=>{setVersion(v=>v+1);setStale(true);}} onText={async text=>{setSource(text);setVersion(v=>v+1);setStale(false);return true;}}/>
 {stale&&source&&<p role="alert">이미지가 변경되었습니다. 가림 적용본으로 OCR을 다시 확인해 주세요.</p>}
 <label>내용 확인 · OCR 텍스트<textarea aria-label="내용 확인 · OCR 텍스트" rows={5} maxLength={50000} disabled={dirty||busy||stale} value={source} onChange={e=>{setSource(e.target.value);setVersion(v=>v+1);}}/></label>
 <OfficialAiWorkflow quick context={{version:String(version),sessionId:0,source,imageText:true,draft:null,input:createEmptyOfficialDocumentInput(),busy:busy||stale,apply:()=>false,onBusyChange:onBusy,onDirtyChange:onDirty}} onSettings={onSettings}/>
 </div></SurfaceDialog>;
}
