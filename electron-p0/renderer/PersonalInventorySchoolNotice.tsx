export function PersonalInventorySchoolNotice({onOpen}:{onOpen:()=>void}){
 return <aside aria-label="물품 저장 위치">
   <p>개인 물품관리 · 이 PC에만 저장되며 학교 공동 재고로 자동 이전되지 않습니다.</p>
   <button type="button" className="button button--secondary" onClick={onOpen}>우리 보건실 물품·의약품 관리 열기</button>
 </aside>;
}
