import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const out=resolve('docs/qa/workspace-ux-01');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
const workArea={width:1920,height:1040},iconSpace=25,available=Math.round(workArea.width*(100-iconSpace)/100);
const presets=[['compact',.4,'Compact'],['standard',.55,'Standard'],['wide',.75,'Wide'],['full',1,'Full Workspace']];
const measurements=[];
for(const [id,ratio,label] of presets){
  const width=Math.min(Math.round(workArea.width*ratio),available),x=workArea.width-width;
  const page=await browser.newPage({viewport:{width:workArea.width,height:workArea.height},deviceScaleFactor:1});
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;background:#e8edf1;font:16px Pretendard,Arial,sans-serif;color:#243246}.icons{position:absolute;inset:0 auto 0 0;width:25%;padding:36px;background:linear-gradient(135deg,#dce5e9,#edf1f3)}.icons b{color:#66737d}.board{position:absolute;right:0;top:0;width:${width}px;height:100%;padding:58px 24px 110px;background:transparent}.grid{height:100%;display:grid;grid-template-columns:repeat(12,1fr);grid-template-rows:repeat(10,1fr);gap:14px}.card{border:1px solid #e6d9df;border-radius:18px;background:#fffdf9;box-shadow:0 8px 22px #24324618;padding:18px;overflow:hidden}.clock{grid-column:4/7;grid-row:1/4}.summary{grid-column:7/13;grid-row:1/4}.calendar{grid-column:4/9;grid-row:4/12}.tasks{grid-column:9/13;grid-row:4/10}.tag{position:absolute;right:24px;top:16px;padding:8px 12px;border-radius:999px;background:#8a3f5b;color:white;font-weight:700}.dock{position:absolute;right:28px;bottom:18px;padding:14px 22px;border:1px solid #e6d9df;border-radius:20px;background:#fffdf9}.card h2{margin:0 0 12px;font-size:20px}.calendar div{display:grid;grid-template-columns:repeat(7,1fr);gap:7px}.calendar i{height:32px;border-radius:8px;background:#f7e9ed}.measure{position:absolute;left:${x}px;top:8px;border-top:3px solid #8a3f5b;width:${width}px;text-align:center;color:#8a3f5b;font-weight:700}
  </style><aside class="icons"><b>바탕화면 아이콘 보호 영역 · 25%</b></aside><div class="measure">${width} DIP (${Math.round(width/workArea.width*100)}%)</div><main class="board"><span class="tag">${label}</span><section class="grid"><article class="card clock"><h2>12:38</h2><p>12월 14일 월요일</p></article><article class="card summary"><h2>오늘의 보건실</h2><p>예정된 일정과 업무 요약</p></article><article class="card calendar"><h2>12월</h2><div>${'<i></i>'.repeat(35)}</div></article><article class="card tasks"><h2>오늘 할 일</h2><p>학생 건강 기록 확인</p><p>보건소식지 검토</p></article></section><div class="dock">홈 · 업무 도구 · 설정 · 수다리</div></main>`);
  await page.screenshot({path:resolve(out,`${id}-1920x1040.png`)});
  measurements.push({preset:id,workAreaDip:workArea,iconSpacePercent:iconSpace,requestedDip:Math.round(workArea.width*ratio),appliedDip:width,x,limitedByIconProtection:Math.round(workArea.width*ratio)>available,rendererGridDip:width-32});
  await page.close();
}
await browser.close();
await writeFile(resolve(out,'measurements.json'),JSON.stringify({environment:'Cloud Linux Chromium visual measurement harness; not Windows native validation',measurements},null,2));
