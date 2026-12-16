type Point = { x: number; y: number };
type Rect = Point & { width: number; height: number };
const clamp = (value: number, max: number) => Math.min(Math.max(0, value), Math.max(0, max));
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

export function placeSudari(view: { width: number; height: number }, size: { width: number; height: number },
  anchor: Point, occupied: readonly Rect[], margin = 10): Point | null {
  const width = view.width - size.width;
  const height = view.height - size.height;
  if (width < 0 || height < 0) return null;
  const safe = { x: clamp(anchor.x, width), y: clamp(anchor.y, height) };
  const xs = new Set([safe.x, 0, width]);
  const ys = new Set([safe.y, 0, height]);
  for (const rect of occupied) {
    xs.add(clamp(rect.x - size.width - margin, width));
    xs.add(clamp(rect.x + rect.width + margin, width));
    ys.add(clamp(rect.y - size.height - margin, height));
    ys.add(clamp(rect.y + rect.height + margin, height));
  }
  let best: Point | null = null;
  let distance = Infinity;
  for (const x of xs) for (const y of ys) {
    const delta = (x - safe.x) ** 2 + (y - safe.y) ** 2;
    if (delta < distance && !occupied.some(rect => overlaps({ ...size, x, y }, rect))) {
      distance = delta;
      best = { x, y };
    }
  }
  return best;
}


/** Keep popovers near the character; compact scrollable alternatives protect occupied work areas. */
export function placeSudariPanel(view: {width:number;height:number}, character: Rect, occupied:readonly Rect[], preferredHeight=365): (Point&{width:number;height:number})|null {
  const inset=8, area={width:view.width-inset*2,height:view.height-inset*2};
  if(area.width<120||area.height<96)return null;
  const char={...character,x:character.x-inset,y:character.y-inset};
  const blocked=occupied.map(rect=>({x:rect.x-inset,y:rect.y-inset,width:rect.width,height:rect.height}));
  let best:(Point&{width:number;height:number})|null=null,score=Infinity;
  for(const width of [...new Set([260,220,184,168].map(w=>Math.min(w,area.width)))])
   for(const height of [...new Set([preferredHeight,240,176,144].map(h=>Math.min(h,preferredHeight,area.height)))]) {
    const anchors=[{x:char.x-width-10,y:char.y+char.height-height},{x:char.x+char.width+10,y:char.y+char.height-height},{x:char.x+(char.width-width)/2,y:char.y-height-10}];
    for(const anchor of anchors){
      const point=placeSudari(area,{width,height},anchor,[...blocked,char],8);
      if(!point)continue;
      const dx=Math.max(char.x-point.x-width,point.x-char.x-char.width,0);
      const dy=Math.max(char.y-point.y-height,point.y-char.y-char.height,0);
      const rank=dx*dx+dy*dy+(260-width)*4+(preferredHeight-height)*3;
      if(rank<score){score=rank;best={x:point.x+inset,y:point.y+inset,width,height};}
    }
   }
  if(best)return best;
  // When the only free area contains the character, the popover may cover it, never the Dock/widgets.
  const size={width:Math.min(168,area.width),height:Math.min(144,area.height)};
  const fallback=placeSudari(area,size,char,blocked,8);
  return fallback?{x:fallback.x+inset,y:fallback.y+inset,...size}:null;
}

/** Compact surface prefers full size; a transient overlay may cover widgets, never the bottom Dock. */
export function placeCompactSudariPanel(view:{width:number;height:number},character:Rect,occupied:readonly Rect[]){
 const inset=8,area={width:view.width-16,height:view.height-16};
 if(area.width<240||area.height<280)return null;
 const bottom=occupied.filter(r=>r.y+r.height>=view.height-20&&r.height<=110);
 const availableHeight=Math.min(area.height,...bottom.map(r=>r.y-16));
 const height=Math.min(456,availableHeight),width=Math.min(360,area.width);
 if(height<260)return null;
 const shifted=occupied.map(r=>({x:r.x-inset,y:r.y-inset,width:r.width,height:r.height}));
 const anchor={x:character.x-width-10-inset,y:character.y+character.height-height-inset};
 for(const obstacles of [shifted,shifted.filter(r=>r.y+r.height>=area.height-12&&r.height<=110)]){
  for(const w of [...new Set([width,Math.min(320,width)])]){
   const pos=placeSudari(area,{width:w,height},anchor,obstacles,8);
   if(pos)return {...pos,x:pos.x+inset,y:pos.y+inset,width:w,height};
  }
 }
 return null;
}

/** Palette coordinates are local CSS pixels. Give all nine actions room before
 * considering a short scrollable panel, even over a dense widget layout. */
export function placeSudariMenu(view:{width:number;height:number},character:Rect,occupied:readonly Rect[]){
 const inset=8, width=Math.min(260,view.width-2*inset);
 const dock=occupied.filter(r=>r.y+r.height>=view.height-20&&r.height<=110);
 const height=Math.min(380,view.height-2*inset,...dock.map(r=>r.y-2*inset));
 if(width<200||height<96)return placeSudariPanel(view,character,occupied);
 const area={width:view.width-2*inset,height:Math.min(view.height-2*inset,...dock.map(r=>r.y-2*inset))};
 const anchor={x:character.x-inset-width-10,y:character.y-inset+character.height-height};
 for(const avoid of [[...occupied,character],[...dock,character],dock]){
   const rects=avoid.map(r=>({x:r.x-inset,y:r.y-inset,width:r.width,height:r.height}));
   const pos=placeSudari(area,{width,height},anchor,rects,8);
   if(pos)return {x:pos.x+inset,y:pos.y+inset,width,height};
 }
 return placeSudariPanel(view,character,occupied);
}
