import type {LocalTaskDocument} from './local-tasks';
import type {EventDocument} from './local-events';
import {localTaskWorkspace} from './renderer/local-tasks/selectors';
import {withLocalEvents} from './renderer/local-calendar/selectors';
import {koreaTime,planSudari,type SudariProjection} from './renderer/palette/sudari/rules';
/** Reuse the existing projections. No store, scheduling, polling or transport lives here. */
export function assistantProjection(tasks:LocalTaskDocument,events:EventDocument,now:Date):SudariProjection{
 const anchor=new Date(koreaTime(now).day+'T12:00:00');
 const state=withLocalEvents({status:'ready',data:localTaskWorkspace(tasks,anchor)},events,anchor);
 return state.status==='ready'?{calendarEvents:state.data.calendarEvents.map(event=>({...event,completed:event.completed||tasks.eventCompletion?.includes(event.completionKey??event.id)})),ddayItems:state.data.ddayItems}:{calendarEvents:[],ddayItems:[]};
}

export function assistantNotice(tasks:LocalTaskDocument,events:EventDocument,now:Date,version?:string){
 const next=planSudari(now,tasks.tasks,assistantProjection(tasks,events,now),undefined,version).notices.sort((a,b)=>b.priority-a.priority)[0];
 return next?{text:next.text,count:next.keys.length}:{text:'',count:0};
}
