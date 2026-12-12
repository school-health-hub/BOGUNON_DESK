// @vitest-environment jsdom
import {it,expect,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {NewsletterStudio} from '../../src/newsletter/NewsletterStudio';
import {FinishedNewsletterStudio} from '../../src/newsletter/finished/FinishedNewsletterStudio';
import type {FinishedBridge,FinishedSnapshot} from '../finished-newsletter-protocol';
afterEach(cleanup);
it('offers two explanatory workflow cards and opens the existing finished workflow only on selection',async()=>{
 Object.defineProperty(window,'electronWork',{configurable:true,value:{newsletter:{finished:{call:async()=>({ok:true,data:[]})},projects:{list:async()=>({ok:true,data:[]})}}}});
 render(<NewsletterStudio onClose={()=>{}}/>);
 expect(screen.getByText(/外部|외부 AI에서 제작한 A4/)).toBeTruthy();
 expect(screen.getByText(/AI 원고 지원, 삽화 및 Scene/)).toBeTruthy();
 expect(screen.queryByText('완성 이미지 관리')).toBeNull();
 fireEvent.click(screen.getByRole('button',{name:'AI 완성 이미지로 제작',exact:true}));
 expect(await screen.findByText('완성 이미지 관리')).toBeTruthy();
});
it('keeps approval and output guarded while moving SHA details out of the main view',async()=>{
 const calls:string[]=[];const project={kind:'finished-images-v1' as const,id:'finished-00000000-0000-4000-8000-000000000000',month:'2026-12',revision:1,pages:{a4:[{revision:1,sha256:'a'.repeat(64),bytes:42,width:141,height:200,createdAt:'2026-12-12T00:00:00Z'}],cover:[],'topic-1':[],'topic-2':[],'topic-3':[],'topic-4':[],'topic-5':[],'topic-6':[]}};
 const snapshot:FinishedSnapshot={project,head:'0'.repeat(64),images:{a4:'synthetic-ui-only'}};
 const api:FinishedBridge={call:async r=>{calls.push(r.action);return r.action==='list'?{ok:true,data:[{id:project.id,month:project.month}]}:{ok:true,data:snapshot};}};
 render(<FinishedNewsletterStudio api={api} onClose={()=>{}}/>);
 await screen.findByRole('option',{name:/2026-12/});
 fireEvent.change(screen.getByLabelText('저장한 완성 이미지 프로젝트'),{target:{value:project.id}});
 fireEvent.click(screen.getByRole('button',{name:'프로젝트 불러오기',exact:true}));
 await screen.findByRole('button',{name:'PNG 파일 선택'});
 expect((screen.getByRole('button',{name:'A4 PNG 출력'}) as HTMLButtonElement).disabled).toBe(true);
 expect((screen.getByRole('button',{name:'카드뉴스 PDF 출력'}) as HTMLButtonElement).disabled).toBe(true);
 expect(screen.getByText('원본 정보 · SHA-256').closest('details')?.open).toBe(false);
 expect((screen.getByLabelText('완성 이미지 PNG 선택') as HTMLInputElement).hidden).toBe(true);
 expect(calls).toEqual(['list','load']);
 fireEvent.click(screen.getByRole('button',{name:'현재 페이지 승인'}));
 await screen.findByRole('status');
 expect(calls).toEqual(['list','load','approve']);
});
