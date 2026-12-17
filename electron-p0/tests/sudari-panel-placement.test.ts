import {it,expect} from 'vitest';
import {placeSudariPanel} from '../renderer/palette/sudari/placement';
const overlap=(a:{x:number;y:number;width:number;height:number},b:typeof a)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
it('keeps a scrollable menu beside the character instead of crossing to the far side of the widgets',()=>{
 const view={width:1440,height:900},character={x:1267,y:642,width:150,height:160};
 const occupied=[{x:650,y:91,width:240,height:157},{x:906,y:91,width:502,height:157},{x:650,y:264,width:415,height:448},{x:1078,y:264,width:330,height:332},{x:975,y:812,width:444,height:74}];
 const panel=placeSudariPanel(view,character,occupied)!;expect(panel).not.toBeNull();
 expect(panel.x).toBeGreaterThan(1000);expect(panel.y).toBeGreaterThan(590);
 expect(occupied.some(rect=>overlap(panel,rect))).toBe(false);
 expect(panel.x+panel.width).toBeLessThanOrEqual(view.width-8);expect(panel.y+panel.height).toBeLessThanOrEqual(view.height-8);
});
it.each([{width:900,height:680},{width:1280,height:800}])('clamps the alternative popup to a small work area %j',view=>{
 const character={x:view.width-172,y:view.height-248,width:150,height:160},dock={x:view.width-450,y:view.height-78,width:440,height:70};
 for(const preferred of [300,365]){const panel=placeSudariPanel(view,character,[dock],preferred)!;expect(panel).not.toBeNull();expect(overlap(panel,dock)).toBe(false);expect(panel.x).toBeGreaterThanOrEqual(8);expect(panel.y).toBeGreaterThanOrEqual(8);expect(panel.x+panel.width).toBeLessThanOrEqual(view.width-8);expect(panel.y+panel.height).toBeLessThanOrEqual(view.height-8);}
});

it('reads inherited DOMRect dimensions instead of losing native geometry through object spread',()=>{
 const view={width:1440,height:900},character={x:1267,y:642,width:150,height:160};
 const rects=[{x:650,y:264,width:415,height:448},{x:1078,y:264,width:330,height:332},{x:975,y:812,width:444,height:74}];
 const nativeLike=rects.map(rect=>Object.create(rect) as typeof rect);
 expect(Object.keys(nativeLike[0])).toEqual([]);
 expect(placeSudariPanel(view,character,nativeLike)).toEqual(placeSudariPanel(view,character,rects));
});
