// @vitest-environment jsdom
import {it,expect,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup,waitFor} from '@testing-library/react';
import {FinishedNewsletterStudio} from '../../src/newsletter/finished/FinishedNewsletterStudio';
import {updateWorkRegistry} from '../../src/components/workspace/UpdateWorkGuard';
import type {FinishedBridge} from '../finished-newsletter-protocol';
afterEach(cleanup);
it('protects selected PNGs through the existing update registry and close contract, then clears on cancellation',async()=>{
 const approvals:boolean[]=[];
 const api:FinishedBridge={call:async request=>request.action==='list'?{ok:true,data:[]}:{ok:true,data:{project:{kind:'finished-images-v1',id:'finished-00000000-0000-4000-8000-000000000000',month:'2026-12',revision:1,pages:{a4:[],cover:[],'topic-1':[],'topic-2':[],'topic-3':[],'topic-4':[],'topic-5':[],'topic-6':[]}},head:'0'.repeat(64),images:{}}}};
 const view=render(<FinishedNewsletterStudio api={api} onClose={()=>{}} onCloseRequestResolved={closed=>approvals.push(closed)} closeRequest={0}/>);
 fireEvent.click(screen.getByText('완성 이미지 가져오기 · 외부 작업'));await screen.findByLabelText('완성 이미지 PNG 선택');
 fireEvent.change(screen.getByLabelText('완성 이미지 PNG 선택'),{target:{files:[new File(['synthetic selection'],'qa.png',{type:'image/png'})]}});
 expect(updateWorkRegistry.pending()).toContain('보건소식지 완성 이미지');
 view.rerender(<FinishedNewsletterStudio api={api} onClose={()=>{}} onCloseRequestResolved={closed=>approvals.push(closed)} closeRequest={1}/>);
 await waitFor(()=>expect(approvals).toContain(false));
 fireEvent.click(screen.getByText('선택 취소'));expect(updateWorkRegistry.pending()).not.toContain('보건소식지 완성 이미지');
 view.unmount();expect(updateWorkRegistry.pending()).toEqual([]);
});
