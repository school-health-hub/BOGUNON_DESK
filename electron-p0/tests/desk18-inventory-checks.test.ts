import {describe,it,expect} from 'vitest';
import {inventoryCheckTasks} from '../renderer/inventory-check-tasks';
import type {State,Item} from '../../school-workspace/school07/core/types';
const item=(id:string,more:Partial<Item>={}):Item=>({item_id:id,school_id:'s',item_name:'합성 '+id,category:'의약품',specification:'',unit:'개',minimum_quantity:2,storage_location_id:null,location_name:null,active:true,version:1,total_quantity:1,available_quantity:1,soon_quantity:0,expired_quantity:0,unusable_quantity:0,is_low:true,...more});
const state=(items:Item[]):State=>({phase:'ready',school_id:'s',items,lots:[],locations:[],movements:[],context:{today:'2026-12-15',soon_days:30,role:'HEALTH_TEACHER',manage:true,receive:true,use:true,adjust:true,dispose:true}});
describe('current school inventory check tasks',()=>{
 it('groups every item into at most three stable tasks across refreshes',()=>{const s=state([item('a',{soon_quantity:1}),item('b',{expired_quantity:1})]);const tasks=inventoryCheckTasks(s,'s');expect(tasks).toHaveLength(3);expect(tasks[0].title).toContain('외 1종');expect(inventoryCheckTasks(structuredClone(s),'s')).toEqual(tasks);expect(new Set(tasks.map(t=>t.id)).size).toBe(3);});
 it('removes resolved issues without changing original stock or personal data',()=>{const s=state([item('a')]),before=structuredClone(s);expect(inventoryCheckTasks(s,'s')).toHaveLength(1);expect(s).toEqual(before);expect(inventoryCheckTasks(state([item('a',{is_low:false})]),'s')).toEqual([]);});
 it('hides other schools, stale reads, logged out state and inactive items',()=>{const s=state([item('a')]);expect(inventoryCheckTasks(s,'other')).toEqual([]);for(const phase of ['offline','locked','denied','conflict'] as const)expect(inventoryCheckTasks({...s,phase},'s')).toEqual([]);expect(inventoryCheckTasks(state([item('a',{active:false,soon_quantity:1})]),'s')).toEqual([]);});
});
