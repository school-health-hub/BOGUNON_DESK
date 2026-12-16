import {parseExplicitOfficialDocumentDate} from '../../../src/official-document/summaryToQuickAddDraft';
import type {SummaryTaskCandidate} from './summaryTasks';
export {officialImagePrompt,parseOfficialImageAnalysis} from '../../main/ai-safety/official-analysis';
export type {ImageTask,OfficialImageAnalysis} from '../../main/ai-safety/official-analysis';
import type {OfficialImageAnalysis} from '../../main/ai-safety/official-analysis';
export function imageTaskCandidates(analysis:OfficialImageAnalysis,date:string,ids:readonly string[]):SummaryTaskCandidate[]{
 return analysis.tasks.map((task,index)=>({id:ids[index]!,selected:false,title:task.title,date:task.scheduled&&task.evidence.includes(task.scheduled)?parseExplicitOfficialDocumentDate(task.scheduled)??date:date,
  due:task.deadline&&task.evidence.includes(task.deadline)?parseExplicitOfficialDocumentDate(task.deadline)??'':'',
  category:'보고',priority:task.urgent&&/긴급|즉시|지체\s*없이|조속/.test(task.urgent)&&task.evidence.includes(task.urgent)?'high':'normal',destination:task.destination,method:task.method,materials:task.materials??'',content:task.content??'',urgent:!!task.urgent&&task.evidence.includes(task.urgent),evidence:task.evidence,scheduledText:task.scheduled,deadlineText:task.deadline,
  details:[task.destination&&'제출처: '+task.destination,task.method&&'제출방법: '+task.method].filter(Boolean).join(' · '),
  uncertain:[task.uncertain,task.scheduled&&(!task.evidence.includes(task.scheduled)||!parseExplicitOfficialDocumentDate(task.scheduled))?'수행일 확인 필요':''].filter(Boolean).join(' · ')||(!task.deadline||!parseExplicitOfficialDocumentDate(task.deadline)?'마감일을 원문에서 확인해 주세요.':'')}));
}
export function formatImageAnalysis(a:OfficialImageAnalysis){return ['공문 제목: '+a.title,'시행 기관: '+a.issuer,'대상: '+a.target,'주요 내용: '+a.summary,'확인 필요: '+a.checks,...a.tasks.map((t,i)=>'업무 '+(i+1)+': '+t.title+'\n제출기한: '+t.deadline+'\n제출처: '+t.destination+'\n제출방법: '+t.method+'\n근거: '+t.evidence+'\n확인: '+t.uncertain)].join('\n\n');}
