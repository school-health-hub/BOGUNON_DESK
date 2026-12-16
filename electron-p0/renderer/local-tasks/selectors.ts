import {compareTodayTasks} from '../../../src/workspace-data/workspaceTodayTaskAdapter';
import {formatWorkspaceDate} from '../../../src/workspace-data/workspaceDataAdapter';
import type {LocalTaskDocument} from '../../local-tasks'
import {adaptWorkspaceData} from '../../../src/workspace-data/workspaceDataAdapter'
import type {BogunonTaskRow,BogunonEventRow} from '../../../src/workspace-data/types'
type ProjectionTask=Pick<LocalTaskDocument['tasks'][number],'scheduledDate'|'dueDate'|'completed'>
export function taskGroup(task:ProjectionTask,today:string){
 const {scheduledDate,dueDate,completed}=task
 if(completed)return null
 if(dueDate&&dueDate<today)return 'overdue'
 if(scheduledDate===today||dueDate===today)return 'today'
 if(dueDate&&Date.parse(dueDate)-Date.parse(today)<=7*86400000)return 'upcoming'
 return null
}
export function taskDates(t:ProjectionTask){
 return t.dueDate&&t.dueDate!==t.scheduledDate?[t.scheduledDate,t.dueDate]:[t.scheduledDate]
}
export function localTaskWorkspace(document:LocalTaskDocument,now:Date){
 const tasks:BogunonTaskRow[]=document.tasks.map(t=>({id:t.id,title:t.title,area:'healthWork',status:t.completed?'completed':'planned',priority:t.priority,scheduled_date:t.scheduledDate,due_date:t.dueDate,follow_up_date:null,completed_at:t.completed&&t.completedOn?t.completedOn+'T12:00:00':null,category:t.category,updated_at:t.scheduledDate}))
 const colors={'교육':'blue','검진':'mint','행사':'yellow','보고':'lavender'} as const
 const events:BogunonEventRow[]=document.tasks.flatMap(t=>taskDates(t).map(date=>({id:`${t.id}:${date}`,title:`${t.title}${date===t.dueDate&&date!==t.scheduledDate?(t.completed?' (완료)':' (마감)'):''}`,area:'healthWork' as const,start_date:date,end_date:date,is_all_day:true,start_time:null,end_time:null,color_key:colors[t.category]})))
 const ddayTasks=tasks.filter(t=>t.status!=='completed'&&document.tasks.find(task=>task.id===t.id)?.dday).map(t=>({...t,due_date:t.due_date??t.scheduled_date}))
 const result=adaptWorkspaceData({tasks,events,ddayTasks,ddayEvents:[],notificationTasks:tasks},now,['healthWork'])
 const calendar=adaptWorkspaceData({tasks:[],events,ddayTasks:[],ddayEvents:[],notificationTasks:[]},now,['healthWork'])
 const today=formatWorkspaceDate(now);
 const todayIds=new Set(result.todayTasks.map(t=>t.id));
 const extra=tasks.filter(t=>!todayIds.has(t.id)&&((t.status!=='completed'&&((t.due_date!==null&&t.due_date<today)||document.tasks.find(d=>d.id===t.id)?.details?.urgent))||document.tasks.find(d=>d.id===t.id)?.completedOn===today)).map(t=>({id:t.id,title:t.title,completed:t.status==='completed',status:t.status,priority:t.priority,todayReason:t.due_date!==null&&t.due_date<today?'overdue' as const:'urgent' as const}));
 const todayTasks=[...result.todayTasks,...extra].map(task=>{
  const source=document.tasks.find(t=>t.id===task.id)!;
  if(!task.completed&&source.dueDate&&source.dueDate<today)return {...task,todayReason:'overdue' as const};
  if(!task.completed&&source.details?.urgent&&task.todayReason!=='dueToday')return {...task,todayReason:'urgent' as const};
  return task;
 }).sort(compareTodayTasks);
 const calendarEvents=result.calendarEvents.map(event=>{const task=document.tasks.find(t=>event.id===t.id+':'+event.targetDate+':'+event.targetDate);return task?{...event,taskId:task.id,completed:task.completed}:event;});
 const upcomingTasks=document.tasks.filter(t=>taskGroup(t,today)==='upcoming').sort((a,b)=>a.dueDate!.localeCompare(b.dueDate!));
 return {...result,upcomingTasks,todayTasks,calendarEvents,weekSchedule:calendar.weekSchedule,summary:{...result.summary,todayEventCount:0,todayTaskCount:todayTasks.length,incompleteTaskCount:todayTasks.filter(t=>!t.completed).length}}
}
