import {BentoMetrics,money} from '../../school-workspace/instructors/ui/desktop-overview';
import {useEffect,useRef,useState} from 'react';
import {z} from 'zod';
import type {DesktopWorkspaceApi,DesktopExtraReply} from '../workspace-desktop-protocol';
import type {Bridge} from '../../school-workspace/instructors/core/types';
import {InstructorWorkspace,type InstructorExtensionProps} from '../../school-workspace/instructors/ui/InstructorWorkspace';
const number=z.number().finite(),id=z.string();
const row=z.object({month:id,instructorId:id,name:id,actualHours:number,plannedHours:number,wages:number,insurance:number,total:number,cumulative:number,remaining:number});
const summarySchema=z.object({summary:z.object({rows:z.array(row),totalBudget:number,actualTotal:number,plannedTotal:number,remaining:number,expectedRemaining:number,usageRate:number}),additional:z.object({feasibleHours:number,reason:id})});
const conditionsSchema=z.object({version:number,conditions:z.array(z.object({instructorId:id,month:id,insurance:number}))});
async function result(reply:Promise<DesktopExtraReply>){const r=await reply;if(!r.ok)throw Error(r.error?.message??'결과를 확인하지 못했습니다. 최신 자료를 확인해 주세요.');return r.value;}
const won=(n:number)=>new Intl.NumberFormat('ko-KR').format(n)+'원';
export function DesktopInstructorWorkspace({api,bridge,school,role}:{api:DesktopWorkspaceApi;bridge:Bridge;school:string;role?:string}){
 const[revision,setRevision]=useState(0);
 return <>{role==='SCHOOL_ADMIN'&&<Academic api={api} school={school} onSaved={()=>setRevision(v=>v+1)}/>}<InstructorWorkspace key={revision} bridge={bridge} school={school} client="electron" extensions={props=><Planning key={props.instructor.id+':'+props.month+':'+props.board.version} api={api} bridge={bridge} {...props}/>}/></>;
}
function Planning({api,bridge,board,instructor,month,tab,refresh}:InstructorExtensionProps&{api:DesktopWorkspaceApi;bridge:Bridge}){
 const[data,setData]=useState<z.infer<typeof summarySchema>>(),[conditions,setConditions]=useState<z.infer<typeof conditionsSchema>>(),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false);
 const pending=useRef(false),request=useRef<string|undefined>(undefined);
 useEffect(()=>{let live=true;const period=board.budgetPeriod;if(!period)return;void Promise.all([
  result(api.extras.summary({school:board.school,month,budgetPeriodId:period.id,instructorId:instructor.id})),
  result(api.extras.conditions({school:board.school})),
 ]).then(([s,c])=>{if(live){setData(summarySchema.parse(s));setConditions(conditionsSchema.parse(c));}}).catch(()=>{if(live)setMessage('근무계획·보험료 조건을 조회하지 못했습니다. 0원으로 표시하지 않습니다.');});return()=>{live=false;};},[api,board.school,board.budgetPeriod,instructor.id,month]);
 async function save(kind:'insurance'|'plan',form:HTMLFormElement){
  if(pending.current||blocked||!conditions)return;pending.current=true;setBusy(true);setMessage('');request.current??=crypto.randomUUID();const fields=new FormData(form);
  try{
   if(kind==='insurance')await result(api.extras.insurance({school:board.school,instructor:instructor.id,month,insurance:Number(fields.get('insurance')),version:board.version,request:request.current}));
   else{
    const response=await bridge.command('save',{school:board.school,month,budgetPeriodId:board.budgetPeriod?.id,version:board.version,request_id:request.current,payload:{id:null,instructorId:instructor.id,date:String(fields.get('date')),startTime:String(fields.get('start')),endTime:String(fields.get('end')),note:null,sharedNote:null,entryKind:'planned'}});
    if(response.phase!=='ready')throw Error(response.message??'저장 결과를 확인해 주세요.');
   }
   request.current=undefined;if(await refresh())setMessage('서버에 저장하고 최신 자료를 확인했습니다.');else{setBlocked(true);setMessage('저장은 처리됐으나 최신 자료를 확인하지 못했습니다. 다시 저장하기 전에 새로고침해 주세요.');}
  }catch(error){setBlocked(true);setMessage(error instanceof Error?error.message:'저장 결과를 확인하지 못했습니다. 새로고침해 주세요.');}
  finally{pending.current=false;setBusy(false);}
 }
 if(!['대시보드','근무기록','월별 정산'].includes(tab)||!board.budgetPeriod)return null;
 const selected=data?.summary.rows.filter(r=>r.instructorId===instructor.id)??[];
 return <section className="desk-workspace-extra school-planning" aria-label="서버 근무계획 및 예산"><h3>근무시간 기반 계획·예산</h3><p>WEB과 같은 서버 계산입니다. 확정·지급 원장과 별개이며 기존 정산 기록을 자동 변경하지 않습니다.</p>
 {data&&<><p>요약은 예산기간 전체, 아래 표는 선택 강사 기준입니다. 근무시간 기준 예상 소요이며 확정·지급 집행액이 아닙니다.</p><BentoMetrics items={[
 {label:'예산기간 배정액',value:money(data.summary.totalBudget)},
 {label:'실제 근무 기준 소요',value:money(data.summary.actualTotal),hint:'확정·지급 원장과 별도'},
 {label:'예정 근무 예상 소요',value:money(data.summary.plannedTotal)},
 {label:data.summary.expectedRemaining<0?'계획 기준 부족액':'계획 반영 잔액',value:money(Math.abs(data.summary.expectedRemaining)),warning:data.summary.expectedRemaining<0}
 ]}/><div className="desk-workspace-extra-scroll"><table><caption>{instructor.name} 월별 근무시간·소요 계획</caption><thead><tr><th>월</th><th>실제 시간</th><th>예정 시간</th><th>인건비</th><th>보험료</th><th>근무 기준 소요</th><th>누적 소요</th><th>계획 잔액</th></tr></thead><tbody>{selected.map(r=><tr key={r.month}><td>{r.month}</td><td>{r.actualHours}</td><td>{r.plannedHours}</td><td>{won(r.wages)}</td><td>{won(r.insurance)}</td><td>{won(r.total)}</td><td>{won(r.cumulative)}</td><td data-warning={r.remaining<0||undefined}>{won(r.remaining)}</td></tr>)}</tbody></table></div><p>추가 편성 상한 {data.additional.feasibleHours}시간 · {data.additional.reason}</p></>}
 {tab==='월별 정산'&&conditions&&<form aria-label="서버 월별 보험료" onSubmit={e=>{e.preventDefault();void save('insurance',e.currentTarget);}}><label>{month} 기관 부담 보험료<input required name="insurance" type="number" min="0" max="999999999" step=".01" disabled={busy||blocked} defaultValue={conditions.conditions.find(c=>c.instructorId===instructor.id&&c.month===month)?.insurance??instructor.monthlyInsurance}/></label><button disabled={busy||blocked}>월별 보험료 저장</button></form>}
 {tab==='근무기록'&&conditions&&<><h4>예정 근무 등록</h4><form aria-label="예정 근무 등록" onSubmit={e=>{e.preventDefault();void save('plan',e.currentTarget);}}><label>예정 날짜<input name="date" required type="date" defaultValue={month+'-01'} disabled={busy||blocked}/></label><label>시작<input name="start" required type="time" disabled={busy||blocked}/></label><label>종료<input name="end" required type="time" disabled={busy||blocked}/></label><button disabled={busy||blocked}>예정 근무 저장</button></form><ul>{board.plannedLogs?.filter(log=>log.instructorId===instructor.id).map(log=><li key={log.id}>{log.date} · {log.startTime}~{log.endTime} · 예정</li>)}</ul></>}
 {message&&<p role="status">{message}</p>}{blocked&&<button disabled={busy} onClick={()=>void refresh()}>최신 자료 확인</button>}
 </section>;
}
const contract=z.object({id:id,name:id,subject:id,weeklyHours:number,hourlyRate:number,monthlyInsurance:number,weeklyHourLimit:number,monthlyHourLimit:number,totalBudget:number,operationStartDate:id,operationEndDate:id,pattern:z.array(z.object({day:number,start:id,end:id}))});
const academicSchema=z.object({available:z.boolean(),version:number,fingerprint:id,periods:z.array(z.object({id,start:id,end:id})),contracts:z.array(contract)});
function Academic({api,school,onSaved}:{api:DesktopWorkspaceApi;school:string;onSaved:()=>void}){
 const[options,setOptions]=useState<z.infer<typeof academicSchema>>(),[message,setMessage]=useState(''),[source,setSource]=useState(''),[year,setYear]=useState(new Date().getFullYear()+1),[busy,setBusy]=useState(false),[blocked,setBlocked]=useState(false);
 const pending=useRef(false),request=useRef<string|undefined>(undefined),selected=options?.contracts.find(c=>c.id===source);
 useEffect(()=>{let live=true;void result(api.extras.academicStatus({school})).then(v=>{if(live)setOptions(academicSchema.parse(v));}).catch(()=>{if(live)setMessage('학년도 설정 연결을 확인하지 못했습니다. 기존 자료는 아래에서 계속 조회할 수 있습니다.');});return()=>{live=false;};},[api,school]);
 async function save(form:HTMLFormElement){
  if(pending.current||blocked||!options?.available)return;pending.current=true;setBusy(true);request.current??=crypto.randomUUID();const fields=new FormData(form),num=(k:string)=>Number(fields.get(k));
  try{
   await result(api.extras.academicSave({school,request:request.current,year,source:source||null,fingerprint:options.fingerprint,version:options.version,value:{name:String(fields.get('name')),subject:String(fields.get('subject')),weeklyHours:num('weeklyHours'),hourlyRate:num('hourlyRate'),monthlyInsurance:num('monthlyInsurance'),weeklyHourLimit:num('weeklyHourLimit'),monthlyHourLimit:num('monthlyHourLimit'),totalBudget:num('totalBudget'),operationStartDate:String(fields.get('start')),operationEndDate:String(fields.get('end'))},pattern:fields.get('copyPattern')==='on'?(selected?.pattern??[]):[],extendAccess:false,accessUntil:null,consent:true}));
   request.current=undefined;setMessage('새 학년도 설정을 저장했습니다. 과거 근무·정산·잔액은 복사하지 않았습니다.');onSaved();
   setOptions(academicSchema.parse(await result(api.extras.academicStatus({school}))));
  }catch(error){setBlocked(true);setMessage(error instanceof Error?error.message:'저장 결과를 확인하지 못했습니다. WEB 또는 최신 조회로 먼저 확인해 주세요.');}finally{pending.current=false;setBusy(false);}
 }
 const numbers=[['weeklyHours','계약 주당 시간',selected?.weeklyHours??14],['hourlyRate','시간당 단가',selected?.hourlyRate??0],['monthlyInsurance','월 보험료',selected?.monthlyInsurance??0],['weeklyHourLimit','주 한도',selected?.weeklyHourLimit??15],['monthlyHourLimit','월 한도',selected?.monthlyHourLimit??60],['totalBudget','배정 예산',selected?.totalBudget??0]] as const;
 return <details className="desk-workspace-extra"><summary>새 학년도 설정 · 학교 관리자</summary>{options&&<p>현재 예산기간 {options.periods.length}개 · 기존 자료는 자동 이전하지 않습니다.</p>}<form key={source+':'+year} aria-label="서버 새 학년도 설정" onSubmit={e=>{e.preventDefault();void save(e.currentTarget);}}>
 <label>학년도<input type="number" min="2000" max="2199" value={year} disabled={busy} onChange={e=>{setYear(Number(e.target.value));request.current=undefined;}}/></label><label>근무조건 기준<select value={source} disabled={busy} onChange={e=>{setSource(e.target.value);request.current=undefined;}}><option value="">신규 강사</option>{options?.contracts.map(c=><option key={c.id} value={c.id}>{c.name} · 기존 강사 계속 근무</option>)}</select></label>
 <label>강사 성명<input name="name" maxLength={120} required defaultValue={selected?.name??''} disabled={busy||blocked}/></label><label>담당 업무<input name="subject" required defaultValue={selected?.subject??'보건 업무 지원'} disabled={busy||blocked}/></label>
 {numbers.map(([name,label,value])=><label key={name}>{label}<input type="number" name={name} min="0" step=".01" required defaultValue={value} disabled={busy||blocked}/></label>)}
 <label>계약 시작<input name="start" type="date" required defaultValue={year+'-03-01'} disabled={busy||blocked}/></label><label>계약 종료<input name="end" type="date" required defaultValue={new Date(Date.UTC(year+1,2,0)).toISOString().slice(0,10)} disabled={busy||blocked}/></label>
 {selected&&<label><input name="copyPattern" type="checkbox" disabled={busy||blocked}/>기존 주간 근무 패턴으로 새 학년도 계획 생성</label>}
 <label><input type="checkbox" required disabled={busy||blocked}/>새 계약·예산 조건을 확인했습니다. 이전 근무·정산·잔액을 복사하지 않습니다.</label>
 <button disabled={busy||blocked||!options?.available}>새 학년도 저장</button></form>{message&&<p role="status">{message}</p>}{blocked&&<button type="button" disabled={busy} onClick={()=>void result(api.extras.academicStatus({school})).then(v=>{setOptions(academicSchema.parse(v));setBlocked(false);request.current=undefined;setMessage('최신 조건을 조회했습니다. 저장 전 기존 학년도 목록을 먼저 확인해 주세요.');}).catch(()=>setMessage('최신 상태를 확인하지 못했습니다. 다시 저장하지 않았습니다.'))}>최신 학년도 다시 조회</button>}<p>연결 계정의 이용기간 연장·초대·권한 변경은 WEB 학교·계정 관리에서 진행합니다.</p></details>;
}
