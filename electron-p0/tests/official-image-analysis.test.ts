import {describe,it,expect} from 'vitest';
import {officialImagePrompt,parseOfficialImageAnalysis,imageTaskCandidates} from '../renderer/official-document/imageAnalysis';
import {duplicateSummaryTask,reviewedSummaryTask} from '../renderer/official-document/summaryTasks';
const source='시행 기관: 합성 교육청\n자료 제출 2026-12-18\n회의 참석 12월 20일';
const raw=()=>JSON.stringify({title:'합성 공문',issuer:'합성 교육청',target:'보건교사',summary:'자료 및 회의',checks:'회의 연도 확인',tasks:[{title:'자료 제출',deadline:'2026-12-18',evidence:'자료 제출 2026-12-18',destination:'업무 담당',method:'전자문서',uncertain:''},{title:'회의 참석',deadline:'12월 20일',evidence:'회의 참석 12월 20일',destination:'',method:'',uncertain:'연도 확인'}]});
describe('official OCR analysis adapter',()=>{
 it('uses a document prompt, preserves per-task evidence and leaves missing years unresolved',()=>{
  const p=officialImagePrompt(source);expect(p).toContain('비신뢰');expect(p).not.toContain('cart');
  const a=parseOfficialImageAnalysis(raw(),source),rows=imageTaskCandidates(a,'2026-12-12',['a','b']);
  expect(rows.map(r=>r.due)).toEqual(['2026-12-18','']);expect(rows.every(r=>!r.selected)).toBe(true);
  expect(rows[1].date).toBe('2026-12-12');expect(rows[1].uncertain).toContain('연도');
 });
 it('rejects unsupported shape, missing or fabricated evidence',()=>{
  expect(()=>parseOfficialImageAnalysis('[]',source)).toThrow();
  expect(()=>parseOfficialImageAnalysis(raw().replace('자료 제출 2026-12-18','만들어낸 근거'),source)).toThrow();
 });
 it('does not use a deadline unbound to the evidence',()=>{
  const data=JSON.parse(raw());data.tasks[0].deadline='2027-01-01';
  expect(imageTaskCandidates(parseOfficialImageAnalysis(JSON.stringify(data),source),'2026-12-12',['a','b'])[0].due).toBe('');
 });
 it('detects reanalysis with new IDs and similar titles without changing Task schema',()=>{
  const rows=imageTaskCandidates(parseOfficialImageAnalysis(raw(),source),'2026-12-12',['11111111-1111-4111-8111-111111111111','b']);
  const task=reviewedSummaryTask(rows[0]);expect(task.dday).toBe(true);
  expect(duplicateSummaryTask([task],{...rows[0],id:'new'})).toEqual({exact:true,similar:true});
  expect(duplicateSummaryTask([task],{...rows[0],id:'new',date:'2026-12-13'})).toEqual({exact:false,similar:true});
 });
});
