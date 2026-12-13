import {localTaskWorkspace} from '../local-tasks/selectors';
import {withLocalEvents} from '../local-calendar/selectors';
import {koreaTime} from '../palette/sudari/rules';
import type {LocalTaskDocument} from '../../local-tasks';
import type {EventDocument} from '../../local-events';
/** Reuse product projections; normalize their existing device-date anchor to Korea day. */
export function todayView(tasks:LocalTaskDocument,events:EventDocument,now:Date){
 const day=koreaTime(now).day,anchor=new Date(day+'T12:00:00');
 const data=localTaskWorkspace(tasks,anchor),state=withLocalEvents({status:'ready',data},events,anchor);
 const rows=[...new Map(data.todayTasks.filter(t=>!t.completed).map(t=>[t.id,t])).values()];
 const ids=new Set(rows.map(t=>t.id));
 const source=tasks.tasks.filter(t=>ids.has(t.id)&&!t.completed);
 const calendar=state.status==='ready'?[...new Map(state.data.calendarEvents.filter(e=>e.targetDate===day&&!e.taskId&&!e.completed&&!tasks.eventCompletion?.includes(e.completionKey??e.id)).map(e=>[e.completionKey??e.id,e])).values()]:[];
 return {day,rows,calendar,counts:{scheduled:source.filter(t=>t.scheduledDate===day).length,due:source.filter(t=>t.dueDate===day).length,urgent:source.filter(t=>t.details?.urgent||(t.dueDate===day&&t.priority==='high')).length,overdue:source.filter(t=>t.dueDate!==null&&t.dueDate<day).length}};
}
