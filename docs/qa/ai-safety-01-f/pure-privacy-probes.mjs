// Read-only comparison of actual pure preparation functions; no Provider or account is used.
import {build} from 'esbuild';
import {writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const output='/workspace/scratch/ai-safety-01-f-probes';await mkdir(output,{recursive:true});
await build({entryPoints:['/workspace/scratch/ai-safety-01-f-a-source/electron-p0/main/common-ai-safety.ts'],outfile:output+'/a.mjs',bundle:true,platform:'node',format:'esm'});
await build({entryPoints:['electron-p0/main/ai-safety/privacy.ts'],outfile:output+'/b.mjs',bundle:true,platform:'node',format:'esm'});
let networkAttempts=0;globalThis.fetch=async()=>{networkAttempts++;throw Error('No network in pure comparison');};
const A=await import(pathToFileURL(output+'/a.mjs')),B=await import(pathToFileURL(output+'/b.mjs'));
const base='업무: 보건교육 자료 제출\n제출기한: 2026-12-20\n제출방법: 내부 시스템\n준비자료: 교육 자료';
const cases=[
 ['public-fields',base],
 ['free-prose','연수 안내 자료를 확인하세요.'],
 ['staff-marker-unlabelled','담당 교직원 TEST_STAFF_A 승인'],
 ['staff-label',base+'\n교직원 이름: TEST_STAFF_A'],
 ['student-label',base+'\n학생명: TEST_PERSON_A'],
 ['health-status-label',base+'\n건강 상태: TEST_HEALTH_A'],
 ['diagnosis-label',base+'\n진단명: TEST_DIAGNOSIS_A'],
 ['composite-labels',base+'\n학년: TEST_GRADE\n반: TEST_CLASS\n번호: TEST_NUMBER'],
 ['email-label',base+'\n이메일: teacher@example.invalid'],
 ['invalid-deadline',base.replace('2026-12-20','2026-02-30')],
 ['normalization-fullwidth-colon',base.replaceAll(':','：')],
 ['crlf-lines',base.replaceAll('\n','\r\n')],
 ['duplicate-task',base+'\n업무: 연수 결과 보고'],
 ['uninspectable-url',base+'\nhttps://invalid.example'],
];
const results=cases.map(([id,text])=>{
 const run=fn=>{try{const r=fn();const sent=r.prompt??r.candidate;return {accepted:true,retainsSyntheticIdentityMarker:/TEST_(STAFF|PERSON|HEALTH|DIAGNOSIS|GRADE|CLASS|NUMBER)/.test(sent),retainsInvalidDate:sent.includes('2026-02-30'),retainsUnknownLine:sent.includes('담당 교직원'),maskedFields:r.maskedFields??null};}catch(e){return {accepted:false,reason:e.safetyCode??e.failureCode??'rejected'};}};
 return {id,A:run(()=>A.prepareSafetyText(text)),B:run(()=>B.preparePrivateText({source:text,attachments:[]}))};
});
await writeFile('docs/qa/ai-safety-01-f/PRIVACY-PROBES.json',JSON.stringify({scope:'pure local preparation probes only; synthetic identifiers, no real persons/data; no Provider execution; not a rerun or aggregation of original QA suites',sourceA:'d8528c979f44d3af8cd3b29735a861ac8ff15dd8',sourceB:'c2bd1bc68468d2835b22730968eb3a53300654d1',networkAttempts,results},null,2));
