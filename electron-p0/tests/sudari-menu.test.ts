import {it,expect} from 'vitest';
import {placeSudariMenu} from '../renderer/palette/sudari/placement';
for(const [w,h,dpi] of [[1920,1080,1],[1920,1080,1.5],[1920,1080,2],[1366,768,1.25],[1280,720,1.5]]){
 it('keeps menu within each work area '+[w,h,dpi],()=>{
  const width=w/dpi,height=h/dpi-40;
  for(const origin of [-1920,0,1920])for(const x of [0,width-130])for(const y of [0,height-130]){
   const dock={x:width-400,y:height-74,width:390,height:70};
   const p=placeSudariMenu({width,height},{x,y,width:130,height:130},[dock,{x:20,y:10,width:width-50,height:height-100}])!;
   expect(origin+p.x).toBeGreaterThanOrEqual(origin+8);
   expect(origin+p.x+p.width).toBeLessThanOrEqual(origin+width-8);
   expect(p.y).toBeGreaterThanOrEqual(8);
   expect(p.y+p.height).toBeLessThanOrEqual(dock.y);
   expect(p.height).toBe(Math.min(380,dock.y-16));
  }
 });
}
