import {expect} from '@playwright/test';

const button=(scope,name)=>scope.getByRole('button',{name,exact:true});
const layout=page=>page.evaluate(()=>window.__mrcQA.surface().layout);
const widget=(page,type)=>page.locator(`[data-widget-type="${type}"]`);
const geometry=(saved,type)=>saved.widgets.find(entry=>entry.type===type);
const library=page=>page.getByRole('dialog',{name:'현재 모니터 위젯 선택'});

async function hit(button,position){
  const result=await button.evaluate((element,position)=>{
    const {left,top,width,height}=element.getBoundingClientRect();
    const point={x:left+(position==='left'?5:position==='right'?width-5:width/2),y:top+height/2};
    const target=document.elementFromPoint(point.x,point.y);
    const under=document.elementsFromPoint(point.x,point.y);
    const region=window.__mrcQA.hitRegions.some(box=>point.x>=box.x&&point.x<box.x+box.width&&point.y>=box.y&&point.y<box.y+box.height);
    return {point,target:target?.closest('button')?.textContent.trim(),ownsHit:element.contains(target),
      launcherBelow:under.some(node=>node.closest('.compact-school-launcher')),region};
  },position);
  return result;
}

export async function runWidgetEditorChecks({open,capture,record}){
  let overlaps=0;
  for(const [preset,width] of [['Compact',410],['Standard',563],['Wide',768],['Full',1024]]){
    const {context,page,unexpected}=await open(width,720,'empty');
    try{
      const original=await layout(page);
      const launcher=button(page,'학교 업무 시스템');
      const initialBox=await launcher.boundingBox();
      await button(page,'위젯 편집').click();
      await expect(launcher).toBeDisabled();
      const add=button(page,'위젯 추가');
      const points=[];
      for(const position of ['center','left','right']){
        await expect.poll(async()=>(await hit(add,position)).region).toBe(true);
        const sample=await hit(add,position);
        if(sample.launcherBelow){
          overlaps++;
          const oldLayer=await page.addStyleTag({content:'.desktop-palette.is-edit-mode .palette-edit-controls {z-index:31}'});
          expect((await hit(add,position)).ownsHit).toBe(false);
          await oldLayer.evaluate(element=>element.remove());
        }
        expect(sample.ownsHit,`${preset} ${position} click target: ${sample.target}`).toBe(true);
        await page.mouse.click(sample.point.x,sample.point.y);
        await expect(library(page)).toBeVisible();
        await button(library(page),'위젯 목록 닫기').click();
        await expect(library(page)).toHaveCount(0);
        points.push(sample);
      }
      await add.focus();
      await page.keyboard.press('Enter');
      await expect(library(page)).toBeVisible();
      await capture(page,`widget-library-${preset}`);
      await button(library(page),'위젯 목록 닫기').click();
      await button(page,'완료').click();
      await expect(launcher).toBeEnabled();
      expect(await launcher.boundingBox()).toEqual(initialBox);
      await launcher.click();
      await button(page,'업무포털').click();
      await expect.poll(()=>page.evaluate(()=>window.__mrcQA.calls)).toContain('school-open:portal');
      expect(await layout(page)).toEqual(original);
      expect(unexpected).toEqual([]);
      record(`${preset}: edit control center and edges, keyboard and launcher input restoration`,{points});
    }finally{await context.close();}
  }
  expect(overlaps,'Overlap fixture must exercise the launcher stack').toBeGreaterThan(0);

  const {context,page,unexpected}=await open(410,720,'empty','sparse');
  try{
    const original=await layout(page);
    const memo=widget(page,'quick-memo');
    await button(page,'위젯 편집').click();
    const addMemo=async()=>{
      await button(page,'위젯 추가').click();
      await button(library(page).locator('article').filter({hasText:'빠른 메모'}),'다시 표시').click();
      await button(library(page),'위젯 목록 닫기').click();
      await expect(memo).toBeVisible();
    };
    await addMemo();
    await button(memo,'빠른 메모 설정 보기').click();
    const settings=page.locator('#widget-settings-panel');
    await expect(settings).toBeVisible();
    await settings.getByRole('checkbox',{name:'위젯 표시'}).uncheck();
    await button(settings,'위젯 설정 닫기').click();
    const confirm=settings.locator('.widget-settings-confirm');
    await expect(confirm).toBeVisible();
    await button(confirm,'변경 취소하고 닫기').click();
    await expect(settings).toHaveCount(0);
    await expect(memo).toBeVisible();

    const drag=button(memo,'빠른 메모 이동');
    await drag.click();
    const occupied=await layout(page);
    await button(page,'높이 +').click();
    await expect(page.getByRole('alert')).toContainText('화면 경계나 다른 위젯과 겹칩니다');
    expect(await layout(page)).toEqual(occupied);
    await button(page,'안내 닫기').click();

    await page.evaluate(()=>{
      window.__b20Trace=[];
      for(const type of ['pointerdown','pointermove','pointerup']){
        document.addEventListener(type,event=>window.__b20Trace.push({type,x:event.clientX,y:event.clientY,trusted:event.isTrusted,
          target:event.target.closest?.('.widget-frame__drag')?.getAttribute('aria-label')}),true);
      }
    });
    const handle=await drag.boundingBox();
    const start={x:handle.x+handle.width/2,y:handle.y+handle.height/2};
    const dragHit=()=>drag.evaluate(el=>{
      const box=el.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2;
      const target=document.elementFromPoint(x,y);
      return {x,y,ownsHit:el.contains(target),target:target?.closest('.palette-widget-menu')?.className??
          target?.closest('button,aside,[data-widget-type]')?.outerHTML.slice(0,250),
        menu:document.querySelector('.palette-widget-menu')?.getBoundingClientRect().toJSON(),
        card:el.closest('[data-widget-type]')?.getBoundingClientRect().toJSON(),insideRegion:window.__mrcQA.hitRegions.some(region=>
          x>=region.x&&x<region.x+region.width&&y>=region.y&&y<region.y+region.height)};
    });
    const actualHit=await dragHit();
    expect(actualHit,JSON.stringify(actualHit)).toMatchObject({ownsHit:true,insideRegion:true});
    const selectedMenu=page.locator('.palette-widget-menu');
    const previousPosition=await selectedMenu.evaluate((menu,card)=>{
      const {x,y,width}=card;
      const right=x+width+12;
      const left=right+menu.offsetWidth+12<=innerWidth?right:x-menu.offsetWidth-12;
      const previous={left:menu.style.left,top:menu.style.top};
      menu.style.left=Math.max(12,Math.min(left,innerWidth-menu.offsetWidth-12))+'px';
      menu.style.top=Math.max(12,Math.min(y,innerHeight-menu.offsetHeight-12))+'px';
      return previous;
    },actualHit.card);
    const oldHit=await dragHit();
    await selectedMenu.evaluate((menu,{left,top})=>Object.assign(menu.style,{left,top}),previousPosition);
    expect(oldHit,JSON.stringify(oldHit)).toMatchObject({ownsHit:false});
    expect(oldHit.target).toContain('palette-widget-menu');
    record('Legacy Compact placement reproduces drag interception; corrected menu leaves the handle interactive',{oldHit,actualHit});
    await page.mouse.move(start.x,start.y);
    await page.mouse.down();
    await page.mouse.move(start.x+160,start.y,{steps:12});
    await page.mouse.up();
    const trace=await page.evaluate(()=>window.__b20Trace);
    expect(trace).toEqual(expect.arrayContaining([
      expect.objectContaining({type:'pointerdown',trusted:true,target:'빠른 메모 이동'}),
      expect.objectContaining({type:'pointermove',trusted:true}),
      expect.objectContaining({type:'pointerup',trusted:true}),
    ]));
    await expect.poll(async()=>geometry(await layout(page),'quick-memo').x).toBeGreaterThanOrEqual(4);
    const moved=geometry(await layout(page),'quick-memo');
    await button(page,'높이 +').click();
    await expect.poll(async()=>geometry(await layout(page),'quick-memo').h).toBe(3);
    const resized=geometry(await layout(page),'quick-memo');
    await button(memo,'빠른 메모 숨기기').click();
    await expect(memo).toHaveCount(0);
    await addMemo();
    await button(page,'완료').click();
    await expect(button(page,'위젯 편집')).toBeVisible();
    const saved=await layout(page);
    expect(geometry(saved,'quick-memo')).toEqual(resized);
    expect(geometry(saved,'school-systems')).toEqual(geometry(original,'school-systems'));
    expect(geometry(saved,'clock')).toEqual(geometry(original,'clock'));
    await page.reload();
    await expect(memo).toBeVisible();
    expect(await layout(page)).toEqual(saved);
    expect(unexpected).toEqual([]);
    await capture(page,'widget-geometry-restored');
    record('Compact sparse profile: settings, occupied resize rejection, pointer drag, free resize, hide/show and restore',
      {before:geometry(occupied,'quick-memo'),moved,resized,trace});
  }catch(error){
    await capture(page,'widget-geometry-failure').catch(()=>{});
    throw error;
  }finally{await context.close();}
  {
    const fresh=await open(410,720,'empty','sparse');
    const page=fresh.page;
    try{
      const memo=widget(page,'quick-memo'),handle=button(memo,'빠른 메모 이동');
      const menu=page.locator('.palette-widget-menu');
      const seed=async y=>page.evaluate(y=>{
        const next=window.__mrcQA.surface().layout;
        for(const entry of next.widgets){
          if(entry.type==='quick-memo')Object.assign(entry,{x:3,y,w:6,h:4,visible:true});
          else if(entry.type!=='school-systems')entry.visible=false;
        }
        return window.electronPalette.writeLayout(next);
      },y);
      await button(page,'위젯 편집').click();
      await seed(7);
      await handle.click();
      await expect(menu).toBeVisible();
      await expect.poll(()=>page.evaluate(()=>window.__mrcQA.menuObserverCount())).toBe(1);
      const before=await memo.boundingBox();
      const startingMenu=await menu.boundingBox();
      await seed(3);
      await expect.poll(async()=>(await memo.boundingBox()).y).toBeLessThan(before.y);
      const reach=()=>handle.evaluate(node=>{
        const r=node.getBoundingClientRect();
        return node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
      await expect.poll(reach).toBe(true);
      await expect.poll(async()=>(await menu.boundingBox()).y).not.toBe(startingMenu.y);
      const movedMenu=await menu.boundingBox();
      await capture(page,'external-geometry-y7-to-y3');
      // The real Arrange button can move a card to grid row zero while selected.
      await button(page,'배치 정리').click();
      await expect.poll(async()=>geometry(await layout(page),'quick-memo').y).toBe(0);
      await expect.poll(reach).toBe(true);
      const toolbar=await page.locator('.palette-edit-controls').boundingBox();
      const card=await memo.boundingBox();
      expect(card.y).toBeGreaterThanOrEqual(toolbar.y+toolbar.height);
      await capture(page,'compact-arranged-handle');
      // A lone arranged card bounds the grid to one card's height. Keep a
      // distant card visible to supply free vertical rows for this drag.
      await page.evaluate(()=>{
        const next=window.__mrcQA.surface().layout;
        const clock=next.widgets.find(entry=>entry.type==='clock');
        Object.assign(clock,{x:9,y:8,w:3,h:2,visible:true});
        return window.electronPalette.writeLayout(next);
      });
      await expect(widget(page,'clock')).toBeVisible();
      await expect.poll(async()=>(await widget(page,'clock').boundingBox()).y).toBeGreaterThan(card.y+200);
      await expect.poll(reach).toBe(true);
      const drag=await handle.boundingBox();
      const x=drag.x+drag.width/2,y=drag.y+drag.height/2;
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x,y+115,{steps:12});
      await page.mouse.up();
      await expect.poll(async()=>geometry(await layout(page),'quick-memo').y).toBeGreaterThan(0);
      const saved=await layout(page);
      await button(page,'완료').click();
      await expect(menu).toHaveCount(0);
      await expect.poll(()=>page.evaluate(()=>window.__mrcQA.menuObserverCount())).toBe(0);
      await page.reload();
      await expect(memo).toBeVisible();
      expect(await layout(page)).toEqual(saved);
      const restored=await page.locator('main.desktop-palette').evaluate(node=>node.style.getPropertyValue('--palette-edit-top'));
      expect(restored).toBe('0px');
      record('Selected IPC y=7→3, visible handle after Arrange, vertical drag, observer cleanup and restore',{movedMenu,toolbar,card});
      await button(page,'위젯 편집').click();
      await page.evaluate(()=>{
        const next=window.__mrcQA.surface().layout;
        for(const entry of next.widgets){
          if(entry.type==='monthly-calendar')Object.assign(entry,{x:3,y:2,w:6,h:8,visible:true});
          else if(entry.type!=='school-systems')entry.visible=false;
        }
        return window.electronPalette.writeLayout(next);
      });
      const calendarHandle=widget(page,'monthly-calendar').locator('.widget-frame__drag');
      await calendarHandle.click();
      await expect(menu).toBeVisible();
      const cramped=await calendarHandle.evaluate(handle=>{
        const r=handle.closest('[data-widget-id]').getBoundingClientRect();
        const m=document.querySelector('.palette-widget-menu').getBoundingClientRect();
        const h=handle.getBoundingClientRect();
        return {allSidesConstrained:r.left<m.width+24&&innerWidth-r.right<m.width+24&&r.top<m.height+24&&innerHeight-r.bottom<m.height+24,
          menuInside:m.left>=0&&m.top>=0&&m.right<=innerWidth+1&&m.bottom<=innerHeight+1,
          handleExposed:handle.contains(document.elementFromPoint(h.x+h.width/2,h.y+h.height/2))};
      });
      expect(cramped).toEqual({allSidesConstrained:true,menuInside:true,handleExposed:true});
      await capture(page,'compact-menu-viewport-edge');
      record('Compact all-sides constrained menu and handle clearance',cramped);
      await button(page,'취소').click();
      await expect.poll(()=>page.evaluate(()=>window.__mrcQA.menuObserverCount())).toBe(0);
      expect(fresh.unexpected).toEqual([]);
    }finally{await fresh.context.close();}
  }
}
