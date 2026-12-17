import {localTaskWorkspace} from '../local-tasks/selectors';
import {taskLinkKey} from '../../task-links';
import {useBogunonCalendar} from '../bogunon-calendar/BogunonCalendarRuntime';
import {projectBogunon} from '../bogunon-calendar/model';
import {useMemo} from 'react';
import {useGoogleCalendarRuntime} from '../google-calendar/GoogleCalendarRuntime';
import {useGoogleCalendarRead} from '../google-calendar/GoogleCalendarReadProvider';
import {googleDashboardRange,withGoogleEvents} from '../google-calendar/dashboard-projection';
import {useOptionalCalendar} from '../local-calendar/LocalCalendarProvider';
import {withLocalEvents} from '../local-calendar/selectors';
import {useWidgetSession} from '../../../src/dashboard/WidgetSessionContext';
import {formatWorkspaceDate} from '../../../src/workspace-data/workspaceDataAdapter';
import {useLocalWorkspace} from '../local-tasks/LocalWorkspaceProvider'
export {LocalWorkspaceProvider} from '../local-tasks/LocalWorkspaceProvider'
export function useWorkspaceData(calendarMonth?:Date){
 const value=useLocalWorkspace(),calendar=useOptionalCalendar(),{now}=useWidgetSession()
 const runtime=useGoogleCalendarRuntime();
 const anchor=calendarMonth??now;
 const date=formatWorkspaceDate(anchor),document=calendar?.document??null;
 const google=useGoogleCalendarRead(googleDashboardRange(anchor));
 const local=useMemo(()=>{
  const state=calendarMonth&&value.document&&value.state.status==='ready'?{...value.state,data:{...value.state.data,calendarEvents:localTaskWorkspace(value.document,anchor).calendarEvents}}:value.state;
  return withLocalEvents(state,document,anchor);
 },[value.state,value.document,document,date]);
 const bogunon=useBogunonCalendar(googleDashboardRange(anchor));
 const links=new Set(value.document?.tasks.map(t=>t.calendarLink?taskLinkKey(t.calendarLink):null).filter(Boolean));
 const external=[...google.events,...bogunon.rows.map(projectBogunon)].filter(event=>!links.has(JSON.stringify([event.source,event.accountId,event.calendarId,event.eventId])));
 const projected=withGoogleEvents(local,external,anchor);
 const state=projected.status==='ready'?{...projected,data:{...projected.data,calendarEvents:projected.data.calendarEvents.map(cell=>{
  const key=cell.id.slice(0,-cell.targetDate.length-1);
  return key.startsWith('["GOOGLE_CALENDAR",')||key.startsWith('["BOGUNON",')?{...cell,completionKey:key,completed:value.document?.eventCompletion?.includes(key)??false}:cell;
 })}}:projected;
 return {state,calendarStatus:{connected:runtime?.status?.phase==='connected'||google.available,
  pending:runtime?.phase==='loading'||google.pending,failed:runtime?.phase==='failed'||google.failed,loadedAt:google.loadedAt,bogunonPending:bogunon.pending,bogunonFailed:bogunon.failed},refresh:()=>{bogunon.refresh();void value.refresh();void calendar?.refresh();if(runtime?.phase==='failed')runtime.refresh();else if(google.available)google.refresh?.()},setEventCompleted:value.setEventCompleted,setTaskCompleted:value.setTaskCompleted,setTaskActionState:async()=> 'ignored' as const,pendingTaskId:value.pendingTaskId??(value.busy||value.recovered?'local-tasks-unavailable':null),taskMutationError:value.error,taskActionStateError:null}
}
