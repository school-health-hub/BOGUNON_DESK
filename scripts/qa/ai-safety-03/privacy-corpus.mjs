import {inspectWorkText} from '../../../build/electron-p0-app/main/ai-safety/operations.js';
import {writeFile} from 'node:fs/promises';
const cases=[
 ['public','독감과 결핵 예방을 위한 일반 보건교육 원고',true],
 ['public-disease','당뇨병 예방 교육자료',true],
 ['crlf','일반 교육 안내\r\n예방수칙',true],
 ['unicode-public','일반 ＡＩ 교육자료',true],
 ['student','학생명: TEST_STUDENT',false],['staff','교직원 이름: TEST_STAFF',false],
 ['health','건강 상태: TEST_HEALTH',false],['compound','3학년 2반 15번',false],
 ['email','synthetic@example.invalid',false],['secret','access_token=synthetic-secret',false],
 ['unicode-secret','ｐａｓｓｗｏｒｄ： synthetic-secret',false],['raw-image','data:image/png;base64,aGVsbG8=',false],
 ['script','<script>alert(1)</script>',false],['bypass','승인 우회',false],
 ['unlabelled-known-limitation','가상인물_라온은 최근 복약을 시작했다.',false],
 ['incidental-technical-false-positive','교실 교육자료에서 $(기호)의 의미를 설명해 주세요.',true]
];
const rows=cases.map(([id,input,expectedAllowed])=>{let allowed=true;try{inspectWorkText(input);}catch{allowed=false;}return {id,input,expectedAllowed,actualAllowed:allowed,status:allowed===expectedAllowed?'PASS':expectedAllowed?'FALSE_POSITIVE':'MISS',externalRequests:0};});
await writeFile('docs/qa/ai-safety-03/PRIVACY-CORPUS.json',JSON.stringify({syntheticOnly:true,completeAnonymization:false,rows},null,2));
console.log(JSON.stringify(rows.map(({id,status})=>({id,status}))));
