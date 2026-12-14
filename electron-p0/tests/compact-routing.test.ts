import {it,expect} from 'vitest';
import {findLocalWork} from '../renderer/palette/sudari/local-routing';
import {placeCompactSudariPanel} from '../renderer/palette/sudari/placement';
it.each([
 ['오늘 할 일 뭐 있어?','skill','sudari.today'],['오늘 일정 알려줘.','calendar',null],['기안문 작성해 줘.','skill','sudari.official-draft'],['감염병 예방 가정통신문 써 줘.','skill','sudari.family-letter'],['공문 정리하고 싶어.','official',null],['할 일 등록해 줘.','skill','sudari.task-draft'],['오늘 업무 보여줘','skill','sudari.today'],['문장 다듬기','skill','sudari.write'],['할 일 목록 보여줘','tasks',null],['문서 초안','skill','sudari.write'],['안내문 작성','skill','sudari.family-letter'],
 ['오늘 업무와 기안문 작성','clarify',null],['일정과 공문 정리','clarify',null],['할 일 등록하지 마','clarify',null],['기안문 말고 안내문','clarify',null],['','clarify',null],['우주여행 예약','clarify',null],['사진 분석','unsupported',null],['이음오피스 설치','unsupported',null],['가정통신문 발송','unsupported',null],['학생 기록 분석','unsupported',null],['a'.repeat(1001),'clarify',null]
])('%s routes locally without executing anything',(text,kind,id)=>{const result=findLocalWork(text);expect(result.kind).toBe(kind);if(id)expect(result).toMatchObject({id});});
for(const view of [{width:900,height:680},{width:1280,height:800},{width:640,height:480},{width:450,height:340}])it(`compact boundary ${JSON.stringify(view)}`,()=>{
 const dock={x:0,y:view.height-40,width:view.width,height:40};
 for(const x of [0,view.width-150])for(const y of [0,view.height-200]){const p=placeCompactSudariPanel(view,{x,y,width:150,height:160},[dock])!;expect(p).not.toBeNull();expect(p.x).toBeGreaterThanOrEqual(8);expect(p.y).toBeGreaterThanOrEqual(8);expect(p.x+p.width).toBeLessThanOrEqual(view.width-8);expect(p.y+p.height).toBeLessThanOrEqual(dock.y);}
});
