export type LauncherPosition=Readonly<{x:number;y:number}>;
export type LauncherSettings=Readonly<{launcherPosition?:LauncherPosition}>;
const record=(value:unknown):value is Readonly<Record<string,unknown>>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
export function parseLauncherSettings(value:unknown):LauncherSettings|null {
 if(value===undefined)return {};
 if(!record(value)||Object.keys(value).some(key=>key!=='launcherPosition'))return null;
 if(value.launcherPosition===undefined)return {};
 const p=value.launcherPosition;
 if(!record(p)||Object.keys(p).length!==2||typeof p.x!=='number'||typeof p.y!=='number'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)return null;
 return {launcherPosition:{x:p.x,y:p.y}};
}
export const launcherSize={width:196,height:40,margin:12} as const;
export function launcherGeometry(position:LauncherPosition,viewport:Readonly<{width:number;height:number}>,popupHeight=150){
 const {width,height,margin}=launcherSize;
 const left=margin+position.x*Math.max(0,viewport.width-width-2*margin);
 const top=margin+position.y*Math.max(0,viewport.height-height-2*margin);
 const popupWidth=Math.min(348,Math.max(1,viewport.width-2*margin));
 return {left,top,popup:{width:popupWidth,height:popupHeight,left:Math.max(margin,Math.min(left,viewport.width-popupWidth-margin)),top:top+height+8+popupHeight<=viewport.height-margin?top+height+8:Math.max(margin,top-popupHeight-8)}};
}
export function launcherPositionAt(left:number,top:number,viewport:Readonly<{width:number;height:number}>):LauncherPosition {
 return {x:Math.max(0,Math.min(1,(left-launcherSize.margin)/Math.max(1,viewport.width-launcherSize.width-2*launcherSize.margin))),y:Math.max(0,Math.min(1,(top-launcherSize.margin)/Math.max(1,viewport.height-launcherSize.height-2*launcherSize.margin)))};
}
