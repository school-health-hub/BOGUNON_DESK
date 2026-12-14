import {parseOfficialImageAnalysis} from './official-analysis.js';
import type {SafetyDate,SafetyResult} from './protocol.js';
import {PUBLIC_ACTIONS} from './protocol.js';
import {localAiFailure} from '../../ai-failure.js';
import {absoluteDate} from './privacy.js';
export function validateSafeResponse(raw:string,source:string,requestId:string):SafetyResult{
 if(Buffer.byteLength(raw,'utf8')>65536)throw localAiFailure('RESPONSE_FORMAT');
 const analysis=parseOfficialImageAnalysis(raw,source),dates:SafetyDate[]=[];
 for(const value of [...Object.values(analysis).filter(v=>typeof v==='string'),...analysis.tasks.flatMap(t=>Object.values(t))])if(typeof value==='string'&&/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/.test(value))throw localAiFailure('RESPONSE_FORMAT');
 // This projection has no document title, issuer or target fields to substantiate.
 analysis.title='';analysis.issuer='';analysis.target='';
 for(const task of analysis.tasks){
  if(!(PUBLIC_ACTIONS as readonly string[]).includes(task.title)||!source.includes('업무: '+task.title)||!task.evidence.includes(task.title))throw localAiFailure('EVIDENCE_MISMATCH');
  const rawDate=task.deadline;const explicit=!!rawDate&&absoluteDate(rawDate)&&source.split('\n').includes('제출기한: '+rawDate)&&task.evidence.includes(rawDate);
  dates.push({value:rawDate,state:!rawDate?'unknown':explicit?'source-explicit':'needs-confirmation',evidence:explicit?task.evidence:''});
  if(!explicit){task.deadline='';if(rawDate)task.uncertain=[task.uncertain,'AI 날짜 제안 · 사용자 확인 필요 (자동 전달 안 함)'].filter(Boolean).join(' · ');}
  // No task execution date/urgency can be inferred from the bounded source policy.
  task.scheduled='';task.urgent='';task.content='';
  for(const [field,label]of [['destination','제출처'],['method','제출방법'],['materials','준비자료']] as const){const v=task[field];if(v&&!source.split('\n').includes(label+': '+v)){task[field]='';task.uncertain=[task.uncertain,label+' AI 제안·원문 미확인'].filter(Boolean).join(' · ');}}
 }
 return {requestId,analysis,dates,summaryClassification:'ai-summary-unverified',suggestionClassification:'ai-suggestion-unverified',evidenceScope:'reviewed-minimal-text'};
}
