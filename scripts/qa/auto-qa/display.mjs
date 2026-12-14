import {spawnSync} from 'node:child_process';
import {join} from 'node:path';

export async function measure({palette,desk,pages,waitFor,open,evidence,result,ownerPid}) {
  const character=palette.locator('.sudari-character');
  const panel=palette.locator('.sudari-panel-compact');
  const viewport=await palette.evaluate(()=>({w:innerWidth,h:innerHeight,scale:devicePixelRatio,workWidth:screen.availWidth,workHeight:screen.availHeight}));
  result.display={viewport,edges:[]};
  await desk.evaluate(()=>{void window.electronWork.ai.openWriter({kind:'text'});});
  const writer=await waitFor(async()=>{for(const p of pages())if(await p.locator('#brief').isVisible().catch(()=>false))return p;});
  await writer.locator('#brief').fill('보건교육 일반 안내문');
  await writer.screenshot({path:join(evidence,'low-hangul.png')});
  const label=writer.locator('label').filter({hasText:/[가-힣]/}).first();
  await label.evaluate(el=>el.setAttribute('data-qa-font',''));
  const cdp=await writer.context().newCDPSession(writer);
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const {root}=await cdp.send('DOM.getDocument');
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-qa-font]'});
  result.display.fonts=(await cdp.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;
  result.display.label=await label.innerText();
  await writer.locator('#brief').fill('');
  await writer.locator('#close').click();
  for(const [x,y] of [[5,5],[viewport.w-5,5],[viewport.w-5,viewport.h-5],[5,viewport.h-5]]){
    if(await panel.isVisible()) await panel.getByRole('button',{name:'수다리 패널 닫기'}).click();
    const start=await character.boundingBox();
    const origin=await palette.evaluate(()=>({x:screenX,y:screenY}));
    const pid=String(ownerPid);
    if(viewport.scale!==1)throw Error('Physical pointer requires verified CSS to screen scale');
    const coords=[start.x+start.width/2,start.y+start.height/2,x,y].map((v,i)=>Math.round(v+(i%2?origin.y:origin.x)));
    const drag=spawnSync('powershell.exe',['-NoProfile','-File','scripts/qa/auto-qa/drag.ps1',pid,...coords.map(String)],{timeout:10000,encoding:'utf8'});
    if(drag.status!==0){result.display.dragError=drag.stderr.slice(0,220);break;}
    await open();
    const end=await character.boundingBox(),box=await panel.boundingBox();
    result.display.edges.push({target:[x,y],end,panel:box,inside:!!box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.w&&box.y+box.height<=viewport.h});
  }
  const positions=new Set(result.display.edges.map(e=>[e.end.x,e.end.y].join(',')));
  result.display.edgeStatus=result.display.edges.length===4 && positions.size===4 && result.display.edges.every(({target,end,panel,inside})=>inside && panel.width===360 && panel.height===456 && Math.abs((target[0]<viewport.w/2?end.x:end.x+end.width)-target[0])<40 && Math.abs((target[1]<viewport.h/2?end.y:end.y+end.height)-target[1])<40)?'PASS':'BLOCKED';
  await palette.screenshot({path:join(evidence,'edge.png')});

}
