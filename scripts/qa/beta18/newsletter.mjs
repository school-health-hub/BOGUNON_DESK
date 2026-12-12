import {chromium,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const out='artifacts/beta18';await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'}),p=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{
 const roles=['a4','cover','topic-1','topic-2','topic-3','topic-4','topic-5','topic-6'];
 const image=(role,version=1)=>{const c=document.createElement('canvas');c.width=role==='a4'?565:400;c.height=role==='a4'?800:400;const x=c.getContext('2d');x.fillStyle='#fff6ef';x.fillRect(0,0,c.width,c.height);x.fillStyle=version===1?'#b85f7c':'#507f79';x.fillRect(20,20,c.width-40,100);x.fillStyle='white';x.font='24px sans-serif';x.fillText('SYNTHETIC QA',34,62);x.fillText(role.toUpperCase()+' / V'+version,34,99);x.fillStyle='#5e4550';x.font='20px sans-serif';x.fillText('Original image / no personal data',24,170);return c.toDataURL('image/png').split(',')[1];};
 let revision=1;const id='finished-00000000-0000-4000-8000-000000000000';
 const project={kind:'finished-images-v1',id,month:'2026-12',revision,pages:Object.fromEntries(roles.map(role=>[role,[{revision:1,sha256:'a'.repeat(64),bytes:4096,width:role==='a4'?565:400,height:role==='a4'?800:400,createdAt:'2026-12-12T01:00:00Z'}]]))};
 const images=Object.fromEntries(roles.map(role=>[role,image(role)])),history={};for(const role of roles)history[role]=[images[role]];
 const snapshot=()=>({project:structuredClone(project),head:String(++revision).padStart(64,'0'),images:{...images}});
 window.beta18Calls=[];
 window.electronWork={newsletter:{projects:{list:async()=>({ok:true,data:[]})},finished:{call:async r=>{
 window.beta18Calls.push(r.action);
 if(r.action==='list')return {ok:true,data:[{id,month:'2026-12'}]};
 if(r.action==='load'||r.action==='save')return {ok:true,data:snapshot()};
 if(r.action==='view')return {ok:true,data:{bytesBase64:history[r.page][r.revision-1]}};
 if(r.action==='approve'){project.pages[r.page].at(-1).approvedAt='2026-12-12T02:00:00Z';return {ok:true,data:snapshot()};}
 if(r.action==='import'){for(const f of r.files){const old=project.pages[f.page].at(-1);project.pages[f.page].push({...old,revision:old.revision+1,sha256:'b'.repeat(64),approvedAt:undefined});images[f.page]=f.bytesBase64;history[f.page].push(f.bytesBase64);}return {ok:true,data:snapshot()};}
 if(r.action==='export')return {ok:true,data:{saved:true}};
 throw Error('Unexpected synthetic request');
 }}}};
 window.beta18Replacement=()=>image('a4',2);
});
try{
 await p.goto('http://127.0.0.1:5182/scripts/qa/beta18/');await p.evaluate(()=>document.fonts.ready);
 const snap=async name=>{await p.screenshot({path:out+'/'+name+'.png',fullPage:true});};
 await snap('04-newsletter-choice');
 await p.getByRole('button',{name:'AI 완성 이미지로 제작',exact:true}).click();
 await p.getByLabel('저장한 완성 이미지 프로젝트').selectOption('finished-00000000-0000-4000-8000-000000000000');
 await p.getByRole('button',{name:'프로젝트 불러오기',exact:true}).click();await p.locator('.finished-page-grid img').first().waitFor();
 await snap('05-finished-eight-pages');
 const replacement=await p.evaluate(()=>window.beta18Replacement());
 await p.getByLabel('완성 이미지 PNG 선택').setInputFiles({name:'synthetic-a4-replacement.png',mimeType:'image/png',buffer:Buffer.from(replacement,'base64')});
 await p.getByRole('checkbox').check();await p.getByRole('button',{name:'확인한 페이지 등록·저장',exact:true}).click();
 await expect(p.getByRole('status')).toContainText('새 버전');
 await p.getByLabel('비교할 이전 버전').selectOption('1');await p.getByAltText('A4 보건소식지 이전 원본').waitFor();
 await snap('06-replacement-comparison');
 await p.getByRole('button',{name:'현재 페이지 승인',exact:true}).click();await expect(p.getByRole('status')).toContainText('승인 상태');
 await p.getByRole('button',{name:'A4 PNG 출력',exact:true}).click();await expect(p.getByRole('status')).toContainText('출력 파일을 저장');
 await snap('07-approved-output');
 await p.getByRole('button',{name:'템플릿에서 직접 편집',exact:true}).click();await p.getByRole('button',{name:'새 소식지 작성',exact:true}).click();await p.getByRole('button',{name:'새 소식지 만들기',exact:true}).click();await p.getByRole('heading',{name:'출력 전 확인',exact:true}).waitFor();
 await snap('08-existing-scene');
 if(errors.length)throw Error(JSON.stringify(errors));
 await writeFile(out+'/RENDERER.json',JSON.stringify({source:process.env.GITHUB_SHA,scope:'Integrated product React components; Chrome on Windows runner; synthetic preload and in-memory sample images. NOT native Electron/Windows picker/AI/server/export-file verification.',checks:['SUDARI notice/menu/preferences','Finished workflow chooser/eight-page view','Replacement/comparison/approval/output UI','Existing Scene editor access'],pageErrors:errors},null,2));
}finally{await browser.close();}
