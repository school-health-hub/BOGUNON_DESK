import {calculateHealthSupportInstructorManager} from './domain.js';
import type {SchoolState} from '../../school02/core/types.js';
import {parseHealthSupportInstructorInput,parseHealthSupportMonthlySettlementInput,parseHealthSupportReplacementInput,parseHealthSupportWorkLogMutation} from './validation.js';
import {monthValue,uuid,teacher,type Action,type Board,type Bridge,type State} from './types.js';
export interface Port {school():Promise<SchoolState>;call(name:'ws_v1_instructor_read'|'ws_v1_instructor_write'|'ws_v2_instructor_read'|'ws_v2_instructor_replace'|'ws_v2_settlement_save'|'ws_v2_budget_correct'|'ws_v2_instructor_write'|'ws_v2_settlement_history',input:Record<string,unknown>,signal:AbortSignal):Promise<unknown>}
/** No independent auth. Every call refreshes the existing approved-school scope. */
export class InstructorController implements Bridge {
 private generation=0;private abort=new AbortController();private busy=-1;
 constructor(private port:Port){}
 invalidate(){this.generation++;this.abort.abort();this.abort=new AbortController();}
 async command(action:Action,input:Record<string,unknown>):Promise<State>{
  const g=this.generation,signal=this.abort.signal,fresh=()=>{if(g!==this.generation||signal.aborted)throw Error('stale');};
  if(this.busy===g)return {phase:'error',message:'저장 중입니다. 다시 확인해 주세요.'};
  const write=action!=='read'&&action!=='history';if(write)this.busy=g;
  try{
   const month=monthValue(input.month);if(!uuid(input.school))throw Error('input');
   const scope=await this.port.school();fresh();
   if(scope.workspace.phase!=='approved'||scope.selected!==input.school)return {phase:'locked',message:'승인된 학교 소속·로그인을 다시 확인해 주세요.'};
   let budgetPeriodId=input.budgetPeriodId??null;let revisions:unknown[]|undefined;
   if(action==='history'){if(!teacher(scope.workspace.context?.role??'')||!uuid(input.id))throw Error('input');revisions=await this.port.call('ws_v2_settlement_history',{p_school_id:input.school,p_instructor_id:input.id},signal)as unknown[];if(!Array.isArray(revisions))throw Error('response');}
   if(write){
    if(!teacher(scope.workspace.context?.role??''))return {phase:'locked',message:'보건교사 편집 권한을 다시 확인해 주세요.'};
    if(!['settings','save','delete','import','replace','settlement','budget','link','history'].includes(action)||!Number.isSafeInteger(input.version)||Number(input.version)<0||!uuid(input.request_id))throw Error('input');
    let payload:unknown;
    if(action==='settings'){const p=input.payload as Record<string,unknown>;payload={...parseHealthSupportInstructorInput(p),id:p.id??null,budgetPeriodId:p.budgetPeriodId??null};if(p.id!=null&&!uuid(p.id)||p.budgetPeriodId!=null&&!uuid(p.budgetPeriodId))throw Error('input');}
    if(action==='save'){const p=input.payload as Record<string,unknown>;payload={...parseHealthSupportWorkLogMutation(p),id:p?.id??null};if(p?.id!==null&&p?.id!==undefined&&!uuid(p.id))throw Error('input');}
    if(action==='delete'){if(!uuid(input.id))throw Error('input');payload={id:input.id};}
    if(action==='import'){if(!Array.isArray(input.payload)||input.payload.length>1000)throw Error('input');payload=input.payload.map(parseHealthSupportWorkLogMutation);}
    if(action==='replace')payload=parseHealthSupportReplacementInput(input.payload);
    if(action==='settlement')payload=parseHealthSupportMonthlySettlementInput(input.payload);
    if(action==='link'){const p=input.payload as Record<string,unknown>;if(!p||!uuid(p.instructorId)||typeof p.memberCode!=='string'||p.memberCode.length>80)throw Error('input');payload={instructorId:p.instructorId,memberCode:p.memberCode};}
    if(action==='budget'){
     const p=input.payload as Record<string,unknown>;if(!p||!uuid(p.id)||typeof p.startDate!=='string'||typeof p.endDate!=='string'||p.startDate>p.endDate||typeof p.totalBudget!=='number'||!Number.isFinite(p.totalBudget)||p.totalBudget<0)throw Error('input');payload=p;
    }
    if(action==='replace'){const value=payload as ReturnType<typeof parseHealthSupportReplacementInput>;await this.port.call('ws_v2_instructor_replace',{p_school_id:input.school,p_current:value.currentInstructorId,p_end:value.currentEndDate,p_replacement:value.replacement,p_expected_version:input.version,p_request_id:input.request_id},signal);}
    else if(action==='settlement')await this.port.call('ws_v2_settlement_save',{p_school_id:input.school,p_value:payload,p_expected_version:input.version,p_request_id:input.request_id},signal);
    else if(action==='budget'){const value=payload as {id:string;startDate:string;endDate:string;totalBudget:number;confirmOutside?:boolean};await this.port.call('ws_v2_budget_correct',{p_school_id:input.school,p_period:value.id,p_start:value.startDate,p_end:value.endDate,p_total:value.totalBudget,p_confirm_outside:value.confirmOutside===true,p_expected_version:input.version,p_request_id:input.request_id},signal);}
    else {const result=await this.port.call('ws_v2_instructor_write',{p_school_id:input.school,p_kind:action,p_payload:payload,p_expected_version:input.version,p_request_id:input.request_id},signal)as {budgetPeriodId?:string};if(result.budgetPeriodId)budgetPeriodId=result.budgetPeriodId;}fresh();
   }
   if(input.budgetPeriodId!==undefined&&!uuid(input.budgetPeriodId))throw Error('input');
   const board=await this.port.call('ws_v2_instructor_read',{p_school_id:input.school,p_month:month,p_budget_period_id:budgetPeriodId},signal) as Board;fresh();
   if(!board||board.school!==input.school||board.month!==month||board.role!==scope.workspace.context?.role||!Number.isSafeInteger(board.version)||board.version<0||typeof board.name!=='string'||board.name.length>120||!Array.isArray(board.logs)||board.logs.length>5000||!Array.isArray(board.schedule)||board.schedule.length>5000||Object.keys(board).some(k=>!['school','month','role','version','name','instructor','instructors','budgetPeriod','budgetPeriods','settlements','logs','schedule'].includes(k)))throw Error('response');
   if(teacher(board.role)){if(board.instructor){parseHealthSupportInstructorInput(board.instructor);if(!uuid(board.instructor.id))throw Error('response');}for(const r of board.logs){parseHealthSupportWorkLogMutation(r);if(!uuid(r.id))throw Error('response');}}else if(board.instructor!==null||board.logs.length||board.instructors?.length||board.settlements?.length||board.budgetPeriod||board.budgetPeriods?.length)throw Error('response');
   for(const r of board.schedule)if(!uuid(r.id)||Object.keys(r).some(k=>!['id','date','startTime','endTime','hours'].includes(k)))throw Error('response');
   // Match JavaScript toFixed rounding in the original, including 1.005-hour boundaries.
   // The read-only server projection contains times only, never private settings or notes.
   const calculated=calculateHealthSupportInstructorManager({workLogs:board.schedule.map(r=>({instructorId:'shared',date:r.date,startTime:r.startTime,endTime:r.endTime}))});
   board.schedule=board.schedule.map((r,n)=>({...r,hours:calculated.workLogs[n].hours}));
   return {phase:'ready',board,...(revisions?{revisions}:{}),message:write?'학교 공유 저장에 반영하고 최신 자료를 확인했습니다.':undefined};
  }catch{return {phase:'error',message:g!==this.generation?'학교·계정이 바뀌어 이전 요청을 폐기했습니다.':'저장·조회하지 못했습니다. 권한·연결·변경 충돌을 확인하세요. 기존 자료는 유지됩니다.'};}
  finally{if(write&&this.busy===g)this.busy=-1;}
 }
}
