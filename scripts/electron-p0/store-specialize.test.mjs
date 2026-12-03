import {test} from 'node:test';
import assert from 'node:assert/strict';
import {specializeStore} from './store-specialize.mjs';
test('Store specialization removes the complete Finance conditional branch',()=>{
 const out=specializeStore("const service=STORE_BUILD?{close:async()=>{}}:await import('./finance-feature.js');");
 assert(!out.includes('finance-feature'));assert(out.includes('close'));
});
test('Store specialization removes Finance bridge properties, not other bridges',()=>{
 const out=specializeStore("const bridge={account:{},...(STORE_BUILD?{}:{finance:{load:()=>invoke('p2:finance:load')}}),events:{}};");
 assert(!out.includes('p2:finance'));assert(!out.includes('finance:'));assert(out.includes('account'));assert(out.includes('events'));
});
test('Store action branch cannot fall through to the NSIS installer',()=>{
 const out=specializeStore("function install(){if(STORE_BUILD)return blocked();return nsis();}");
 assert(out.indexOf('return blocked')<out.indexOf('return nsis'));
});
