import {it,expect} from 'vitest';
import {todayView} from '../renderer/skills/today';
import {emptyLocalTasks,type LocalTask} from '../local-tasks';
import {emptyEvents} from '../local-events';
const task=(id:string,overrides:Partial<LocalTask>={}):LocalTask=>({id,title:id,scheduledDate:'2026-12-14',dueDate:null,completed:false,priority:'normal',category:'보고',dday:true,...overrides});
it('Korea midnight selects the correct day and preserves existing complete/due/urgent/overdue semantics without duplicate tasks',()=>{
 const doc={...emptyLocalTasks(),tasks:[task('a',{dueDate:'2026-12-14',priority:'high'}),task('b',{scheduledDate:'2026-12-13',dueDate:'2026-12-13'}),task('c',{completed:true,completedOn:'2026-12-14'})]};
 const before=todayView(doc,emptyEvents(),new Date('2026-12-13T14:59:59Z'));
 const after=todayView(doc,emptyEvents(),new Date('2026-12-13T15:00:00Z'));
 expect(before.day).toBe('2026-12-13');expect(after.day).toBe('2026-12-14');expect(after.counts).toEqual({scheduled:1,due:1,urgent:1,overdue:1});expect(after.rows.map(r=>r.id).sort()).toEqual(['a','b']);expect(after.calendar).toHaveLength(0);
});
it('does not count task-derived calendar copies as independent events; reads actual local event projection',()=>{
 const id=crypto.randomUUID(),events={...emptyEvents(),events:[{id,title:'합성 일정',startDate:'2026-12-14',endDate:'2026-12-14',startTime:null,endTime:null,allDay:true,description:'',location:'',category:'보고' as const,createdAt:'2026-12-13T00:00:00.000Z',updatedAt:'2026-12-13T00:00:00.000Z'}]};
 const view=todayView({...emptyLocalTasks(),tasks:[task('a',{dueDate:'2026-12-14'})]},events,new Date('2026-12-13T15:00:00Z'));expect(view.rows).toHaveLength(1);expect(view.calendar.map(e=>e.title)).toEqual(['합성 일정']);
});
