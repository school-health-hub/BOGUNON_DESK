// @vitest-environment jsdom
import {afterEach,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {OfficialImageInput} from '../renderer/official-document/OfficialImageInput';
import {updateWorkRegistry} from '../../src/components/workspace/UpdateWorkGuard';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
const ok=<T,>(data:T)=>({ok:true as const,data});
it('accepts synthetic paste, previews reviewed masks, gates OCR and retains input on failure',async()=>{
 const selection={token:'t',sources:[{id:'p',order:1,name:'synthetic.png',width:256,height:128,thumbnail:'data:image/png;base64,AA',sha256:'x',warning:null}]};
 const api={pick:vi.fn(async()=>ok(selection)),paste:vi.fn(async()=>ok(selection)),prepare:vi.fn(async()=>ok({revision:'r',pages:[{id:'p',dataUrl:'data:image/png;base64,BB',sha256:'masked'}]})),analyze:vi.fn(async()=>({ok:false,error:{message:'합성 실패'}})),clear:vi.fn(async()=>ok(null)),cancel:vi.fn(async()=>ok(null))};
 vi.stubGlobal('electronWork',{officialImages:api});const onText=vi.fn();
 render(<OfficialImageInput onText={onText} onInvalidate={vi.fn()} onPending={vi.fn()}/>);
 fireEvent.paste(screen.getByRole('region',{name:'공문 캡처 이미지'}),{clipboardData:{items:[{kind:'file',type:'image/png'}]}});
 await screen.findByText(/이미지 1 · 256/);expect(api.paste).toHaveBeenCalledOnce();expect(updateWorkRegistry.pending()).toContain('공문 이미지 검토');
 fireEvent.click(screen.getByRole('button',{name:'가림 적용본 확인'}));await screen.findByAltText('가림 적용본 1');
 expect((screen.getByRole('button',{name:'확인한 이미지 로컬 OCR'}) as HTMLButtonElement).disabled).toBe(true);
 fireEvent.click(screen.getByRole('checkbox'));fireEvent.click(screen.getByRole('button',{name:'확인한 이미지 로컬 OCR'}));
 await screen.findByText('합성 실패');expect(onText).not.toHaveBeenCalled();expect(screen.getByText(/이미지 1 · 256/)).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'이미지 1 제거'}));await waitFor(()=>expect(updateWorkRegistry.pending()).not.toContain('공문 이미지 검토'));
});

it('preserves selected page ordering and rejects late OCR after cancellation',async()=>{
 const sources=['first','second'].map((id,i)=>({id,order:i+1,name:id+'.png',width:256,height:128,thumbnail:'data:image/png;base64,AA',sha256:id,warning:null}));
 let finish!:(r:unknown)=>void;
 const api={pick:vi.fn(async()=>ok({token:'t',sources})),paste:vi.fn(),prepare:vi.fn(async(request:{pages:{id:string}[]})=>ok({revision:'r',pages:request.pages.map(p=>({id:p.id,dataUrl:'data:image/png;base64,BB',sha256:'derived'}))})),analyze:vi.fn(()=>new Promise(resolve=>{finish=resolve;})),clear:vi.fn(async()=>ok(null)),cancel:vi.fn(async()=>ok(null))};
 vi.stubGlobal('electronWork',{officialImages:api});const onText=vi.fn();render(<OfficialImageInput onText={onText} onInvalidate={vi.fn()} onPending={vi.fn()}/>);
 fireEvent.click(screen.getByRole('button',{name:'공문 이미지 선택'}));await screen.findByText(/이미지 2 · 256/);
 fireEvent.click(screen.getByRole('button',{name:'이미지 2 앞으로'}));fireEvent.click(screen.getByRole('button',{name:'가림 적용본 확인'}));
 await screen.findByAltText('가림 적용본 2');expect(api.prepare.mock.calls[0][0].pages.map(p=>p.id)).toEqual(['second','first']);
 fireEvent.click(screen.getByRole('checkbox'));fireEvent.click(screen.getByRole('button',{name:'확인한 이미지 로컬 OCR'}));await waitFor(()=>expect(api.analyze).toHaveBeenCalledOnce());
 fireEvent.click(screen.getByRole('button',{name:'공문 이미지 처리 취소'}));finish(ok({text:'late synthetic text',revision:'r'}));
 await waitFor(()=>expect(api.cancel).toHaveBeenCalledOnce());expect(onText).not.toHaveBeenCalled();
});

it('shows the existing work lock consistently on input, ordering, mask and OCR controls',async()=>{
 const selection={token:'t',sources:[{id:'p',order:1,name:'synthetic.png',width:256,height:128,thumbnail:'data:image/png;base64,AA',sha256:'x',warning:null}]};
 const api={pick:vi.fn(async()=>ok(selection)),paste:vi.fn(async()=>ok(selection)),prepare:vi.fn(),analyze:vi.fn(),cancel:vi.fn(async()=>ok(null)),clear:vi.fn(async()=>ok(null))};
 vi.stubGlobal('electronWork',{officialImages:api});const props={onText:vi.fn(),onInvalidate:vi.fn(),onPending:vi.fn()};
 const view=render(<OfficialImageInput {...props}/>);
 fireEvent.click(screen.getByRole('button',{name:'공문 이미지 선택'}));await screen.findByText(/이미지 1 · 256/);
 view.rerender(<OfficialImageInput {...props} locked/>);
 for(const name of ['공문 이미지 선택','클립보드 이미지 붙여넣기','이미지 1 제거','가림 적용본 확인']){
  expect((screen.getByRole('button',{name}) as HTMLButtonElement).disabled).toBe(true);
 }
 expect(api.prepare).not.toHaveBeenCalled();expect(api.analyze).not.toHaveBeenCalled();
});
