// @vitest-environment jsdom
import {afterEach,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {OfficialDocumentAiConfirmation} from '../../src/components/desktop/OfficialDocumentAiConfirmation';
import {officialImagePrompt} from '../renderer/official-document/imageAnalysis';
afterEach(cleanup);
const initial='자료 제출 2026-12-18';
function setup(){const onConfirm=vi.fn(),onCancel=vi.fn();render(<OfficialDocumentAiConfirmation embedded confirmation={{providerLabel:'합성 텍스트 모델',outboundText:officialImagePrompt(initial)}} documentReview={{text:initial,build:officialImagePrompt}} onConfirm={onConfirm} onCancel={onCancel}/>);return {onConfirm,onCancel};}
it('prioritizes OCR text and sends exactly the displayed regenerated full payload once',()=>{
 const c=setup(),text=screen.getByLabelText('공문 OCR 텍스트 확인') as HTMLTextAreaElement,full=screen.getByLabelText('AI 서비스로 전송될 내용 전체') as HTMLTextAreaElement;
 expect(text.value).toBe(initial);expect(text.value).not.toContain('JSON');expect(full.value).toBe(officialImagePrompt(initial));expect(full.readOnly).toBe(true);
 expect(full.closest('details')?.open).toBe(false);
 fireEvent.change(text,{target:{value:'사용자가 확인한 자료 제출 2026-12-19'}});
 expect(full.value).toBe(officialImagePrompt('사용자가 확인한 자료 제출 2026-12-19'));
 fireEvent.click(screen.getByRole('button',{name:'확인 후 전송'}));fireEvent.click(screen.getByRole('button',{name:'확인 후 전송'}));
 expect(c.onConfirm).toHaveBeenCalledExactlyOnceWith({outboundText:full.value,documentText:text.value});
});
it('blocks empty OCR and privacy findings even though instructions remain nonempty',()=>{
 const c=setup(),text=screen.getByLabelText('공문 OCR 텍스트 확인'),button=screen.getByRole('button',{name:'확인 후 전송'}) as HTMLButtonElement;
 fireEvent.change(text,{target:{value:''}});expect(button.disabled).toBe(true);expect(text.getAttribute('aria-invalid')).toBe('true');
 fireEvent.change(text,{target:{value:'연락처: 010-0000-0000'}});expect(button.disabled).toBe(true);
 fireEvent.click(button);expect(c.onConfirm).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'취소'}));expect(c.onCancel).toHaveBeenCalledOnce();
});
it('keeps the legacy text-only review unchanged when no document adapter is supplied',()=>{
 const onConfirm=vi.fn();render(<OfficialDocumentAiConfirmation embedded confirmation={{outboundText:'기존 텍스트 제안',providerLabel:'합성'}} onConfirm={onConfirm} onCancel={vi.fn()}/>);
 const text=screen.getByLabelText('AI 서비스로 전송될 내용');fireEvent.change(text,{target:{value:'교사 수정 전송문'}});fireEvent.click(screen.getByRole('button',{name:'확인 후 전송'}));
 expect(onConfirm).toHaveBeenCalledExactlyOnceWith({outboundText:'교사 수정 전송문'});expect(screen.queryByLabelText('공문 OCR 텍스트 확인')).toBeNull();
});
