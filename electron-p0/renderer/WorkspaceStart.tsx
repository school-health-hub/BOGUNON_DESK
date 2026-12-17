import {FileText,ShoppingBag,StickyNote,Newspaper,FolderOpen,Wallet,ArrowUpRight,LayoutGrid,Plus,SlidersHorizontal,CalendarDays,ShieldCheck} from 'lucide-react';
import {BrandLogo} from '../../src/branding/BrandLogo';
import {TodaySummaryWidget} from '../../src/widgets/TodaySummaryWidget';
import {TodayTasksWidget} from '../../src/widgets/TodayTasksWidget';
import {useWorkspaceData} from '../../src/workspace-data/WorkspaceDataContext';
import {useWidgetSession} from '../../src/dashboard/WidgetSessionContext';
import {useDesktopPanels} from '../../src/components/desktop/DesktopPanelContext';
import {formatWorkspaceDate} from '../../src/workspace-data/workspaceDataAdapter';
import type {DesktopActionId} from '../../src/desktop/types';
import './workspace-start.css';

const tools=[
 {id:'official-document',title:'공문작업실',detail:'문서 확인부터 업무 정리까지',icon:FileText,tone:'rose'},
 {id:'purchase-helper',title:'구매 도우미',detail:'품의와 정산을 한곳에서',icon:ShoppingBag,tone:'mint'},
 {id:'quick-memo',title:'빠른 메모',detail:'떠오른 업무를 잠시 기록해요',icon:StickyNote,tone:'cream'},
 {id:'newsletter',title:'보건소식지',detail:'소식을 만들고 나누세요',icon:Newspaper,tone:'lavender'},
 {id:'work-folder',title:'업무 폴더',detail:'자주 쓰는 폴더를 바로 열어요',icon:FolderOpen,tone:'blue'},
] as const satisfies readonly {id:DesktopActionId;title:string;detail:string;icon:typeof FileText;tone:string}[];

export function WorkspaceStart({onEvent,onTool,onTask,onEdit,onFinance}:{onEvent:()=>void;onTool:(id:DesktopActionId)=>void;onTask:()=>void;onEdit:()=>void;onFinance:()=>void}){
 const {now}=useWidgetSession(),date=formatWorkspaceDate(now),{state}=useWorkspaceData(),panels=useDesktopPanels();
 const events=state.status==='ready'?state.data.calendarEvents.filter(event=>event.targetDate===date&&(event.id.startsWith('local-event:')||event.id.startsWith('["BOGUNON",'))):[];
 return <div className="workspace-start">
  <header className="workspace-start__header">
   <div className="workspace-start__brand"><BrandLogo compact/><div><strong>BOGUNON DESK</strong><time dateTime={date}>{new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(now)}</time></div></div>
   <div className="workspace-start__header-actions"><button type="button" className="workspace-start__primary" onClick={onTask}><Plus size={16}/>빠른 추가</button><button type="button" onClick={onEdit}><SlidersHorizontal size={16}/>화면 꾸미기</button><small><ShieldCheck size={13}/>개인 업무는 이 PC에 저장</small></div>
  </header>
  <section className="workspace-start__overview" aria-label="오늘 업무 시작"><TodaySummaryWidget showProgress/></section>
  <div className="workspace-start__daily">
   <section className="workspace-start__card workspace-start__agenda" aria-labelledby="workspace-start-calendar">
    <header><div><span className="workspace-start__eyebrow">MY DAY</span><h2 id="workspace-start-calendar"><CalendarDays size={18}/>오늘 일정</h2></div><button type="button" onClick={onEvent}><Plus size={14}/>일정 추가</button></header>
    {events.length?<ul>{events.map(event=><li key={event.id}><button type="button" onClick={()=>panels.openCalendarEvent?.(date,event.id.slice(0,-date.length-1))}><span className="workspace-start__time">{event.timingLabel??'종일'}</span><strong title={event.title}>{event.title}</strong><ArrowUpRight size={15}/></button></li>)}</ul>:<div className="workspace-start__empty"><CalendarDays size={28}/><p>오늘 등록된 일정이 없습니다.</p><span>일정을 추가하고 하루를 차분히 시작하세요.</span></div>}
    <button type="button" className="workspace-start__text-action" onClick={onEvent}>일정 목록 보기 <ArrowUpRight size={14}/></button>
   </section>
   <section className="workspace-start__card workspace-start__tasks" aria-label="오늘 할 일"><TodayTasksWidget/></section>
  </div>
  <section className="workspace-start__tools" aria-labelledby="workspace-start-tools"><header><div><span className="workspace-start__eyebrow">YOUR WORKSPACE</span><h2 id="workspace-start-tools">빠른 업무 시작</h2></div><button type="button" onClick={()=>onTool('toolbox')}><LayoutGrid size={15}/>전체 업무 도구</button></header>
   <div className="workspace-start__tool-grid">{tools.map(({id,title,detail,icon:Icon,tone})=><button type="button" className={'workspace-start__tool is-'+tone} onClick={()=>onTool(id)} key={id}><span className="workspace-start__tool-icon"><Icon size={22}/></span><span><strong>{title}</strong><small>{detail}</small></span><ArrowUpRight size={16}/></button>)}
    <button type="button" className="workspace-start__tool is-lavender" onClick={onFinance}><span className="workspace-start__tool-icon"><Wallet size={22}/></span><span><strong>MY FINANCE</strong><small>나의 수입과 지출을 안전하게</small></span><ArrowUpRight size={16}/></button>
   </div>
  </section>
 </div>;
}
