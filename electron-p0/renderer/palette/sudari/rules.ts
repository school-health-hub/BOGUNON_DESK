import type { LocalTask } from '../../../local-tasks.js';
export type SudariProjection={readonly calendarEvents:readonly {id:string;targetDate:string;taskId?:string;completionKey?:string;completed?:boolean}[];readonly ddayItems:readonly {id:string;targetDate:string;source:'task'|'event'}[]};

export type SudariPose = 'idle' | 'greeting' | 'reminder' | 'urgent' | 'focus' | 'success' | 'all-done' | 'goodbye' | 'update';
export type SudariNotice = { pose: SudariPose; text: string; seconds: number; keys: string[]; priority: number };
export type SudariSnapshot = { today: ReadonlyMap<string, boolean> };

export function koreaTime(now: Date) {
  const wall = new Date(now.getTime() + 9 * 3600000);
  const day = wall.toISOString().slice(0, 10);
  const hour = wall.getUTCHours();
  const tomorrow = new Date(wall.getTime() + 86400000).toISOString().slice(0, 10);
  return { day, hour, tomorrow, midnight: Date.parse(tomorrow + 'T00:00:00+09:00') };
}

export function planSudari(now: Date, tasks: readonly LocalTask[], data: SudariProjection, previous?: SudariSnapshot, version?: string) {
  const { day, hour, tomorrow } = koreaTime(now);
  const notices: SudariNotice[] = [];
  const add = (pose: SudariPose, text: string, seconds: number, priority: number, keys: string[]) => {
    if (keys.length) notices.push({ pose, text, seconds, priority, keys });
  };
  const today = new Map<string, boolean>();
  const urgent: string[] = [], overdue: string[] = [], due: string[] = [], soon: string[] = [];
  const marked = new Map(data.ddayItems.filter(item => item.source === 'task').map(item => [item.id, item.targetDate]));
  for (const task of tasks) {
    const deadline = task.dueDate ?? marked.get(task.id);
    if (task.scheduledDate === day || deadline === day || task.completedOn === day) today.set(task.id, task.completed);
    if (task.completed) continue;
    if (task.details?.urgent || (deadline === day && task.priority === 'high')) urgent.push(`urgent:${task.id}:${deadline ?? day}`);
    else if (deadline && deadline < day) overdue.push(`overdue:${task.id}:${deadline}`);
    else if (deadline === day) due.push(`due:${task.id}:${deadline}`);
    else if (deadline === tomorrow) soon.push(`soon:${task.id}:${deadline}`);
  }
  for (const item of data.calendarEvents) {
    if (item.targetDate === day && !item.taskId) today.set(item.completionKey ?? item.id, item.completed === true);
  }
  for (const item of data.ddayItems) {
    if (item.source === 'event' && item.targetDate === tomorrow) soon.push(`soon:${item.id}:${item.targetDate}`);
  }

  const pending = [...today.values()].filter(completed => !completed).length;
  const completed = [...today].filter(([id, done]) => done && previous?.today.get(id) === false);
  add('urgent', `선생님! 긴급 업무가 ${urgent.length}건 있어요.`, 12, 100, urgent);
  add('urgent', `기한을 넘긴 업무가 ${overdue.length}건 있어요.`, 12, 95, overdue);
  add('reminder', `선생님! 오늘 마감인 업무가 ${due.length}건 있어요.`, 6, 90, due);
  add('reminder', '마감이 다가오는 업무를 확인해 주세요.', 6, 75, soon);
  if (completed.length) {
    add(pending ? 'success' : 'all-done', pending ? '하나 더 완료했어요! 잘하셨어요.' : '오늘의 업무를 모두 완료했어요!',
      pending ? 3 : 5, 70, completed.map(([id]) => `completed:${id}:${day}`));
  }
  if (hour >= 7 && hour < 12) add('greeting', '선생님, 좋은 아침이에요! 오늘도 함께 시작해요.', 6, 65, [`greeting:${day}`]);
  if (pending && hour >= 7 && hour < 17) add('reminder', `선생님, 오늘 처리할 업무가 ${pending}건 있어요.`, 6, 60, [`briefing:${day}`]);
  if (hour >= 9 && hour < 17) {
    const focused = tasks.filter(task => !task.completed && task.scheduledDate === day && task.priority === 'high' && !task.details?.urgent && task.dueDate !== day);
    if (focused.length) add('focus', '오늘의 중요 업무에 집중할 시간이에요.', 6, 55, [`focus:${day}`]);
  }
  if (hour >= 17 && hour < 21) add('goodbye', '선생님, 오늘도 수고 많으셨어요.', 6, 50, [`goodbye:${day}`]);
  if (version) add('update', 'BOGUNON DESK의 새 버전이 나왔어요!', 6, 45, [`update:${version}`]);
  return { today, notices } satisfies SudariSnapshot & { notices: SudariNotice[] };
}
