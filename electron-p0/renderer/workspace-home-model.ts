import type {ActivityState} from '../../school-workspace/school04/core/types';
import type {Membership} from '../../school-workspace/school02/core/types';
export const roleLabel=(role?:string)=>(({SCHOOL_ADMIN:'학교 관리자',HEALTH_TEACHER:'보건교사',HEALTH_ASSISTANT:'보건지원강사'} as Record<string,string>)[role??'']??'역할 확인');
export function preferredSchool(memberships:Membership[],selected?:string,remembered?:string|null){
 const active=memberships.filter(m=>m.status==='active');
 if(active.some(m=>m.school_id===selected))return selected;
 if(active.length===1)return active[0].school_id;
 return active.find(m=>m.school_id===remembered)?.school_id;
}
export function preferenceKey(user?:string){return user?'desk.workspace.last-school.v1:'+user:undefined;}
export function homeSummary(state:ActivityState,school:string,now=new Date()){
 if(state.phase!=='ready'||state.school_id!==school||!state.context)return undefined;
 const {membership_id,epoch}=state.context;
 const notes=state.notes.filter(n=>n.status==='OPEN'&&n.ack_required&&!n.acknowledged&&n.targets.some(t=>t.active&&t.membership_id===membership_id&&t.epoch===epoch&&!t.acknowledged));
 const events=state.events.filter(e=>e.status==='SCHEDULED'&&Number.isFinite(Date.parse(e.end_at))&&Date.parse(e.end_at)>now.getTime()).sort((a,b)=>a.start_at.localeCompare(b.start_at));
 const tasks=state.tasks.filter(t=>!t.archived_at&&!['DONE','CANCELLED'].includes(t.status)&&t.assignees.some(a=>a.active&&a.membership_id===membership_id&&a.epoch===epoch)).sort((a,b)=>(a.due_date??'9999').localeCompare(b.due_date??'9999'));
 return {notes,events,tasks};
}
