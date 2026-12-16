import {expect,it} from 'vitest'
import {reviewDate,suggest} from './dateReview'
import {taskGroup} from '../../electron-p0/renderer/local-tasks/selectors'
const today='2026-12-23'
it('never repairs OCR',()=>{
 const result=reviewDate('2006.12.23.(수)',today)
 expect(result.date).toBe('2006-12-23')
 expect(result.warnings).toEqual(['요일 불일치','연도 확인'])
 expect(reviewDate('2026.12.23.(수)',today).warnings).toEqual([])
 expect(reviewDate('2028-02-29',today).date).toBe('2028-02-29')
 for(const v of ['2026-02-29','2026-04-31','12.23','내일','2026-12-23~2026-12-24','시행일 2026-12-22 제출 2026-12-23'])expect(reviewDate(v,today).date).toBeNull()
 for(const n of [-367,-366,730,731])expect(reviewDate(new Date(Date.parse(today)+86400000*n).toISOString().slice(0,10),today).warnings.length).toBe(Number(n < -366||n>730))
})
it('suggestions',()=>{
 expect(['명단 제출','보고회 참석','연수 참석 후 결과 제출','검토'].map(suggest)).toEqual(['task','event','',''])
})
it('group precedence',()=>{
 const group=(dueDate:string,scheduledDate='2026-12-01')=>taskGroup({dueDate,scheduledDate,completed:false},today)
 expect(group('2026-12-22',today)).toBe('overdue')
 expect(group('2026-12-30',today)).toBe('today')
 expect(group('2026-12-30')).toBe('upcoming')
 expect(group('2026-12-31')).toBeNull()
})
import {prepare,snapshot} from '../../electron-p0/renderer/official-document/summaryTasks'
import {validateLocalTasks} from '../../electron-p0/local-tasks'
import {validateEventDraft} from '../../electron-p0/local-events'
import {localTaskWorkspace} from '../../electron-p0/renderer/local-tasks/selectors'
it('requires confirmation and keeps corrected dates separate from excerpts and notes',()=>{
 const row=prepare({id:'11111111-1111-4111-8111-111111111111',title:'자료 제출',selected:true,date:today,due:'2006-12-23',deadlineText:'2006.12.23.(수)',evidence:'2006.12.23.(수)',category:'보고',priority:'normal',content:'메모 2006 유지'})
 expect(()=>snapshot(row,today)).toThrow()
 expect(()=>snapshot({...row,confirmed:true,due:''},today)).toThrow()
 const item=snapshot({...row,confirmed:true,due:today},today)
 const persisted=validateLocalTasks(JSON.parse(JSON.stringify({version:1,revision:1,tasks:[item.value]})))
 expect(persisted.tasks[0]).toMatchObject({dueDate:today,details:{content:'마감일 '+today+'\n메모 2006 유지',evidence:'원문 발췌·오인식 가능: 2006.12.23.(수)'}})
 const now=new Date(2026,11,23,12)
 const view=localTaskWorkspace(persisted,now)
 expect(view.calendarEvents).toHaveLength(1)
 expect(view.summary.incompleteTaskCount).toBe(1)
 const edited={...persisted.tasks[0],title:'수정',dueDate:'2026-12-25'}
 expect(localTaskWorkspace({...persisted,tasks:[edited]},now).calendarEvents).toContainEqual(expect.objectContaining({targetDate:edited.dueDate,title:expect.stringContaining('수정')}))
 expect(localTaskWorkspace({...persisted,tasks:[]},now).calendarEvents).toEqual([])
 const event=snapshot({...row,confirmed:true,target:'event',eventDate:today},today)
 expect(validateEventDraft(JSON.parse(JSON.stringify(event.value)))).toMatchObject({startDate:today,endDate:today,description:expect.stringContaining('일정일 '+today+'\n메모 2006 유지')})
})
