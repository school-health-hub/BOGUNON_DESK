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
 const local=useMemo(()=>withLocalEvents(value.state,document,anchor),[value.state,document,date]);
 const bogunon=useBogunonCalendar(googleDashboardRange(anchor));
 const state=withGoogleEvents(local,[...google.events,...bogunon.rows.map(projectBogunon)],anchor);
 return {state,calendarStatus:{connected:runtime?.status?.phase==='connected'||google.available,
  pending:runtime?.phase==='loading'||google.pending,failed:runtime?.phase==='failed'||google.failed,loadedAt:google.loadedAt,bogunonPending:bogunon.pending,bogunonFailed:bogunon.failed},refresh:()=>{bogunon.refresh();void value.refresh();void calendar?.refresh();if(runtime?.phase==='failed')runtime.refresh();else if(google.available)google.refresh?.()},setTaskCompleted:value.setTaskCompleted,setTaskActionState:async()=> 'ignored' as const,pendingTaskId:value.pendingTaskId??(value.busy||value.recovered?'local-tasks-unavailable':null),taskMutationError:value.error,taskActionStateError:null}
}
