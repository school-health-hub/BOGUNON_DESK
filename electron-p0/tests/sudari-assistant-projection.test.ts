import {it,expect} from 'vitest';
import {assistantProjection,assistantNotice} from '../assistant-projection';
import {planSudari} from '../renderer/palette/sudari/rules';
import {emptyLocalTasks,type LocalTaskDocument} from '../local-tasks';
import {emptyEvents,type EventDocument} from '../local-events';
const now=new Date('2026-12-14T02:00:00Z'),id='11111111-1111-4111-8111-111111111111';
const tasks:LocalTaskDocument={...emptyLocalTasks(),tasks:[{id,title:'합성 일정',scheduledDate:'2026-12-14',dueDate:null,completed:false,priority:'normal',category:'보고',dday:true}]};
it('reuses existing D-Day fallback projection and preserves originals',()=>{const before=JSON.stringify(tasks),p=assistantProjection(tasks,emptyEvents(),now);expect(p.ddayItems).toMatchObject([{id,targetDate:'2026-12-14',source:'task'}]);expect(planSudari(now,tasks.tasks,p).notices.some(n=>n.text.includes('오늘 마감인 업무가 1건'))).toBe(true);expect(JSON.stringify(tasks)).toBe(before);});
it('uses the existing Calendar day projection without document titles in a generated notice',()=>{const e:EventDocument={...emptyEvents(),events:[{id,title:'PRIVATE_LOCAL_TITLE',startDate:'2026-12-14',endDate:'2026-12-14',startTime:null,endTime:null,allDay:true,description:'PRIVATE_CONTENT',location:'PRIVATE_LOCATION',category:'교육',createdAt:'2026-12-14T00:00:00Z',updatedAt:'2026-12-14T00:00:00Z'}]};const p=assistantProjection(emptyLocalTasks(),e,now);expect(p.calendarEvents).toHaveLength(1);const notices=planSudari(now,[],p).notices;expect(notices.some(n=>n.text.includes('오늘 처리할 업무가 1건'))).toBe(true);expect(JSON.stringify(notices)).not.toMatch(/PRIVATE_/);});
it('respects existing completion keys and excludes completed D-Day work',()=>{const completed={...tasks,tasks:tasks.tasks.map(t=>({...t,completed:true}))};expect(assistantProjection(completed,emptyEvents(),now).ddayItems).toHaveLength(0);});

it('Main summary is only fixed text and count from existing rules',()=>{const n=assistantNotice(tasks,emptyEvents(),now);expect(n.count).toBe(1);expect(n.text).toContain('오늘 마감');expect(n.text).not.toContain('합성 일정');expect(Object.keys(n).sort()).toEqual(['count','text']);});
