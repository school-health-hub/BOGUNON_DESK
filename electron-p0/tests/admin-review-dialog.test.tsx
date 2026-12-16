// @vitest-environment jsdom
import {act,cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import type {AdminDialogReview,AdminReviewBridge} from '../admin-protocol';
import {AdminReviewHost} from '../renderer/AdminReviewDialog';

let listener:((review:AdminDialogReview)=>void)|undefined;
const answer=vi.fn();
const bridge:AdminReviewBridge={onRequest:next=>{listener=next;return()=>{listener=undefined;}},answer};
beforeEach(()=>{answer.mockClear();Object.defineProperty(window,'electronAdminReview',{value:bridge,configurable:true});});
afterEach(()=>{cleanup();document.body.innerHTML='';Reflect.deleteProperty(window,'electronAdminReview');});
const portal=(id='portal-1'):AdminDialogReview=>({id,kind:'portal',title:'학교 업무 시스템 열기',detail:'내부 상세',action:'브라우저에서 열기',portal:{system:'업무포털',environment:'학교망',school:'합성초등학교',schoolRegistered:true,url:'https://synthetic.eduptl.kr/'}});

it('shows the actual portal context, starts safely on cancel, traps focus and confirms once',async()=>{
 const caller=document.createElement('button');caller.textContent='업무포털 호출';document.body.append(caller);caller.focus();
 render(<AdminReviewHost/>);act(()=>listener?.(portal()));
 const dialog=await screen.findByRole('alertdialog',{name:'학교 업무 시스템 열기'}),inside=within(dialog);
 expect(inside.getByText('합성초등학교')).toBeTruthy();expect(inside.getByText('학교망')).toBeTruthy();expect(inside.getByText('https://synthetic.eduptl.kr/')).toBeTruthy();
 const cancel=inside.getByRole('button',{name:'취소'}),confirm=inside.getByRole('button',{name:'브라우저에서 열기'});expect(document.activeElement).toBe(cancel);
 const close=inside.getByRole('button',{name:'학교 업무 시스템 열기 닫기'});close.focus();fireEvent.keyDown(close,{key:'Tab',shiftKey:true});expect(document.activeElement).toBe(confirm);
 fireEvent.click(confirm);fireEvent.click(confirm);
 expect(answer).toHaveBeenCalledTimes(1);expect(answer).toHaveBeenCalledWith({id:'portal-1',accepted:true});expect(document.activeElement).toBe(caller);caller.remove();
});

it('cancels on Escape and backdrop, rejects a parallel request, and reports an unregistered school',async()=>{
 const view=render(<AdminReviewHost/>);act(()=>{listener?.({...portal('first'),portal:{...portal().portal!,school:'학교 프로필 미선택',schoolRegistered:false}});listener?.(portal('parallel'));});
 await screen.findByRole('alertdialog');
 expect(answer).toHaveBeenCalledWith({id:'parallel',accepted:false});expect(screen.getByText('학교 미등록')).toBeTruthy();
 fireEvent.keyDown(screen.getByRole('alertdialog'),{key:'Escape'});expect(answer).toHaveBeenCalledWith({id:'first',accepted:false});
 act(()=>listener?.(portal('backdrop')));await screen.findByRole('alertdialog');fireEvent.mouseDown(document.querySelector('.admin-review')!);expect(answer).toHaveBeenCalledWith({id:'backdrop',accepted:false});
 act(()=>listener?.(portal('unmount')));await screen.findByRole('alertdialog');view.unmount();expect(answer).toHaveBeenCalledWith({id:'unmount',accepted:false});
});
