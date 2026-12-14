export type AssistantArea={x:number;y:number;width:number;height:number};
/** Pure DIP placement; preserves the character's own saved position. */
export function placeAssistantWindow(anchor:{x:number;y:number},area:AssistantArea,preferredHeight=392){
 if(area.width<296||area.height<316)throw Error('Work area is too small');
 const width=Math.min(360,area.width-16),height=Math.min(preferredHeight,area.height-16);
 const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
 const left=anchor.x-width-30,right=anchor.x+80;
 return {width,height,x:clamp(left>=area.x+8?left:right,area.x+8,area.x+area.width-width-8),y:clamp(anchor.y+80-height,area.y+8,area.y+area.height-height-8)};
}
