import {useInventoryCheckTasks} from '../inventory-tasks/InventoryTasksContext';
import { useState } from "react";
import { formatWorkspaceDate } from "../workspace-data/workspaceDataAdapter";
import { Check, CheckSquare2, Plus } from "lucide-react";
import { Panel } from "../components/Panel";
import { useWorkspaceData } from "../workspace-data/WorkspaceDataContext";
import { WorkspaceDataEmpty, WorkspaceDataNotice } from "../workspace-data/WorkspaceDataNotice";
import { useDesktopPanels } from "../components/desktop/DesktopPanelContext";
import { useWidgetSession } from "../dashboard/WidgetSessionContext";
import { openTodayTask } from "./todayTaskNavigation";

const timingLabel = {
  urgent: "긴급",
  overdue: "기한 초과",
  dueToday: "오늘 마감",
  scheduledToday: "오늘 수행",
} as const;

export function TodayTasksWidget({modern=false}:{modern?:boolean}={}) {
  const checks=useInventoryCheckTasks();
  const { now } = useWidgetSession();
  const { openBogunonTask, openInbox, openQuickAddTask } = useDesktopPanels();
  const { state, setTaskCompleted, pendingTaskId, taskMutationError } = useWorkspaceData();
  const tasks = state.status === "ready" ? state.data.todayTasks : [];
  const [hideCompleted,setHideCompleted]=useState(false);
  const addTask=()=>openQuickAddTask?openQuickAddTask(formatWorkspaceDate(now)):openInbox();
  const visibleTasks=hideCompleted?tasks.filter(task=>!task.completed):tasks;
  const completedCount = tasks.filter((task) => task.completed).length;
  const completionRate = tasks.length === 0 ? 0 : Math.round((completedCount / tasks.length) * 100);

  return (
    <Panel
      title="오늘의 보건업무"
      icon={CheckSquare2}
      className={modern?"mrc-widget mrc-tasks":"task-panel"}
      action={<button type="button" className={modern?"mrc-add":"agenda-event-link"} aria-label="할 일 추가" title="할 일 추가" onClick={addTask}><Plus size={14}/>{!modern&&"할 일 추가"}</button>}
    >
      {checks.tasks.length>0&&<ul className={modern?"mrc-task-list":"task-list"} aria-label="학교 재고 확인 업무">{checks.tasks.map(task=><li key={task.id}><button type="button" className={modern?"mrc-task-title":"task-title task-title-action"} onClick={checks.open}>{task.title}</button></li>)}</ul>}
      {checks.notice&&<p role="status">{checks.notice}</p>}
      {state.status !== "ready" ? <WorkspaceDataNotice state={state} /> : tasks.length === 0 ? (
        modern?<div className="mrc-task-empty"><div><span className="mrc-empty-symbol"><CheckSquare2 size={19} aria-hidden="true"/></span><p>등록된 할 일이 없습니다.<small>오늘 할 일을 가볍게 적어 보세요.</small></p></div><button type="button" className="mrc-empty-add" onClick={addTask}><Plus size={14}/>할 일 추가</button></div>:<><WorkspaceDataEmpty>등록된 할 일이 없습니다.</WorkspaceDataEmpty></>
      ) : <>
      <div className={modern?"mrc-task-progress":"task-progress"}><span>{tasks.length}개 중 {completedCount}개 완료</span><strong>{completionRate}%</strong><label className={modern?"mrc-completed-filter":"task-completed-filter"}><input type="checkbox" checked={hideCompleted} onChange={event=>setHideCompleted(event.target.checked)} aria-label="완료 항목 숨기기"/>{modern?"완료 숨김":"완료 항목 숨기기"}</label></div>
      <div className={modern?"mrc-track":"progress-track"} aria-hidden="true"><span style={{ width: `${completionRate}%` }} /></div>
      <ul className={modern?"mrc-task-list":"task-list"} tabIndex={modern?0:undefined} aria-label={modern?"오늘의 보건업무 목록":undefined}>
        {visibleTasks.map((task) => (
          <li className={task.completed ? "is-complete" : ""} key={task.id}>
            <button
              className={modern?"mrc-task-check":"task-check"}
              type="button"
              role="checkbox"
              aria-label={`${task.title} ${task.completed ? "완료 해제" : "완료 처리"}`}
              aria-checked={task.completed}
              disabled={pendingTaskId !== null}
              onClick={() => void setTaskCompleted(task.id, !task.completed)}
            >
              {task.completed && <Check size={13} strokeWidth={3} />}
            </button>
            <button
              type="button"
              className={modern?"mrc-task-title":"task-title task-title-action"}
              title={task.title}
              aria-label={`${task.title} 상세보기`}
              onClick={() => void openTodayTask(openBogunonTask, task.id, now)}
            >
              {task.title}
            </button>
            <span className={`${modern?"mrc-task-meta":"task-row-meta"} ${task.completed ? "is-complete" : task.todayReason === "dueToday" ? "is-due" : "is-scheduled"}`}>
              {task.completed ? "완료" : timingLabel[task.todayReason]}
            </span>
          </li>
        ))}
      </ul>
      {taskMutationError !== null && <p className="task-mutation-error" role="status">{taskMutationError}</p>}
      </>}
    </Panel>
  );
}
