import type {State} from '../../school-workspace/school07/core/types';
import type {InventoryCheckTask} from '../../src/inventory-tasks/InventoryTasksContext';
/** A projection of current school stock; never writes or deletes personal tasks/memos. */
export function inventoryCheckTasks(state:State,school:string):InventoryCheckTask[]{
 if(state.phase!=='ready'||state.school_id!==school)return [];
 const items=state.items.filter(i=>i.active);
 const groups=[['low','부족 물품 구매 확인',items.filter(i=>i.is_low)],['soon',`유효기간 임박 물품 확인 — ${state.context?.soon_days??30}일 이내`,items.filter(i=>i.soon_quantity>0)],['expired','유효기간 경과 물품 확인',items.filter(i=>i.expired_quantity>0)]] as const;
 return groups.filter(([, ,rows])=>rows.length>0).map(([kind,label,rows])=>({id:`school-inventory:${school}:${kind}`,title:kind==='low'?`${label} — ${rows[0].item_name}${rows.length>1?` 외 ${rows.length-1}종`:''}`:`${label} — ${rows.length}종`}));
}
