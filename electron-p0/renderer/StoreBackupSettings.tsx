import {useEffect,useState} from 'react';
import type {BackupPreview,StoreBackupBridge} from '../store-backup-protocol.js';
export function StoreBackupSettings({bridge}:{bridge:StoreBackupBridge}){
 const [password,setPassword]=useState(''),[repeat,setRepeat]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[preview,setPreview]=useState<BackupPreview|null>(null),[selected,setSelected]=useState(''),[restoring,setRestoring]=useState(false);
 useEffect(()=>()=>{void bridge.cancel();},[bridge]);
 const run=async(action:()=>Promise<void>)=>{if(busy||restoring)return;setBusy(true);setNotice('');try{await action();}catch{setNotice('백업·복원을 완료하지 못했습니다. 기존 데이터는 유지됩니다.');}finally{setBusy(false);setPassword('');setRepeat('');}};
 return <section aria-labelledby="store-backup-title"><h2 id="store-backup-title">Store 데이터 백업·복원</h2>
 <p role="note">앱을 제거하면 이 기기에 저장된 데이터가 삭제될 수 있습니다. 제거하거나 PC를 교체하기 전에 백업 파일을 안전한 위치에 저장해 주세요.</p>
 <p>로컬 일정·할 일·빠른 메모·화면/Dock·Purchase 설정·개인 재고·Finder V1/V2·학교 프로필/행정 설정을 암호화합니다. 저장된 문서가 있는 항목만 포함합니다.</p>
 <p>Finance, 모든 인증정보·DPAPI Vault·OAuth 설정, 온라인 캘린더/공동 서버 자료, 업무 폴더 경로, 도장, 임시 문서와 보건소식지 프로젝트는 포함하지 않습니다. 프로젝트·원본 파일은 해당 도구에서 별도로 보관해 주세요.</p>
 <p>암호는 12자 이상으로 설정하고 백업 파일과 별도로 안전하게 보관해 주세요. 암호를 잃으면 복구할 수 없습니다. 백업하지 않은 자료는 자동 복구되지 않습니다.</p>
 {!preview?<><label>백업 암호<input type="password" autoComplete="new-password" value={password} disabled={busy||restoring} onChange={e=>setPassword(e.target.value)}/></label>
 <label>내보내기 암호 확인<input type="password" autoComplete="new-password" value={repeat} disabled={busy||restoring} onChange={e=>setRepeat(e.target.value)}/></label>
 <div><button type="button" disabled={busy||restoring||password.length<12||password!==repeat} onClick={()=>void run(async()=>{const r=await bridge.exportBackup({password});setNotice(r.ok?'암호화 백업 파일을 저장했습니다. 제거 전에 안전한 외부 위치에 보관됐는지 확인해 주세요.':r.message);})}>암호화 백업 내보내기</button>
 <button type="button" disabled={busy||restoring||password.length<12} onClick={()=>void run(async()=>{const r=await bridge.prepare({password});if(!r.ok){setNotice(r.message);return;}setPreview(r.data);setSelected(r.data.modules[0]?.id??'');})}>백업 파일 선택·검사</button></div></>:<>
 <p>백업 생성: {preview.createdAt}. 한 번에 선택한 모듈 하나를 복원합니다. 다른 모듈과 인증정보는 유지합니다.</p>
 <label>복원할 모듈<select value={selected} disabled={busy||restoring} onChange={e=>setSelected(e.target.value)}>{preview.modules.map(m=><option value={m.id} key={m.id}>{m.label} ({m.bytes} bytes)</option>)}</select></label>
 <p>선택한 모듈의 현재 문서를 백업 문서로 교체합니다. 미저장 작업을 확인한 뒤 앱이 정상 종료·재시작되며 저장 데이터를 다시 읽습니다. 나머지 모듈은 같은 파일에서 이어서 복원할 수 있습니다.</p>
 <button type="button" disabled={busy||restoring||!selected} onClick={()=>void run(async()=>{const r=await bridge.restore({token:preview.token,moduleId:selected});if(r.ok)setRestoring(true);setNotice(r.ok?'작업을 종료하고 선택한 모듈을 복원한 뒤 재시작합니다.':r.message);})}>변경 범위 확인 후 복원</button>
 <button type="button" disabled={busy||restoring} onClick={()=>{void bridge.cancel();setPreview(null);setSelected('');}}>복원 취소</button></>}
 {notice&&<p role="status">{notice}</p>}</section>;
}
