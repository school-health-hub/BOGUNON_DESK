import {join} from 'node:path';

export async function measure({palette,desk,pages,waitFor,open,evidence,result}) {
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
    await palette.mouse.move(start.x+start.width/2,start.y+start.height/2);
    await palette.mouse.down();
    await palette.mouse.move(x,y,{steps:18});
    await palette.mouse.up();
    await open();
    const end=await character.boundingBox(),box=await panel.boundingBox();
    result.display.edges.push({target:[x,y],end,panel:box,inside:!!box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.w&&box.y+box.height<=viewport.h});
  }
  await palette.screenshot({path:join(evidence,'edge.png')});

}
