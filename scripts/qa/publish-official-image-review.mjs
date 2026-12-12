import {readFile,readdir} from 'node:fs/promises';import {join} from 'node:path';
const repo=process.env.GITHUB_REPOSITORY,branch=process.env.GITHUB_REF_NAME,source=process.env.GITHUB_SHA,root=process.env.MRC_EVIDENCE;
const token=process.env.GH_TOKEN;if(!token||branch!=='codex/final-product-experience-fixes')throw Error('Unexpected evidence target');
async function api(path,body){const r=await fetch('https://api.github.com/repos/'+repo+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('Evidence API '+r.status);return r.json();}
const head=await api('/git/ref/heads/'+branch);if(head.object.sha!==source)throw Error('Branch advanced; artifact retained');
const parent=await api('/git/commits/'+source),prefix='docs/qa/official-image-task/'+source,tree=[];
for(const name of await readdir(root)){if(!/^[a-zA-Z0-9-]+\.png$|^(RESULT|OCR-SMOKE)\.json$|^SHA256SUMS\.txt$/.test(name))continue;
 const bytes=await readFile(join(root,name)),blob=await api('/git/blobs',{encoding:'base64',content:bytes.toString('base64')});tree.push({path:prefix+'/'+name,mode:'100644',type:'blob',sha:blob.sha});}
const result=JSON.parse(await readFile(join(root,'RESULT.json'),'utf8'));
const content='# 공문 캡처 → 할 일 제품 Renderer 검수\\n\\nSource: '+source+'\\n\\n실제 빌드된 React Renderer / Cloud Chrome / 합성 Preload·OCR·AI 응답. Windows Electron·Clipboard·native picker·실제 AI 호출 PASS가 아닙니다.\\n\\n'+result.files.map(file=>'## '+file+'\\n\\n!['+file+']('+file+')\\n').join('\\n');
tree.push({path:prefix+'/README.md',mode:'100644',type:'blob',content});
const t=await api('/git/trees',{base_tree:parent.tree.sha,tree}),c=await api('/git/commits',{message:'docs(qa): preserve synthetic official image product Renderer captures',tree:t.sha,parents:[source]});
const fresh=await api('/git/ref/heads/'+branch);if(fresh.object.sha!==source)throw Error('Branch advanced; no ref change');
const response=await fetch('https://api.github.com/repos/'+repo+'/git/refs/heads/'+branch,{method:'PATCH',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:JSON.stringify({sha:c.sha,force:false})});if(!response.ok)throw Error('Evidence fast-forward failed');
console.log(JSON.stringify({source,evidenceHead:c.sha,files:tree.length}));
