import {useEffect,useState} from 'react';
import type {DesktopWorkspaceApi} from '../workspace-desktop-protocol';
import type {SchoolState} from '../../school-workspace/school02/core/types';
export function PersonalInventorySchoolNotice({onOpen}:{onOpen:()=>void}){
 const api=(window as Window&{electronWorkspaceDesktop?:DesktopWorkspaceApi}).electronWorkspaceDesktop;
 const [school,setSchool]=useState('');
 useEffect(()=>{if(!api)return;let live=true,epoch=0;const read=async()=>{const g=++epoch;setSchool('');try{const connection=await api.status();if(!connection.connected)return;const s=await api.school.state()as SchoolState;if(live&&g===epoch&&s.workspace.phase==='approved'&&s.selected)setSchool(s.self.memberships.find(m=>m.school_id===s.selected)?.school_name??'연결된 학교');}catch{/* Local stock remains available independently. */}};const off=api.onChanged(()=>void read());void read();return()=>{live=false;epoch++;off();};},[api]);
 return <aside aria-label="물품 저장 위치"><p>개인 물품관리 · 이 PC의 로컬 저장소</p>{school&&<><p>{school}의 물품·의약품은 학교 공동 공간에서 함께 관리하세요. 개인 원본과 백업은 자동 이전하거나 합치지 않습니다.</p><button type="button" onClick={onOpen}>우리 보건실 물품·의약품 관리 열기</button></>}</aside>;
}
