// @vitest-environment jsdom
import axe from 'axe-core';
import {act,cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {WorkConfirmationProvider} from '../renderer/WorkConfirmation';
import {OfficialDocumentWorkspace} from '../../src/official-document/OfficialDocumentWorkspace';
import {reviewOfficialDocumentText,splitMarkdownTableRow} from '../../src/official-document/documentReview';

const response=(data:unknown)=>Promise.resolve({ok:true as const,data});
const terminal=(output:unknown,status='succeeded')=>({jobId:'job-c3',operation:'read-document',success:status==='succeeded',status,output,warnings:[],limitations:[]});
const extracted='합성 본문\n\n| 항목 | 값 | 비고 |\n|---|---|---|\n| 학교 | 가상초 | |\n| 인원 | 12 | 첫째 줄<br>둘째 줄 |\n\n끝.';
const setup=(running=false)=>{
 let cancelled=false;
 const api={
  getCapabilities:vi.fn(()=>response(terminal({available:true}))),
  selectInput:vi.fn(()=>response({grantId:'input-grant',name:'표 검토.hwpx',format:'hwpx',operation:'read-document',expiresAt:1})),
  readDocument:vi.fn(()=>response(running?terminal(undefined,'running'):terminal({text:extracted,file:{name:'표 검토.hwpx',bytes:10,sha256:'a'.repeat(64),format:'hwpx'}}))),
  getJobStatus:vi.fn(()=>response(cancelled?terminal(undefined,'cancelled'):terminal({text:extracted,file:{name:'표 검토.hwpx',bytes:10,sha256:'a'.repeat(64),format:'hwpx'}}))),
  cancelJob:vi.fn(()=>{cancelled=true;return response(terminal(undefined,'cancelled'));}),selectOutput:vi.fn(),createHwpx:vi.fn(),editHwpxCopy:vi.fn(),
 };
 vi.stubGlobal('electronDocuments',api);vi.stubGlobal('electronWork',{officialDocument:{pick:vi.fn(),save:vi.fn(),cancel:vi.fn(()=>response(null))}});return api;
};
const view=()=>render(<WorkConfirmationProvider><OfficialDocumentWorkspace onClose={()=>{}}/></WorkConfirmationProvider>);
beforeEach(()=>{vi.restoreAllMocks();});afterEach(()=>cleanup());

describe('C3 extracted table review contract',()=>{
 it('parses only explicit Markdown rows while preserving empty cells, line breaks and escaped pipes',()=>{expect(splitMarkdownTableRow('| 한글 | 12 | A\\|B | 빈칸 |')).toEqual(['한글','12','A|B','빈칸']);const result=reviewOfficialDocumentText(extracted);expect(result.body).toContain('[표 1: 2행 × 3열');expect(result.tables[0]).toMatchObject({totalRows:2,totalColumns:3,rows:[['학교','가상초',''],['인원','12','첫째 줄\n둘째 줄']]});expect(result.limitations.join(' ')).toContain('병합 셀');});
 it('does not claim that a missing Markdown table proves the source had no table',()=>{const result=reviewOfficialDocumentText('합성 본문만 반환됨');expect(result.tables).toHaveLength(0);expect(result.limitations[0]).toContain('표가 없었다는 의미는 아닙니다');});
 it('reviews the pinned engine plain pipe format without inventing cells that the engine omitted',()=>{const result=reviewOfficialDocumentText('합성 본문\n항목 | 값 | 비고\n학교 | 가상초\n인원 | 12 | 첫째 줄 둘째 줄');expect(result.tables[0]).toMatchObject({headers:['항목','값','비고'],rows:[['학교','가상초',null],['인원','12','첫째 줄 둘째 줄']]});expect(result.limitations.join(' ')).toContain('엔진 미제공');});
 it('bounds a large visual review without dropping text from the original input',()=>{const source=['| 열 | 값 |','|---|---|',...Array.from({length:205},(_,i)=>`| ${i} | 값 |`)].join('\n'),result=reviewOfficialDocumentText(source);expect(result.tables[0]).toMatchObject({totalRows:205,truncated:true});expect(result.tables[0]!.rows).toHaveLength(200);expect(source).toContain('| 204 | 값 |');});
});

describe('C3 accessible official-document review',()=>{
 it('separates body and semantic table review, exposes limitations and has no automatic axe violations',async()=>{setup();const rendered=view(),button=await screen.findByRole('button',{name:'HWP/HWPX 안전하게 가져오기'});await act(async()=>{fireEvent.click(button);});expect(await screen.findByRole('heading',{name:'본문 영역'})).toBeTruthy();const region=screen.getByRole('region',{name:'추출 표 1 · 2행 3열'}),table=within(region).getByRole('table');expect(within(table).getByRole('columnheader',{name:'항목'})).toBeTruthy();expect(within(table).getByRole('cell',{name:'빈 셀'})).toBeTruthy();expect(within(table).getByRole('cell',{name:/첫째 줄/}).textContent).toContain('둘째 줄');expect(screen.getByLabelText('표 구조 보존 한계').textContent).toContain('복원하거나 추정하지 않습니다');const result=await axe.run(rendered.container,{rules:{'color-contrast':{enabled:false}}});expect(result.violations).toEqual([]);});
 it('requires an explicit dialog decision and moves focus to the applied draft body',async()=>{setup();view();const importButton=await screen.findByRole('button',{name:'HWP/HWPX 안전하게 가져오기'});importButton.focus();await act(async()=>{fireEvent.click(importButton);});await waitFor(()=>expect(document.activeElement).toBe(importButton));const apply=screen.getByRole('button',{name:'가져온 원문으로 편집'});apply.focus();fireEvent.click(apply);const dialog=await screen.findByRole('dialog',{name:'가져온 공문 적용'});expect(within(dialog).getByRole('button',{name:'취소'})).toBe(document.activeElement);fireEvent.click(within(dialog).getByRole('button',{name:'원고에 적용'}));const body=await screen.findByLabelText('본문');await waitFor(()=>expect(document.activeElement).toBe(body));expect((body as HTMLTextAreaElement).value).toContain('| 항목 | 값 | 비고 |');});
 it('cancels a running import without replacing the current draft',async()=>{const api=setup(true);view();fireEvent.click(await screen.findByRole('button',{name:'기본 초안 만들기'}));const before=(screen.getByLabelText('본문') as HTMLTextAreaElement).value;fireEvent.click(screen.getByRole('button',{name:'HWP/HWPX 안전하게 가져오기'}));const cancel=await screen.findByRole('button',{name:'한글 문서 처리 취소'});fireEvent.click(cancel);await waitFor(()=>expect(api.cancelJob).toHaveBeenCalledWith({consumer:'official-document',jobId:'job-c3'}));expect((screen.getByLabelText('본문') as HTMLTextAreaElement).value).toBe(before);});
});
