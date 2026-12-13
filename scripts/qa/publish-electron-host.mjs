import {readFile,readdir} from 'node:fs/promises';
const repo=process.env.GITHUB_REPOSITORY,branch=process.env.GITHUB_REF_NAME,source=process.env.GITHUB_SHA,token=process.env.GH_TOKEN;
if(!token||branch!=='fix/beta18-stabilization')throw Error('Unexpected evidence target');
const plans=[{"dir":"artifacts/electron-host-previous","source":"679783f1705b0e327a59595dc68dce0dcf550589","run":49090599476,"label":"7 C01 cases PASS; original module-group precondition failure retained"},{"dir":"artifacts/electron-host-final","source":"9d5a1c2c17908bc70f8cc072db11c5fa26c03d77","run":49091091484,"label":"remaining five-module guard scenario PASS"}],base='docs/qa/beta18-stabilization-02',productSource='28fde9bce0771d1032ae6a3f2e0c448e0c030971';
async function api(path,body){const r=await fetch('https://api.github.com/repos/'+repo+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('Evidence API '+r.status);return r.json();}
const json=async(p,n)=>JSON.parse(await readFile(p.dir+'/'+n,'utf8'));
const proofs=await Promise.all(plans.map(p=>json(p,'CURRENT-MODULE-PROVENANCE.json')));
for(let i=0;i<plans.length;i++)if(proofs[i].source!==plans[i].source||!proofs[i].mode.includes('NOT baseline ASAR JS'))throw Error('Current-source provenance mismatch');
if(JSON.stringify(proofs[0].sources)!==JSON.stringify(proofs[1].sources)||JSON.stringify(proofs[0].emitted)!==JSON.stringify(proofs[1].emitted))throw Error('Reused product/compiled module bytes changed');
function specs(suites){return suites.flatMap(s=>[...(s.specs??[]),...specs(s.suites??[])]);}
const previous=specs((await json(plans[0],'RESULTS.json')).suites),current=specs((await json(plans[1],'RESULTS.json')).suites);
const passed=s=>s.tests.every(t=>t.results.at(-1)?.status==='passed');
const reused=previous.filter(s=>s.title.startsWith('C01')&&!s.title.includes('primary official/'));
if(reused.length!==7||!reused.every(passed)||current.length!==1||!current.every(passed))throw Error('Unexpected focused case results');
if(!(await json(plans[0],'C01-NATIVE-HOST-QUIT.json')).normalAppQuit)throw Error('Normal native Host quit did not pass');
const modules=await json(plans[1],'C01-MODULE-GUARDS.json');
if(modules.length!==5||modules.some(r=>r.dirtyExit!=='PASS'))throw Error('Module guards incomplete');
for(const p of plans)if((await json(p,'PROCESS-CLEANUP.json')).remaining.length)throw Error('Owned QA processes remain');
const head=await api('/git/ref/heads/'+branch);if(head.object.sha!==source)throw Error('Branch advanced; artifact retained');
const parent=await api('/git/commits/'+source),tree=[];
for(const p of plans){
 const names=[];
 for(const name of await readdir(p.dir)){if(!/^[\w-]+\.(?:png|json|txt)$/.test(name))continue;
  const original=await readFile(p.dir+'/'+name),normalized=original.toString('utf8').replace(/\r\n/g,'\n').replace(/[ \t]+$/gm,'').trimEnd();
  const bytes=name.endsWith('.png')?original:Buffer.from(normalized?normalized+'\n':'');
  const blob=await api('/git/blobs',{encoding:'base64',content:bytes.toString('base64')});tree.push({path:base+'/'+p.source+'/'+name,mode:'100644',type:'blob',sha:blob.sha});names.push(name);
 }
 const content='# C01 — '+p.label+'\n\nSource: '+p.source+' / [Windows run '+p.run+'](https://github.com/'+repo+'/actions/runs/'+p.run+').\n\nActual development Electron / current product modules / synthetic data. Full production Main, transparent Palette, real AI and NSIS updates are NOT RUN. PNG bytes preserved; JSON/TXT whitespace normalized only in Git. Original Artifact retains exact bytes.\n\n[통합 보고서](../../BETA18-STABILIZATION-02.md) · [통합 갤러리](../README.md)\n\n'+names.filter(n=>n.endsWith('.png')).map(n=>'## '+n+'\n\n!['+n+']('+n+')\n').join('\n')+'\n## 검사 기록\n\n'+names.filter(n=>!n.endsWith('.png')).map(n=>'- ['+n+']('+n+')').join('\n')+'\n';
 tree.push({path:base+'/'+p.source+'/README.md',mode:'100644',type:'blob',content});
}
const reuse={productSource,previousSource:plans[0].source,remainingSource:plans[1].source,sourceHashesMatch:true,emittedHashesMatch:true,reusedPassCases:reused.map(s=>s.title),remainingPassCase:current[0].title,scope:'Seven passed cases reused; original suite failure retained. Remaining module group retested. Not a single eight-pass run.',productionMainExecuted:false};
tree.push({path:base+'/SOURCE-REUSE.json',mode:'100644',type:'blob',content:JSON.stringify(reuse,null,2)+'\n'});
tree.push({path:base+'/README.md',mode:'100644',type:'blob',content:'# BETA18-STABILIZATION-02 — 통합 Electron 증거\n\n제품 Source: '+productSource+'. 합성 자료 / 실제 개발 Electron BrowserWindow / 수정 제품 모듈·Main coordinator·두 Preload·IPC. 전체 production Main 및 실제 NSIS 업데이트와 구분합니다.\n\n[통합 보고서](../BETA18-STABILIZATION-02.md) · [Source 및 emit 해시 동일성](SOURCE-REUSE.json)\n\n'+plans.map(p=>'- ['+p.label+']('+p.source+'/README.md)').join('\n')+'\n\n앞선 suite의 7 PASS만 재사용하고 마지막 프로젝트 생성 전제 오류는 FAIL로 보존했습니다. 미완료 모듈 묶음은 수정 후 별도 PASS했습니다. 세션·저장 형식·운영 계정 자료는 포함하지 않습니다.\n'});
const t=await api('/git/trees',{base_tree:parent.tree.sha,tree}),c=await api('/git/commits',{message:'docs(qa): preserve verified C01 sources, native exit and module guard gallery',tree:t.sha,parents:[source]});
const fresh=await api('/git/ref/heads/'+branch);if(fresh.object.sha!==source)throw Error('Branch advanced; no ref change');
const r=await fetch('https://api.github.com/repos/'+repo+'/git/refs/heads/'+branch,{method:'PATCH',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:JSON.stringify({sha:c.sha,force:false})});if(!r.ok)throw Error('Evidence push failed');console.log(JSON.stringify({source,evidenceHead:c.sha,files:tree.length,reusedPass:7,remainingPass:1}));
