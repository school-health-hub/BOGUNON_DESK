import {extractOfficialDocumentSummary, type OfficialDocumentLocalSummary, type OfficialDocumentSummaryField} from '../../../src/official-document/summaryExtractor';
import {createOfficialDocumentQuickAddDraft,parseExplicitOfficialDocumentDate} from '../../../src/official-document/summaryToQuickAddDraft';
import {validTaskDate} from '../../local-tasks';
import type {CalendarPrefill} from '../local-calendar/calendarPrefill';

const headings=['내가 해야 할 일','대상','제출기한','제출방법','제출자료','붙임','담당자 확인사항'] as const;
const missing=(value:string):OfficialDocumentSummaryField=>({value:value.trim()&&!/^\[?확인 필요\]?$/.test(value.trim())?value.trim():null,evidence:value.trim()||null});
/** Map the existing seven-section output, not a new AI/document/date extractor. Unknown prose uses the existing extractor. */
export function reviewedOfficialSummary(text:string):OfficialDocumentLocalSummary{
 const blocks=new Map<string,string[]>();let active:string|undefined;
 for(const line of text.split(/\r?\n/)){
  const label=line.trim().replace(/^#{1,4}\s*/,'').replace(/^\d+[.)]\s*/,'').replace(/^\[|\]$/g,'').replace(/[:：]$/,'').trim();
  if((headings as readonly string[]).includes(label)){active=label;blocks.set(label,[]);}
  else if(active)blocks.get(active)!.push(line);
 }
 if(!blocks.size)return extractOfficialDocumentSummary(text);
 const block=(key:string)=>blocks.get(key)?.join('\n').trim()??'';
 const list=(key:string)=>block(key).split('\n').map(line=>missing(line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/,''))).filter(field=>field.value!==null);
 return {actions:list('내가 해야 할 일'),target:missing(block('대상')),deadline:missing(block('제출기한')),
  submissionMethod:missing(block('제출방법')),materials:list('제출자료'),attachments:list('붙임'),contact:missing(block('담당자 확인사항'))};
}
export function officialCalendarPrefill(text:string,id:string,titleHint=''):CalendarPrefill{
 const summary=reviewedOfficialSummary(text);
 const draft=createOfficialDocumentQuickAddDraft(summary);
 const raw=summary.deadline.value;
 const evidence=summary.deadline.evidence??raw??'';
 const ambiguous=/[~～]|부터|또는|추후|예정|미정|잠정|협의|확인\s*필요|\s-\s/.test(evidence)||
  (evidence.match(/\d{4}[-.년]/g)?.length??0)>1;
 const parsed=ambiguous?null:parseExplicitOfficialDocumentDate(raw);
 const date=parsed&&validTaskDate(parsed)?parsed:null;
 const title=(summary.actions[0]?.value?draft.title:titleHint.trim()).slice(0,120);
 const items=(rows:readonly OfficialDocumentSummaryField[])=>rows.flatMap(row=>row.value?[row.value]:[]).join('\n- ');
 const description=[
  '공문 분석 결과 · 원문 대조 및 개인정보 검토 후 저장',
  '분석된 제출기한: '+(raw??'확인 필요'),
  '제출방법: '+(summary.submissionMethod.value??'확인 필요'),
  '대상: '+(summary.target.value??'확인 필요'),
  '세부 업무:\n- '+(items(summary.actions)||'확인 필요'),
  '관련 자료:\n- '+(items(summary.materials)||'확인 필요'),
  '붙임:\n- '+(items(summary.attachments)||'확인 필요'),
 ].join('\n\n');
 return {id,title,date,description:description.slice(0,4000),
  review:(date?'분석된 기한을 채웠습니다. 원문과 날짜·시각을 확인하세요.':'기한이 없거나 불확실합니다. 시작·종료 날짜를 직접 확인해 입력하세요.')+
   ' BOGUNON 온라인 또는 Google 선택 시 제목·설명이 해당 온라인 서비스에 저장됩니다. 개인정보를 제거하고 저장 대상을 확인하세요.'+
   (description.length>4000?' 설명이 4,000자로 제한됐습니다. 원문에서 누락 부분을 확인하세요.':'')};
}
