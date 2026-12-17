import {SendSchoolPurchase} from './SendSchoolPurchase';
import {updateWorkRegistry} from '../../../src/components/workspace/UpdateWorkGuard';
import {useUpdateWorkGuard} from '../../../src/components/workspace/UpdateWorkGuard';
import {useWorkConfirmation} from '../WorkConfirmation';
import type {DropDelivery,DropFile} from '../../file-drop-protocol';
import {usePurchaseSettings} from './usePurchaseSettings';
import {inventoryPurchaseItems,type InventoryPurchaseRequest} from './inventoryPurchase';
import {reconcilePurchaseSettlement} from './purchase/purchaseSettlement';
import {PurchaseImageImport} from './PurchaseImageImport';
import { PurchaseImportControls } from './PurchaseImportControls';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PurchaseHelperPanel } from './components/desktop/PurchaseHelperPanel';
import { usePurchaseItemEditing } from './purchase/usePurchaseItemEditing';
import { createEmptyPurchaseItem, appendPurchaseItemsWithSessionIds } from './purchase/purchaseDomain';
import { defaultPurchaseOutputColumns, type PurchaseDraft, type PurchaseSettlement } from './purchase/types';
import './source.css';
// Settings persist independently from session-only items/draft/settlement. No Tauri migration or account access.
export function PurchaseSession({open,onClose,incoming,onIncomingApplied,dropped,onDropFilesDone}:{readonly dropped?:DropDelivery;readonly onDropFilesDone?:(ids:readonly string[])=>void;readonly open:boolean;readonly onClose:()=>void;readonly incoming?:InventoryPurchaseRequest|null;readonly onIncomingApplied?:(id:string)=>void}) {
 const confirmWork=useWorkConfirmation();
 const [dropFile,setDropFile]=useState<{token:string;sourceId:string;requestId:string}>(),[dropImages,setDropImages]=useState<{token:string;requestId:string}>();
 const startDrop=(file:DropFile)=>{if(dropFile||dropImages)return;setFormat(file.kind==='csv'?'csv':file.kind==='pdf'?'pdf':'excel');setDropFile({token:dropped!.token,sourceId:file.id,requestId:crypto.randomUUID()});};
 const [format,setFormat]=useState<'csv'|'excel'|'pdf'>('csv');
 const [editing,onEdit]=usePurchaseItemEditing(open);
 const sequence=useRef(0);
 const settings=usePurchaseSettings();
 const columns=settings.document?.outputColumns??defaultPurchaseOutputColumns;
 const draftTemplates=settings.document?.draftTemplates??[];
 const importTemplates=settings.document?.importTemplates??[];
 const settingsBusy=!settings.ready||settings.busy;
 const [draft,onDraftChange]=useState<PurchaseDraft|null>(null);

 const [settlement,setSettlement]=useState<PurchaseSettlement|null>(null);
 useEffect(()=>{if(settlement!==null){const next=reconcilePurchaseSettlement(settlement,editing.items);if(next!==settlement)setSettlement(next);}},[settlement,editing.items]);
 const sessionSnapshot=JSON.stringify([editing.items,draft,settlement]);
 const [acknowledgedClose,setAcknowledgedClose]=useState<string|null>(null);
 useLayoutEffect(()=>{if(open)setAcknowledgedClose(null);},[open]);
 // Closing is explicit consent for this exact session, not an implicit deletion.
 // Reopening or a late content change restores the global protection.
 useUpdateWorkGuard('구매 도우미',((editing.items.length>0||draft!==null||settlement!==null)&&acknowledgedClose!==sessionSnapshot)||settings.busy||Boolean(dropFile||dropImages));
 const [notice,setNotice]=useState('');
 const received=useRef(new Set<string>());
 useEffect(()=>{if(!open||!incoming||received.current.has(incoming.id))return;
  received.current.add(incoming.id);
  try{const items=inventoryPurchaseItems(incoming.lines,()=>`electron-session-${sequence.current++}`);onEdit({type:'append',items});setNotice(`물품관리에서 ${items.length}개 구매 품목을 추가했습니다. 단가를 입력해 주세요. 재고는 변경되지 않았습니다.`);}
  catch{setNotice('구매 품목을 전달하지 못했습니다. 기존 품목은 유지됩니다. 물품관리에서 수량과 규격을 확인해 주세요.');}
  onIncomingApplied?.(incoming.id);
 },[open,incoming,onEdit,onIncomingApplied]);
 const requestClose=async()=>{
  if(settings.busy||dropFile||dropImages||updateWorkRegistry.pending().some(label=>['구매 파일 처리','구매 이미지 처리','구매 출력 처리'].includes(label))){setNotice('진행 중인 처리를 마치거나 취소한 뒤 닫아 주세요. 입력은 유지됩니다.');return;}
  const hasSession=editing.items.length>0||draft!==null||settlement!==null||updateWorkRegistry.pending().some(label=>label.startsWith('구매'));
  if(hasSession&&!await confirmWork({title:'구매 도우미',message:'작성한 품목·품의는 앱을 종료하면 사라집니다. 계속 사용하려면 출력하거나 내용을 보관해 주세요. 작업을 닫을까요?',action:'작업 닫기',danger:true}))return;
  onEdit({type:'invalidate',reason:'패널을 닫아'});setAcknowledgedClose(sessionSnapshot);onClose();
 };
 return <div hidden={!open} inert={!open} style={{display:open?undefined:'none'}}>

  {open&&<PurchaseHelperPanel settingsStatus={<div className="purchase-import-templates" aria-label="품의 설정 상태" style={{flexShrink:0}}><p role="status">{settings.busy?'품의 설정 처리 중…':settings.message||'품의 설정을 저장할 수 없습니다. 품목·원고는 세션에서 계속 편집할 수 있습니다.'}</p><button type="button" disabled={settings.busy} onClick={()=>void settings.load()}>품의 설정 다시 불러오기</button></div>} settingsBusy={settingsBusy} importSettings={settings.ready?<section className="purchase-import-templates" aria-label="저장된 가져오기 설정" style={{maxHeight:'min(200px, 25dvh)',overflowY:'auto',flexShrink:0}}><strong>저장된 열 설정</strong>{importTemplates.length?importTemplates.map(t=><div key={t.id}><span>{t.name} · {Object.keys(t.mapping).length}개 열 연결</span><button type="button" disabled={settingsBusy} aria-label={`${t.name} 열 설정 삭제`} onClick={async ()=>{if((await confirmWork({title:"구매 도우미",message:`'${t.name}' 열 설정을 삭제할까요? 현재 품목은 변경하지 않습니다.`,action:"삭제",danger:true})))void settings.save({importTemplates:importTemplates.filter(x=>x.id!==t.id)});}}>삭제</button></div>):<p>저장된 설정이 없습니다. CSV/Excel 열 지정에서 저장할 수 있습니다.</p>}<button type="button" disabled={settingsBusy} onClick={async ()=>{if((await confirmWork({title:"구매 도우미",message:'Purchase 템플릿과 출력 열 설정을 초기화할까요? 현재 품목·품의 원고·정산은 유지됩니다.',action:"설정 초기화",danger:true})))void settings.save({draftTemplates:[],importTemplates:[],outputColumns:defaultPurchaseOutputColumns});}}>품의 설정 초기화</button></section>:undefined} settlement={settlement} onSettlementChange={setSettlement} editing={editing} columns={columns} draft={draft} draftTemplates={draftTemplates}
   fileControls={<><SendSchoolPurchase items={editing.items}/>{dropped&&<section aria-label="드롭 파일 가져오기" style={{maxHeight:'22dvh',overflow:'auto',flexShrink:0}}><p>드롭 파일은 검토용으로만 가져옵니다. 기존 품목은 적용 확인 전까지 유지합니다.</p>{dropped.files.filter(f=>!['png','jpg','jpeg'].includes(f.kind)).map(f=><button key={f.id} type="button" disabled={!!dropFile||!!dropImages} onClick={()=>startDrop(f)}>{f.name} 가져오기</button>)}{dropped.files.some(f=>['png','jpg','jpeg'].includes(f.kind))&&<button type="button" disabled={!!dropFile||!!dropImages} onClick={()=>setDropImages({token:dropped.token,requestId:crypto.randomUUID()})}>드롭 이미지 가져오기</button>}<button type="button" disabled={!!dropFile||!!dropImages} onClick={()=>{void window.electronWork.fileDrop?.cancel({token:dropped.token});onDropFilesDone?.(dropped.files.map(f=>f.id));}}>남은 드롭 파일 취소</button></section>}<label>가져오기 형식<select aria-label="가져오기 형식" disabled={!!dropFile||!!dropImages} value={format} onChange={e=>setFormat(e.target.value as "csv"|"excel"|"pdf")}><option value="csv">CSV</option><option value="excel">XLSX/XLS</option><option value="pdf">텍스트 PDF</option></select></label><PurchaseImportControls dropRequest={dropFile} onDropSettled={consumed=>{if(consumed&&dropFile)onDropFilesDone?.([dropFile.sourceId]);setDropFile(undefined);}} key={format} format={format} templates={importTemplates} settingsBusy={settingsBusy} onTemplatesChange={templates=>settings.save({importTemplates:templates})} items={editing.items} onNotice={setNotice} onApply={(items,replace)=>{const incoming=appendPurchaseItemsWithSessionIds([],items,()=>`electron-session-${sequence.current++}`);onEdit({type:replace?'replace':'append',items:incoming});if(replace){onDraftChange(null);setSettlement(null);}}}/><PurchaseImageImport dropRequest={dropImages} onDropSettled={consumed=>{if(consumed&&dropped)onDropFilesDone?.(dropped.files.filter(f=>['png','jpg','jpeg'].includes(f.kind)).map(f=>f.id));setDropImages(undefined);}} items={editing.items} onNotice={setNotice} onApply={(items,replace)=>{const incoming=appendPurchaseItemsWithSessionIds([],items,()=>`electron-session-${sequence.current++}`);onEdit({type:replace?'replace':'append',items:incoming});if(replace){onDraftChange(null);setSettlement(null);}}}/></>}
   onAddItem={()=>onEdit({type:'append',items:[createEmptyPurchaseItem(`electron-session-${sequence.current++}`)]})}
   onEdit={onEdit} onColumnsChange={outputColumns=>settings.save({outputColumns})} onDraftChange={onDraftChange} onDraftTemplatesChange={draftTemplates=>settings.save({draftTemplates})}
   onClose={()=>void requestClose()} onNotice={setNotice}/>}
  {open&&notice&&<div className="p0-notice" role="status">{notice}<button type="button" onClick={()=>setNotice('')}>닫기</button></div>}
 </div>;
}
