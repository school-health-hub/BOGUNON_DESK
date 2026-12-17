import {readFileSync,writeFileSync} from 'node:fs';
const repo='school-health-hub/BOGUNON_DESK',id=468583871,tag='desktop-v2.0.0-beta.16';
const token=process.env.GH_TOKEN;if(!token)throw Error('TOKEN_MISSING');
async function api(path,method='GET',body,contentType='application/json'){
 const res=await fetch('https://api.github.com/repos/'+repo+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':contentType}:{})},body:body?JSON.stringify(body):undefined});
 if(!res.ok)throw Error('DRAFT_METADATA_HTTP_'+res.status);
 return res.status===204?null:res.json();
}
let d=await api('/releases/'+id);
if(d.draft!==true||d.prerelease!==true||d.target_commitish!=='0d3082963fa3914cfc605220a832f189cab0fbf4'||!['v2.0.0-beta.16',tag].includes(d.tag_name))throw Error('UNOWNED_RELEASE');
const expected=new Map([
 ['BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe','sha256:5d3faebebc3d99766d32a9c4c540607390917292827461a49200e75de0d4b26e'],
 ['BOGUNON-DESK-2.0.0-beta.16-win-x64.exe','sha256:1e98121f93670de4806dd29b05dc76c74e82db32f834b8e980e7dde8edd7ec0b']]);
for(const [name,digest] of expected)if(!d.assets.some(a=>a.name===name&&a.digest===digest))throw Error('STAGED_BINARY_CHANGED');
const notes=readFileSync('docs/release/beta16/RELEASE-NOTES.md','utf8');
await api('/releases/'+id,'PATCH',{tag_name:tag,name:'DRAFT — BOGUNON DESK beta.16 — 수동 다운로드 승인 대기',body:notes,draft:true,prerelease:true,make_latest:'false'});
for(const name of ['RELEASE-NOTES.md','INSTALL-KO.md','PUBLIC-RELEASE-PREPARATION.json']){
 const existing=d.assets.filter(a=>a.name===name);
 if(existing.length>1)throw Error('DUPLICATE_DOC');
 for(const a of existing)await api('/releases/assets/'+a.id,'DELETE');
 const bytes=readFileSync('docs/release/beta16/'+name);
 const res=await fetch('https://uploads.github.com/repos/'+repo+'/releases/'+id+'/assets?name='+encodeURIComponent(name),{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream',Accept:'application/vnd.github+json'},body:bytes});
 if(!res.ok)throw Error('DRAFT_DOC_UPLOAD_'+res.status);
}
d=await api('/releases/'+id);
if(!d.draft||d.published_at||d.tag_name!==tag)throw Error('DRAFT_PROTECTION_FAILED');
for(const [name,digest]of expected)if(!d.assets.some(a=>a.name===name&&a.digest===digest))throw Error('STAGED_BINARY_CHANGED');
const result={status:'DRAFT ONLY',id,tag:d.tag_name,url:d.html_url,draft:d.draft,prerelease:d.prerelease,published_at:d.published_at,assets:d.assets.map(a=>({name:a.name,size:a.size,digest:a.digest})),productRebuilt:false,qaRepeated:false};
writeFileSync(process.env.RUNNER_TEMP+'/PUBLIC-DRAFT-METADATA.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
