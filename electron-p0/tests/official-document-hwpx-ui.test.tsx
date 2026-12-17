// @vitest-environment jsdom
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {OfficialDocumentWorkspace} from '../../src/official-document/OfficialDocumentWorkspace';

const response=(data:unknown)=>Promise.resolve({ok:true as const,data});
const terminal=(output:unknown,operation='read-document')=>({jobId:'job-c2',operation,success:true,status:'succeeded' as const,output,warnings:[],limitations:[]});
const setup=(available=true)=>{
 const api={
  getCapabilities:vi.fn(()=>response(terminal(available?{available:true}:undefined,'capabilities'))),
  selectInput:vi.fn(()=>response({grantId:'input-grant',name:'한글 원본.hwpx',format:'hwpx',operation:'read-document',expiresAt:1})),
  readDocument:vi.fn(()=>response(terminal({text:'합성 한글 본문\n| 항목 | 값 |\n|---|---|\n| 학교 | 가상초 |',file:{name:'한글 원본.hwpx',bytes:10,sha256:'a'.repeat(64),format:'hwpx'}}))),
  selectOutput:vi.fn(()=>response({grantId:'output-grant',name:'한글 사본.hwpx',format:'hwpx',operation:'create-hwpx',expiresAt:1})),
  createHwpx:vi.fn(()=>response(terminal({name:'한글 사본.hwpx',bytes:20,sha256:'b'.repeat(64),format:'hwpx'},'create-hwpx'))),
  editHwpxCopy:vi.fn(),cancelJob:vi.fn(()=>response(terminal(undefined))),getJobStatus:vi.fn(),
 };
 vi.stubGlobal('electronDocuments',api);vi.stubGlobal('electronWork',{officialDocument:{pick:vi.fn(),save:vi.fn(),cancel:vi.fn(()=>response(null))}});return api;
};
beforeEach(()=>{vi.restoreAllMocks();vi.stubGlobal('confirm',vi.fn(()=>true));});
afterEach(()=>cleanup());

it('reviews HWPX before confirmed application and saves a new HWPX copy without changing ODT',async()=>{
 const api=setup();render(<OfficialDocumentWorkspace onClose={()=>{}}/>);const importButton=await screen.findByRole('button',{name:'HWP/HWPX 안전하게 가져오기'});await act(async()=>{fireEvent.click(importButton);});expect(await screen.findByDisplayValue(/합성 한글 본문/)).toBeTruthy();await waitFor(()=>expect(document.activeElement).toBe(importButton));expect(screen.queryByLabelText('본문')).toBeNull();expect(screen.getByText(/기존 편집 원고는 변경하지 않았습니다/)).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'가져온 원문으로 편집'}));expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('검토한 HWP/HWPX 원문'));expect((await screen.findByLabelText('본문') as HTMLTextAreaElement).value).toContain('합성 한글 본문');
 const saveButton=screen.getByRole('button',{name:'HWPX 새 사본 저장'});await act(async()=>{fireEvent.click(saveButton);});expect(await screen.findByText('HWPX 사본 저장 완료 · 한글 사본.hwpx')).toBeTruthy();await waitFor(()=>expect(document.activeElement).toBe(saveButton));expect(api.createHwpx).toHaveBeenCalledWith({consumer:'official-document',markdown:expect.stringContaining('합성 한글 본문'),outputGrantId:'output-grant'});expect(window.electronWork.officialDocument.save).not.toHaveBeenCalled();
});

it('keeps existing ODT actions usable when the engine is unavailable',async()=>{setup(false);render(<OfficialDocumentWorkspace onClose={()=>{}}/>);expect(await screen.findByText(/한글 문서 기능은 현재 비활성/)).toBeTruthy();expect((screen.getByRole('button',{name:'HWP/HWPX 안전하게 가져오기'}) as HTMLButtonElement).disabled).toBe(true);fireEvent.click(screen.getByRole('button',{name:'기본 초안 만들기'}));expect((screen.getByRole('button',{name:'ODT 새 파일 저장'}) as HTMLButtonElement).disabled).toBe(false);expect((screen.getByRole('button',{name:'HWPX 새 사본 저장'}) as HTMLButtonElement).disabled).toBe(true);});

vi.mock('../renderer/WorkConfirmation',async importOriginal=>({...await importOriginal<typeof import('../renderer/WorkConfirmation')>(),useWorkConfirmation:()=>({message}:{message:string})=>Promise.resolve(window.confirm(message))}));

it('keeps the current review text when a subsequent import contains a protected identifier',async()=>{
 const api=setup();
 render(<OfficialDocumentWorkspace onClose={()=>{}}/>);
 const pick=await screen.findByRole('button',{name:'HWP/HWPX 안전하게 가져오기'});
 await act(async()=>{fireEvent.click(pick);});
 expect(await screen.findByDisplayValue(/합성 한글 본문/)).toBeTruthy();
 api.readDocument.mockImplementationOnce(()=>response(terminal({text:'학생명: 가상인',file:{name:'보호.hwpx'}})));
 await act(async()=>{fireEvent.click(pick);});
 expect(await screen.findByText(/개인정보 가능 항목이 있어 가져오기를 중단/)).toBeTruthy();
 expect(screen.getByDisplayValue(/합성 한글 본문/)).toBeTruthy();
 expect(screen.queryByDisplayValue(/가상인/)).toBeNull();
});
