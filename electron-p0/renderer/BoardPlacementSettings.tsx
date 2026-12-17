import { useEffect, useState } from 'react';
import { defaultBoardPlacement, legacyBoardPlacement, type BoardPlacement, type DesktopSurfaceBridge, type DesktopSurfaceDocument, type WorkspaceWidthPreset } from '../desktop-surface-protocol';

const widthOptions:readonly Readonly<{id:WorkspaceWidthPreset;label:string;detail:string}>[]=[
  {id:'compact',label:'Compact',detail:'작업 가능 영역의 약 40%'},
  {id:'standard',label:'Standard',detail:'작업 가능 영역의 약 55%'},
  {id:'wide',label:'Wide',detail:'작업 가능 영역의 약 75%'},
  {id:'full',label:'Full Workspace',detail:'보호 영역을 제외한 최대 폭'},
];

export function BoardPlacementSettings({ bridge }: { readonly bridge: DesktopSurfaceBridge }) {
  const [document, setDocument] = useState<DesktopSurfaceDocument>();
  const [draft, setDraft] = useState<BoardPlacement>(defaultBoardPlacement);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  useEffect(() => {
    let active = true;
    void bridge.read().then(value => {
      if (!active) return;
      setDocument(value);
      setDraft(value.boardPlacement ?? legacyBoardPlacement);
    }).catch(() => { if (active) setStatus('화면 배치를 불러오지 못했습니다.'); });
    return () => { active = false; };
  }, [bridge]);
  const apply = async () => {
    setBusy(true);
    try {
      const value = await bridge.placeBoard(draft);
      setDocument(value);
      setStatus('화면 배치를 적용했습니다.');
    } catch {
      setStatus('화면 배치를 적용하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  };
  return <section aria-label="화면 배치">
    <h3>업무 공간 너비</h3>
    <fieldset disabled={!document || busy}>
      <legend>너비 프리셋</legend>
      {widthOptions.map(option=><label key={option.id}><input type="radio" name="workspace-width" checked={document?.workspaceWidth===option.id} onChange={()=>{
        setBusy(true);void bridge.setWorkspaceWidth(option.id).then(value=>{setDocument(value);setStatus(`${option.label} 너비를 적용했습니다.`);}).catch(()=>setStatus('업무 공간 너비를 적용하지 못했습니다.')).finally(()=>setBusy(false));
      }}/><span><strong>{option.label}</strong> · {option.detail}</span></label>)}
      {document?.workspaceWidth===undefined&&<p>기존 표시 너비를 유지하고 있습니다.</p>}
      <p>바탕화면 아이콘 보호 영역 때문에 실제 적용 폭이 더 작아질 수 있습니다. 위젯 배치는 변경되지 않습니다.</p>
      <button type="button" onClick={()=>{setBusy(true);void bridge.setWorkspaceWidth(null).then(value=>{setDocument(value);setStatus('너비만 기존 표시 방식으로 되돌렸습니다.');}).catch(()=>setStatus('너비를 초기화하지 못했습니다.')).finally(()=>setBusy(false));}}>너비만 초기화</button>
    </fieldset>
    <h3>화면 배치</h3>
    <fieldset disabled={!document || busy}>
      <legend>사용 방식</legend>
      <label><input type="radio" name="board-preset" checked={draft.preset === 'shared'} onChange={() => setDraft({ ...draft, preset: 'shared' })}/>바탕화면과 함께 사용</label>
      <label><input type="radio" name="board-preset" checked={draft.preset === 'dedicated'} onChange={() => setDraft({ ...draft, preset: 'dedicated' })}/>한쪽 모니터를 업무용으로 사용</label>
      <label>배치 대상 모니터
        <select disabled={draft.preset === 'shared'} value={draft.target ?? ''} onChange={event => setDraft({ ...draft, target: event.target.value || null })}>
          <option value="">주 화면</option>
          {Object.entries(document?.profiles ?? {}).filter(([key, profile]) => !profile.dormant || key === draft.target).map(([key, profile]) =>
            <option key={key} value={key} disabled={profile.dormant}>{profile.monitor.label} · {Math.round(profile.monitor.scaleFactor * 100)}%{profile.dormant ? ' · 연결 해제' : ''}</option>)}
        </select>
      </label>
      <label>바탕화면 아이콘 공간 너비
        <select value={draft.iconSpace} onChange={event => setDraft({ ...draft, iconSpace: Number(event.target.value) })}>
          {[20, 21, 22, 23, 24, 25].map(value => <option key={value} value={value}>{value}%</option>)}
        </select>
      </label>
      <p>미리보기 · {draft.preset === 'shared' ? `왼쪽 ${draft.iconSpace}% 바탕화면 / 오른쪽 ${100 - draft.iconSpace}% 업무 보드` : '선택한 화면에 업무 보드'}</p>
      <p>이 설정은 BOGUNON DESK 배치에만 적용됩니다.</p>
      <button type="button" onClick={() => void apply()}>적용</button>
      <button type="button" onClick={() => { setDraft(document?.boardPlacement ?? legacyBoardPlacement); setStatus('변경을 취소했습니다.'); }}>취소</button>
      <button type="button" onClick={() => setDraft(defaultBoardPlacement)}>기본 배치 복원</button>
    </fieldset>
    <p role="status">{status}</p>
  </section>;
}
