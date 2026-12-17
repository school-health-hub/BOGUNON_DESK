import type{Bridge}from'../../school-workspace/school07/core/types';
export const MEDICAL_CATEGORY='의약품';
/** Same school inventory commands and IDs in WEB/DESK; category is presentation, never authority. */
export function medicationInventoryBridge(bridge:Bridge):Bridge{return{async command(action,input={}){const payload=input['payload'];const actual=(action==='create'||action==='edit')&&payload&&typeof payload==='object'?{...input,payload:{...payload,category:MEDICAL_CATEGORY}}:input;const state=await bridge.command(action,actual);const filtered={...state,items:state.items.filter(i=>i.category===MEDICAL_CATEGORY)};if(state.item?.category!==MEDICAL_CATEGORY){const{item:omitted,...rest}=filtered;void omitted;return{...rest,lots:[],movements:[]};}return filtered;}};}
