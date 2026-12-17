import {describe,expect,it,vi} from 'vitest';
import type {DocumentJobResponse} from '../document-engine-protocol';
import type {ProductDocumentBridge} from '../product-document-protocol';
import {cancelOfficialDocumentEngineJob,importOfficialHwp,officialDraftToHwpxMarkdown,probeOfficialDocumentEngine,saveOfficialHwpx} from '../../src/official-document/officialDocumentHwpx';

const ok=<T>(data:T)=>({ok:true as const,data});
const job=<T>(status:DocumentJobResponse<T>['status'],output?:T):DocumentJobResponse<T>=>({jobId:'job-1',operation:'read-document',success:status==='succeeded',status,output,warnings:[],limitations:[]});
const bridge=(overrides:Record<string,unknown>={}):ProductDocumentBridge=>({
 getCapabilities:vi.fn(async()=>ok(job('succeeded',{available:true,engineVersion:'0.14.2',sourceSha:'fixed',operations:{readHwp:true,readHwpx:true,createHwpx:true,editHwpxCopy:true},limits:{concurrency:1,timeoutMs:30000,maxInputBytes:1,maxTextBytes:1,maxOutputBytes:1},limitations:[]}))),
 selectInput:vi.fn(async()=>ok({grantId:'11111111-1111-4111-8111-111111111111',name:'합성 원본.hwpx',format:'hwpx' as const,operation:'read-document' as const,expiresAt:1})),
 selectOutput:vi.fn(async()=>ok({grantId:'22222222-2222-4222-8222-222222222222',name:'합성 사본.hwpx',format:'hwpx' as const,operation:'create-hwpx' as const,expiresAt:1})),
 readDocument:vi.fn(async()=>ok(job('running'))),
 createHwpx:vi.fn(async()=>ok({...job('running'),operation:'create-hwpx'})),
 editHwpxCopy:vi.fn(),cancelJob:vi.fn(async()=>ok(job('cancelled'))),
 getJobStatus:vi.fn(async()=>ok(job('succeeded',{text:'한글 본문\n| 항목 | 값 |',file:{name:'합성 원본.hwpx',bytes:10,sha256:'a'.repeat(64),format:'hwpx' as const}}))),
 ...overrides,
} as unknown as ProductDocumentBridge);

describe('official document C2 HWP/HWPX adapter',()=>{
 it('keeps unavailable capability isolated without selecting a file',async()=>{const api=bridge({getCapabilities:vi.fn(async()=>ok(job('unavailable')))});expect(await probeOfficialDocumentEngine(api)).toBe('unavailable');expect(api.selectInput).not.toHaveBeenCalled();});
 it('imports through one-shot grant and waits for the owned job',async()=>{const api=bridge(),events:unknown[]=[];const result=await importOfficialHwp(api,{wait:async()=>{},onJob:value=>events.push(value)});expect(result).toMatchObject({text:expect.stringContaining('한글 본문'),file:{name:'합성 원본.hwpx'}});expect(api.selectInput).toHaveBeenCalledWith({consumer:'official-document',operation:'read-document'});expect(api.readDocument).toHaveBeenCalledWith({consumer:'official-document',grantId:expect.any(String)});expect(events).toEqual([{jobId:'job-1',operation:'import'},null]);});
 it('preserves structured draft sections in HWPX markdown and returns only safe file info',async()=>{const saved={name:'합성 사본.hwpx',bytes:20,sha256:'b'.repeat(64),format:'hwpx' as const},api=bridge({getJobStatus:vi.fn(async()=>ok({...job('succeeded',saved),operation:'create-hwpx'}))});const draft={title:'합성 공문',body:'본문\n끝.',attachments:'붙임\n1. 표 1부.\n끝.',messenger:'메신저',checklist:'□ 확인',tableText:'| 항목 | 값 |\n|---|---|\n| 합성 | 1 |'};expect(officialDraftToHwpxMarkdown(draft)).toContain('## 표\n| 항목 | 값 |');expect(await saveOfficialHwpx(api,draft,{wait:async()=>{}})).toEqual(saved);expect(api.selectOutput).toHaveBeenCalledWith({consumer:'official-document',operation:'create-hwpx'});expect(api.createHwpx).toHaveBeenCalledWith({consumer:'official-document',markdown:expect.stringContaining('# 합성 공문'),outputGrantId:expect.any(String)});});
 it('does not start a job after either dialog is cancelled and cancels only an active job',async()=>{const api=bridge({selectInput:vi.fn(async()=>ok(null)),selectOutput:vi.fn(async()=>ok(null))});expect(await importOfficialHwp(api)).toBeNull();expect(await saveOfficialHwpx(api,{title:'t',body:'b',attachments:'a',messenger:'m',checklist:'c'})).toBeNull();expect(api.readDocument).not.toHaveBeenCalled();expect(api.createHwpx).not.toHaveBeenCalled();await cancelOfficialDocumentEngineJob(api,null);await cancelOfficialDocumentEngineJob(api,{jobId:'owned',operation:'save'});expect(api.cancelJob).toHaveBeenCalledTimes(1);expect(api.cancelJob).toHaveBeenCalledWith({consumer:'official-document',jobId:'owned'});});
});
