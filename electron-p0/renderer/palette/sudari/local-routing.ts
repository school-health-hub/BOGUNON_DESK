import type {SkillId} from '../../../skill-protocol';
export type LocalRoute={kind:'skill';id:SkillId}|{kind:'calendar'|'tasks'|'writing'|'official'|'clarify'|'unsupported'};
/** A finite local navigation classifier, never a prompt or data extraction contract. */
export function findLocalWork(input:string):LocalRoute{
 const text=input.normalize('NFKC').trim().replace(/\s+/g,' ');
 if(!text||text.length>1000)return {kind:'clarify'};
 if(/이미지|사진|첨부|이음|구매|생활기록|학생.{0,8}(분석|기록)|실행|설치|삭제|전송|발송/.test(text))return {kind:'unsupported'};
 if(/하지\s*마|말아|말고|아니|않아|않고/.test(text))return {kind:'clarify'};
 const matches:LocalRoute[]=[];
 if(/(할 ?일|업무).{0,8}(등록|추가|만들)|등록.{0,8}(할 ?일|업무)/.test(text))matches.push({kind:'skill',id:'sudari.task-draft'});
 if(/가정통신문|안내문/.test(text))matches.push({kind:'skill',id:'sudari.family-letter'});
 else if(/기안문/.test(text))matches.push({kind:'skill',id:'sudari.official-draft'});
 else if(/글쓰기|문장.{0,6}(다듬|정리)|문구.{0,6}(다듬|정리)|문서.{0,6}(작성|초안)/.test(text))matches.push({kind:'skill',id:'sudari.write'});
 if(/공문/.test(text)&&!/기안문/.test(text))matches.push({kind:'official'});
 if(/일정|캘린더/.test(text))matches.push({kind:'calendar'});
 if(/오늘.{0,10}(할 ?일|업무)|오늘.{0,4}뭐/.test(text)&&!matches.some(m=>m.kind==='skill'&&m.id==='sudari.task-draft'))matches.push({kind:'skill',id:'sudari.today'});
 else if(/(할 ?일|업무).{0,8}(조회|목록|보여)/.test(text)&&!matches.length)matches.push({kind:'tasks'});
 if(matches.length===1)return matches[0];
 return {kind:'clarify'};
}
