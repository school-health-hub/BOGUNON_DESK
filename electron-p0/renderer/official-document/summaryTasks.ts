import {reviewedOfficialSummary} from './calendarDraft';
import {reviewDate,suggest} from '../../../src/official-document/dateReview';
import {validateEventDraft} from '../../local-events';
import {validTaskDate} from '../../local-tasks';
import {createOfficialDocumentQuickAddDraft} from '../../../src/official-document/summaryToQuickAddDraft';
import {localQuickTask} from '../desktop-utilities/localQuickTask';
import type {LocalTask} from '../../local-tasks';
export type SummaryTaskCandidate={target?:"task"|"event"|"";confirmed?:boolean;scheduledText?:string;eventDate?:string;id:string;selected:boolean;title:string;date:string;due:string;category:LocalTask['category'];priority:LocalTask['priority'];evidence?:string;deadlineText?:string;details?:string;destination?:string;method?:string;materials?:string;content?:string;urgent?:boolean;uncertain?:string};
export function summaryTaskCandidates(text:string,date:string,ids:readonly string[]):SummaryTaskCandidate[]{
 const summary=reviewedOfficialSummary(text),actions=summary.actions.length?summary.actions:[{value:null,evidence:null}];
 return actions.slice(0,10).map((action,index)=>{
  const draft=createOfficialDocumentQuickAddDraft({...summary,actions:[action]});
  return {id:ids[index]!,selected:false,title:action.value===null?'':draft.title,date,deadlineText:summary.deadline.evidence??summary.deadline.value??'',due:draft.dueDate??'',method:summary.submissionMethod.value??'',materials:summary.materials.map(m=>m.value).join(', '),category:'보고',priority:'normal'};
 });
}
export function reviewedSummaryTask(row:SummaryTaskCandidate):LocalTask{
 const categories={교육:'training',검진:'studentHealthScreening',행사:'event',보고:'officialDocument'} as const;
 const task=localQuickTask({kind:'task',title:row.title,date:row.date,dueDate:row.due,area:'healthWork',category:categories[row.category],priority:row.priority},row.id);
 return row.evidence||row.destination||row.method||row.materials||row.content||row.urgent?{...task,details:{destination:row.destination??'',method:row.method??'',materials:row.materials??'',content:row.content??'',evidence:row.evidence??'',urgent:row.urgent===true}}:task;
}
export function sameSummaryTask(a:LocalTask,b:LocalTask){return (Object.keys(b) as (keyof LocalTask)[]).every(key=>JSON.stringify(a[key])===JSON.stringify(b[key]));}

export function duplicateSummaryTask(tasks:readonly LocalTask[],row:SummaryTaskCandidate){
 const normal=(s:string)=>s.normalize('NFKC').replace(/\s+/g,'').toLocaleLowerCase();
 const sameTitle=tasks.filter(t=>normal(t.title)===normal(row.title)&&t.id!==row.id);
 return {exact:sameTitle.some(t=>t.scheduledDate===row.date&&(t.dueDate??'')===row.due),similar:sameTitle.length>0};
}

export function prepare(row:SummaryTaskCandidate):SummaryTaskCandidate {
 const target=suggest(row.title)
 return {...row,target,eventDate:row.due||(row.scheduledText?row.date:''),confirmed:false}
}
export function inspect(row:SummaryTaskCandidate,today:string){
 const event=row.target==='event'
 const confirmedDate=(event?row.eventDate:row.due)??''
 const source=reviewDate(row.deadlineText||row.scheduledText||'',today)
 const warnings=new Set(source.warnings)
 const check=(date:string)=>reviewDate(date,today).warnings.forEach(w=>warnings.add(w))
 check(confirmedDate)
 if(!event)check(row.date)
 if(row.scheduledText)check(row.scheduledText)
 if(row.uncertain)warnings.add(row.uncertain)
 const valid=!!row.target&&validTaskDate(confirmedDate)&&(event||validTaskDate(row.date))
 const label=(event?'일정일 ':'마감일 ')+confirmedDate
 return {confirmedDate,label,source,warnings:[...warnings],ready:valid&&row.confirmed}
}
export function snapshot(row:SummaryTaskCandidate,today:string){
 const {ready,label,confirmedDate}=inspect(row,today)
 if(!ready||!row.title.trim())throw Error('후보 확인 필요')
 const evidence=row.evidence?'원문 발췌·오인식 가능: '+row.evidence:''
 const content=[label,row.content].filter(Boolean).join('\n')
 if(row.target==='event')return {kind:'event' as const,value:validateEventDraft({
  id:row.id,title:row.title.trim(),startDate:confirmedDate,endDate:confirmedDate,allDay:true,
  startTime:null,endTime:null,location:'',category:row.category,
  description:[content,row.destination,row.method,row.materials,evidence].filter(Boolean).join('\n')
 })}
 return {kind:'task' as const,value:reviewedSummaryTask({...row,due:confirmedDate,content,evidence})}
}
