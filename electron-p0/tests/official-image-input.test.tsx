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
