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
const checks=[];
async function capture(name){await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:out+'/'+name+'.png',fullPage:false});}
async function checkWorkspace(){
 const box=await p.locator('.finished-newsletter').boundingBox(),view=p.viewportSize();
 if(!box||box.x<0||box.x+box.width>view.width+1||box.y+box.height>view.height+2)throw Error('Finished workspace exceeds viewport '+JSON.stringify({box,view}));
 const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);if(overflow)throw Error('Horizontal page overflow');
 for(const name of ['프로젝트 저장','A4 PNG 출력','카드뉴스 PDF 출력']){
  const b=await p.getByRole('button',{name,exact:true}).boundingBox();if(!b||b.y+b.height>view.height+1)throw Error('Action outside viewport '+name);
 }
 const clipped=await p.locator('.finished-page-grid button').evaluateAll(buttons=>buttons.some(button=>{const box=button.getBoundingClientRect();return [...button.querySelectorAll('strong,span')].some(text=>text.getBoundingClientRect().bottom>box.bottom-2);}));
 if(clipped)throw Error('Page status or title clipped outside thumbnail card');
 const ratio=await p.getByAltText('A4 보건소식지 현재 원본').evaluate(img=>({fit:getComputedStyle(img).objectFit,natural:img.naturalWidth/img.naturalHeight}));if(ratio.fit!=='contain'||Math.abs(ratio.natural-565/800)>.001)throw Error('Original image ratio changed');
 checks.push({viewport:view,workspace:box,outputAccessible:true,originalFit:ratio.fit});
}
try{
 for(const width of [1280,900]){
  await p.setViewportSize({width,height:width===900?680:800});
  await p.goto('http://127.0.0.1:5182/scripts/qa/beta18/');await p.getByRole('heading',{name:'어떤 방식으로 제작할까요?'}).waitFor();
  await capture('N01-method-cards-'+width);
  await p.getByRole('button',{name:'AI 완성 이미지로 제작',exact:true}).click();
  await p.getByLabel('저장한 완성 이미지 프로젝트').selectOption('finished-00000000-0000-4000-8000-000000000000');
  await p.getByRole('button',{name:'프로젝트 불러오기',exact:true}).click();await p.locator('.finished-page-grid img').first().waitFor();
  await checkWorkspace();await capture('N02-compact-manager-'+width);
  await expect(p.getByRole('button',{name:'A4 PNG 출력',exact:true})).toBeDisabled();
  const replacement=await p.evaluate(()=>window.beta18Replacement());
  await p.getByLabel('완성 이미지 PNG 선택').setInputFiles({name:'synthetic-a4-replacement.png',mimeType:'image/png',buffer:Buffer.from(replacement,'base64')});
  await expect(p.getByRole('button',{name:'템플릿에서 직접 편집',exact:true})).toBeDisabled();
  await p.getByRole('checkbox').check();await p.getByRole('button',{name:'확인한 페이지 등록·저장',exact:true}).click();await expect(p.getByRole('status')).toContainText('새 버전');
  await p.getByLabel('비교할 이전 버전').selectOption('1');await p.getByAltText('A4 보건소식지 이전 원본').waitFor();await checkWorkspace();await capture('N03-version-comparison-'+width);
  await p.getByRole('button',{name:'원본 크게 보기',exact:true}).click();await p.getByAltText('완성 이미지 원본 확대').waitFor();
  await p.getByRole('button',{name:'A4 보건소식지 원본 확인 닫기',exact:true}).click();
  await p.getByRole('button',{name:'현재 페이지 승인',exact:true}).click();await expect(p.getByRole('status')).toContainText('승인 상태');
  await p.getByRole('button',{name:'A4 PNG 출력',exact:true}).click();await expect(p.getByRole('status')).toContainText('출력 파일을 저장');
  await checkWorkspace();await capture('N04-approval-output-'+width);
 }
 if(errors.length)throw Error(JSON.stringify(errors));
 await writeFile(out+'/RENDERER.json',JSON.stringify({source:process.env.GITHUB_SHA,scope:'Changed product React UI; Windows runner Chrome; synthetic preload, images and output response. Native picker/AI/Electron/real output NOT RUN.',checks,pageErrors:errors},null,2));
}finally{await browser.close();}
