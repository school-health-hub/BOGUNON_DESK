// @vitest-environment jsdom
import {it,expect,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {NewsletterStudio} from '../../src/newsletter/NewsletterStudio';
import {FinishedNewsletterStudio} from '../../src/newsletter/finished/FinishedNewsletterStudio';
import type {FinishedBridge,FinishedSnapshot} from '../finished-newsletter-protocol';
afterEach(cleanup);
it('opens finished production by default without a method picker',async()=>{
 Object.defineProperty(window,'electronWork',{configurable:true,value:{newsletter:{finished:{call:async()=>({ok:true,data:[]})},projects:{list:async()=>({ok:true,data:[]})}}}});
 render(<NewsletterStudio onClose={()=>{}}/>);
 expect(screen.getByText('보건소식지 AI 자동 제작')).toBeTruthy();
 expect(screen.queryByText('제작 방식 안내')).toBeNull();
 fireEvent.change(screen.getByLabelText('제작 월'),{target:{value:'2027-03'}});
 expect((screen.getByLabelText('주제 1') as HTMLInputElement).value).toBe('Sample 3 topic 1');
 fireEvent.click(screen.getByText('A4 소식지 1장'));
 expect(screen.getByText('AI로 7장 만들기')).toBeTruthy();
 expect(screen.getByText('템플릿에서 직접 편집')).toBeTruthy();
});
it('keeps approval and output guarded while moving SHA details out of the main view',async()=>{
 const calls:string[]=[];const project={kind:'finished-images-v1' as const,id:'finished-00000000-0000-4000-8000-000000000000',month:'2026-12',revision:1,pages:{a4:[{revision:1,sha256:'a'.repeat(64),bytes:42,width:141,height:200,createdAt:'2026-12-12T00:00:00Z'}],cover:[],'topic-1':[],'topic-2':[],'topic-3':[],'topic-4':[],'topic-5':[],'topic-6':[]}};
 const snapshot:FinishedSnapshot={project:{...project,settings:{topics:['동상 예방','나','다','라','마','바'],format:'all'}},head:'0'.repeat(64),images:{a4:'synthetic-ui-only'}};
 const api:FinishedBridge={call:async r=>{calls.push(r.action);return r.action==='list'?{ok:true,data:[{id:project.id,month:project.month}]}:{ok:true,data:snapshot};}};
 render(<FinishedNewsletterStudio api={api} onClose={()=>{}}/>);
 fireEvent.click(screen.getByText('프로젝트 열기'));
 await screen.findByRole('option',{name:/2026-12/});
 fireEvent.change(screen.getByLabelText('저장한 완성 이미지 프로젝트'),{target:{value:project.id}});
 fireEvent.click(screen.getByRole('button',{name:'프로젝트 불러오기'}));
 await screen.findByRole('button',{name:'PNG 파일 선택'});
 expect((screen.getByRole('button',{name:'A4 PNG 출력'}) as HTMLButtonElement).disabled).toBe(true);
 expect((screen.getByRole('button',{name:'카드뉴스 PDF 출력'}) as HTMLButtonElement).disabled).toBe(true);
 expect(screen.getByText('원본 정보').closest('details')?.open).toBe(false);
 expect((screen.getByLabelText('완성 이미지 PNG 선택') as HTMLInputElement).hidden).toBe(true);
 fireEvent.click(screen.getByRole('button',{name:'확대'}));
 expect(screen.getByText('150%')).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'화면 맞춤'}));
 expect(screen.getByText('100%')).toBeTruthy();
 fireEvent.click(screen.getByText('이 페이지만 다시 만들기'));
 expect((screen.getByLabelText('주제 1') as HTMLInputElement).value).toBe('동상 예방');
 expect(screen.getByText('AI로 1장 만들기')).toBeTruthy();
 fireEvent.click(screen.getByText('검토로 돌아가기'));
 expect(calls).toEqual(['list','load']);
 fireEvent.click(screen.getByRole('button',{name:'현재 페이지 승인'}));
 await screen.findByRole('status');
 expect(calls).toEqual(['list','load','approve']);
});
it('requires a fresh billing confirmation for the chosen image model',async()=>{
 const requests:unknown[]=[];
 const project={id:'finished-00000000-0000-4000-8000-000000000000',month:'2026-12',pages:{a4:[],cover:[],'topic-1':[],'topic-2':[],'topic-3':[],'topic-4':[],'topic-5':[],'topic-6':[]},kind:'finished-images-v1' as const,revision:1};
 const api:FinishedBridge={call:async r=>{requests.push(r);return {ok:true,data:r.action==='list'?[]:{project,head:'a'.repeat(64),images:{}}};}};
 Object.defineProperty(window,'electronWork',{configurable:true,value:{ai:{status:async()=>({ok:true,data:{connected:true,provider:'openai',imageModel:'gpt-image-2.6-sunburst',imageModels:[{id:'gpt-image-2.6-sunburst'},{id:'gpt-image-2.6-flare'}]}})}}});
 render(<FinishedNewsletterStudio api={api} onClose={()=>{}}/>);
 fireEvent.change(screen.getByLabelText('주제 2'),{target:{value:'운동장 안전'}});
 const select=await screen.findByLabelText('이미지 모델');
 expect(screen.getByText('연결된 AI · OpenAI')).toBeTruthy();
 const button=screen.getByText('AI로 8장 만들기') as HTMLButtonElement;
 const confirm=screen.getByRole('checkbox',{name:/초과 결제/});
 expect(button.disabled).toBe(true);
 fireEvent.click(confirm);
 fireEvent.change(select,{target:{value:'gpt-image-2.6-flare'}});
 expect(button.disabled).toBe(true);
 fireEvent.click(confirm);
 fireEvent.click(button);
 await screen.findByText(/완성 이미지 8장을 새 버전/);
 expect(requests.at(-1)).toMatchObject({action:'generate',model:'gpt-image-2.6-flare',limitedBillingConfirmed:true});
 expect(requests.at(-1)).toMatchObject({topics:expect.arrayContaining(['운동장 안전']),target:'all'});
});
it('reports only requested pages and releases the progress listener when generation stops',async()=>{
 const project={id:'finished-00000000-0000-4000-8000-000000000000',month:'2026-12',pages:Object.fromEntries(['a4','cover','topic-1','topic-2','topic-3','topic-4','topic-5','topic-6'].map(p=>[p,[]])),kind:'finished-images-v1',revision:1} as unknown as FinishedSnapshot['project'];
 let notify:Parameters<NonNullable<FinishedBridge['onProgress']>>[0]|undefined;
 let stop!:()=>void;
 const api:FinishedBridge={
  onProgress:fn=>{notify=fn;return ()=>{notify=undefined;};},
  call:async r=>{
   if(r.action==='generate'){
    notify?.({page:'cover',phase:'generated'});
    notify?.({page:'topic-1',phase:'generating'});
    await new Promise<void>(resolve=>{stop=resolve;});
    notify?.({page:'topic-1',phase:'stopped'});
    throw Error('중지 요청');
   }
   if(r.action==='cancelGeneration')stop();
   return {ok:true,data:r.action==='list'?[]:{project,head:'a'.repeat(64),images:{}}};
  }
 };
 Object.defineProperty(window,'electronWork',{configurable:true,value:{ai:{status:async()=>({ok:true,data:{connected:true,provider:'openai',imageModel:'gpt-image-2.6-flare',imageModels:[{id:'gpt-image-2.6-flare'}]}})}}});
 render(<FinishedNewsletterStudio api={api} onClose={()=>{}}/>);
 await screen.findByLabelText('이미지 모델');
 fireEvent.click(screen.getByText('A4 소식지 1장'));
 fireEvent.click(screen.getByRole('checkbox',{name:/초과 결제/}));
 fireEvent.click(screen.getByText('AI로 7장 만들기'));
 await screen.findByText('본문 1 · 제작 중');
 expect(screen.getByText('카드뉴스 표지 · 생성 완료')).toBeTruthy();
 expect(screen.getByText('본문 2 · 대기')).toBeTruthy();
 expect(screen.queryByText('A4 보건소식지 · 대기')).toBeNull();
 fireEvent.click(screen.getByText('생성 중지'));
 await screen.findByText('본문 1 · 중단');
 expect(notify).toBeUndefined();
});
