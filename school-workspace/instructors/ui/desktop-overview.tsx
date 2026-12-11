import type {ReactNode} from 'react';
import type {calculateHealthSupportInstructorManager} from '../core/domain.js';
import type {HealthSupportSettlementDocuments} from '../core/settlement/documents.js';
import type {HealthSupportInstructor} from '../core/validation.js';
export const money=(v:number)=>new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2}).format(v)+'원';
export function BentoMetrics({items}:{items:readonly {label:string;value:ReactNode;hint?:string;warning?:boolean}[]}){
 return <dl className="school-bento-metrics">{items.map(i=><div key={i.label} data-warning={i.warning||undefined}><dt>{i.label}</dt><dd>{i.value}</dd>{i.hint&&<small>{i.hint}</small>}</div>)}</dl>;
}
export function HoursProgress({label,hours,limit}:{label:string;hours:number;limit:number|null}){
 const bounded=limit!==null&&Number.isFinite(limit)&&limit>0;
 return <article className="school-hours-card" data-warning={bounded&&hours>limit!||undefined}><header><h4>{label}</h4>{bounded&&hours>limit!&&<span>한도 초과</span>}</header><strong>{hours.toFixed(1)}<small> 시간{bounded?' / '+limit+'시간':''}</small></strong>{bounded?<progress aria-label={label} max={limit!} value={Math.min(limit!,Math.max(0,hours))}/>:<p>근무 한도가 설정되지 않았습니다.</p>}</article>;
}
export function DesktopOperatingOverview({calculation,documents,instructor,onOpenWorkLogs,confirmed=false}:{confirmed?:boolean;calculation:ReturnType<typeof calculateHealthSupportInstructorManager>;documents:HealthSupportSettlementDocuments;instructor:HealthSupportInstructor;onOpenWorkLogs:()=>void}){
 const month=documents.settlement.month,keys=new Set(calculation.workLogs.filter(l=>l.date.slice(0,7)===month).map(l=>l.isoWeek.key));
 const weeks=calculation.weeklyTotals.filter(w=>keys.has(w.isoWeekKey));
 const recent=[...calculation.workLogs].sort((a,b)=>b.date.localeCompare(a.date)||b.startTime.localeCompare(a.startTime)).slice(0,4);
 return <section className="school-instructor-overview" aria-label="근무시간 및 최근 기록"><div className="school-section-heading"><div><h3>근무 현황</h3><p>{month} · {instructor.name}</p></div><button type="button" onClick={onOpenWorkLogs}>근무기록 열기</button></div>
 <div className="school-hours-grid"><HoursProgress label="월별 근무시간" hours={documents.settlement.hours} limit={instructor.monthlyHourLimit}/>{weeks.map(w=><HoursProgress key={w.isoWeekKey} label={w.isoWeekKey+' 주별 근무시간'} hours={w.hours} limit={instructor.weeklyHourLimit}/>)}</div>
 <BentoMetrics items={[{label:'선택 월 인건비',value:money(documents.settlement.wages),hint:confirmed?'확정 정산값':'정산 전 산출값'},{label:'선택 월 기관 부담 보험료',value:money(documents.settlement.insurance),hint:confirmed?'확정 정산값':'정산 전 산출값'}]}/>
 <section className="school-recent-records"><h3>최근 근무기록</h3>{recent.length?<div className="school-table-wrap"><table><caption>선택 강사의 최근 근무기록</caption><thead><tr><th>근무일</th><th>시작</th><th>종료</th><th>근무시간</th></tr></thead><tbody>{recent.map(l=><tr key={l.date+'-'+l.startTime}><td>{l.date}</td><td>{l.startTime.slice(0,5)}</td><td>{l.endTime.slice(0,5)}</td><td>{l.hours.toFixed(1)}시간</td></tr>)}</tbody></table></div>:<p>등록된 근무기록이 없습니다.</p>}</section>
 </section>;
}
