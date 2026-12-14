// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react';
import {CalendarWidget} from '../../src/widgets/CalendarWidget';

const h=vi.hoisted(()=>({space:13,height:49,width:319,notify:()=>{},day:vi.fn()}));
vi.mock('../../src/components/desktop/DesktopPanelContext',()=>({useDesktopPanels:()=>({openCalendarDay:h.day})}));
vi.mock('../../src/dashboard/WidgetSessionContext',()=>({useWidgetSession:()=>({now:new Date(2026,8,22,9)})}));
vi.mock('../../src/workspace-data/WorkspaceDataContext',()=>({useWorkspaceData:()=>({state:{status:'ready',data:{calendarEvents:[1,2,3].map(n=>({id:String(n),title:`합성 일정 ${n}`,targetDate:'2026-09-30',category:'행사'}))}}})}));
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();h.day.mockReset();h.notify=()=>{};});

function mount(width:number,height:number,space:number){
 h.width=width;h.height=height;h.space=space;
 vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockImplementation(function(this:HTMLElement){
  return DOMRect.fromRect({width:this.classList.contains('mrc-day')?width/7:width,height:this.classList.contains('mrc-events')?h.space:this.classList.contains('mrc-day')?h.height:300});
 });
 vi.stubGlobal('ResizeObserver',class {
  constructor(callback:ResizeObserverCallback){h.notify=()=>callback([{contentRect:DOMRect.fromRect({width:h.width,height:300})} as ResizeObserverEntry],this as unknown as ResizeObserver);}
  observe(){h.notify();} unobserve(){} disconnect(){}
 });
 return render(<CalendarWidget modern/>);
}

it.each([[319,49,13,0],[319,49,14,1],[319,49,24,1],[500,78,48,2]])('keeps measured %ix%i cell content within %i event pixels and exposes overflow',(width,height,space,visible)=>{
 const errors=vi.spyOn(console,'error');const view=mount(width,height,space);
 expect(view.container.querySelectorAll('.mrc-event')).toHaveLength(visible);
 const more=screen.getByRole('button',{name:`${3-visible}개 일정 더 있음`});
 expect(more.getAttribute('title')).toBe([1,2,3].slice(visible).map(n=>`합성 일정 ${n}`).join(' · '));
 for(let n=1;n<=visible;n++)expect(screen.getByText(`합성 일정 ${n}`).getAttribute('title')).toBe(`합성 일정 ${n}`);
 fireEvent.click(more);expect(h.day).toHaveBeenCalledWith('2026-09-30',expect.anything());
 expect(errors).not.toHaveBeenCalled();
});

it('updates zero-row overflow to one readable title after a measured resize without losing full titles',()=>{
 const errors=vi.spyOn(console,'error');const view=mount(319,49,13);
 expect(screen.getByRole('button',{name:'3개 일정 더 있음'}).getAttribute('title')).toBe('합성 일정 1 · 합성 일정 2 · 합성 일정 3');
 act(()=>{h.space=14;h.notify();});
 expect(view.container.querySelectorAll('.mrc-event')).toHaveLength(1);
 expect(screen.getByText('합성 일정 1').getAttribute('title')).toBe('합성 일정 1');
 expect(screen.getByRole('button',{name:'2개 일정 더 있음'}).getAttribute('title')).toBe('합성 일정 2 · 합성 일정 3');
 expect(screen.queryByRole('button',{name:'3개 일정 더 있음'})).toBeNull();expect(errors).not.toHaveBeenCalled();
});
