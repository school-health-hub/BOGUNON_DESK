import {readFile,readdir} from 'node:fs/promises';
const repo=process.env.GITHUB_REPOSITORY,branch=process.env.GITHUB_REF_NAME,source=process.env.GITHUB_SHA,token=process.env.GH_TOKEN;
if(!token||branch!=='integration/beta18-sudari-newsletter')throw Error('Unexpected evidence target');
async function api(path,body){const r=await fetch('https://api.github.com/repos/'+repo+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('Evidence API '+r.status);return r.json();}
const head=await api('/git/ref/heads/'+branch);if(head.object.sha!==source)throw Error('Branch advanced; artifact retained');
const parent=await api('/git/commits/'+source),prefix='docs/qa/beta18-integration/'+source,tree=[],names=[];
for(const name of await readdir('artifacts/beta18')){if(!/^[\w-]+\.(?:png|json|txt)$/.test(name))continue;const bytes=await readFile('artifacts/beta18/'+name);const blob=await api('/git/blobs',{encoding:'base64',content:bytes.toString('base64')});tree.push({path:prefix+'/'+name,mode:'100644',type:'blob',sha:blob.sha});names.push(name);}
const files=names.filter(n=>n.endsWith('.png'));
const content='# beta.18 SUDARI + NEWSLETTER 통합 제품 Renderer\n\nSource: '+source+'\n\n실제 통합 제품 React / Windows runner Chrome / 합성 Preload·업무·이미지. 실제 Electron OS 창·파일 선택·AI 호출·Windows 설치 검증이 아닙니다. 출력 UI와 실제 출력 bytes 검사는 분리하며 Main 저장소 테스트와 번들 import 검사 근거를 함께 확인합니다. 사용자 시각 승인 전 패키징 HOLD.\n\n[통합 보고서](../../BETA18-SUDARI-NEWSLETTER-INTEGRATION-01.md)\n\n'+files.map(n=>'## '+n+'\n\n!['+n+']('+n+')\n').join('\n')+'\n## 검사 원문\n\n'+names.filter(n=>!n.endsWith('.png')).map(n=>'- ['+n+']('+n+')').join('\n');
tree.push({path:prefix+'/README.md',mode:'100644',type:'blob',content});
const t=await api('/git/trees',{base_tree:parent.tree.sha,tree}),c=await api('/git/commits',{message:'docs(qa): preserve beta18 integrated product Renderer and scoped evidence',tree:t.sha,parents:[source]});
const fresh=await api('/git/ref/heads/'+branch);if(fresh.object.sha!==source)throw Error('Branch advanced; no ref change');
const r=await fetch('https://api.github.com/repos/'+repo+'/git/refs/heads/'+branch,{method:'PATCH',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:JSON.stringify({sha:c.sha,force:false})});if(!r.ok)throw Error('Evidence push failed');console.log(JSON.stringify({source,evidenceHead:c.sha,files:tree.length}));
