import {useMemo} from 'react';
import {useGoogleCalendarRead} from '../google-calendar/GoogleCalendarReadProvider';
import {googleDashboardRange,withGoogleEvents} from '../google-calendar/dashboard-projection';
import {useOptionalCalendar} from '../local-calendar/LocalCalendarProvider';
import {withLocalEvents} from '../local-calendar/selectors';
import {useWidgetSession} from '../../../src/dashboard/WidgetSessionContext';
import {formatWorkspaceDate} from '../../../src/workspace-data/workspaceDataAdapter';
import {useLocalWorkspace} from '../local-tasks/LocalWorkspaceProvider'
export {LocalWorkspaceProvider} from '../local-tasks/LocalWorkspaceProvider'
export function useWorkspaceData(){
 const value=useLocalWorkspace(),calendar=useOptionalCalendar(),{now}=useWidgetSession()
 const date=formatWorkspaceDate(now),document=calendar?.document??null;
 const google=useGoogleCalendarRead(googleDashboardRange(now));
 const local=useMemo(()=>withLocalEvents(value.state,document,now),[value.state,document,date]);
 const state=withGoogleEvents(local,google.events,now);
 return {state,refresh:()=>{void value.refresh();void calendar?.refresh();if(google.available)google.refresh?.()},setTaskCompleted:value.setTaskCompleted,setTaskActionState:async()=> 'ignored' as const,pendingTaskId:value.pendingTaskId??(value.busy||value.recovered?'local-tasks-unavailable':null),taskMutationError:value.error,taskActionStateError:null}
}
