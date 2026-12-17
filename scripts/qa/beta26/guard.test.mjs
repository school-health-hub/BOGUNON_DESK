import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requirePublicAccount} from '../../electron-p0/verify-release-account.mjs';
import {parseAccountConfig} from '../../../electron-p0/main/account-network.ts';
const origin='https://example.supabase.co',publishableKey='sb_publishable_example';
const config={origin,publishableKey};
function check(url,key,stored=config){
 requirePublicAccount(stored,origin,parseAccountConfig,{VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:key});
}
test('valid public config',()=>check(origin,publishableKey));
for(const [name,url,key,stored] of [
 ['missing URL',undefined,publishableKey],['missing key',origin,undefined],
 ['wrong project','https://other.supabase.co',publishableKey],
 ['empty file',origin,publishableKey,null],
 ['stale key',origin,'sb_publishable_changed'],
 ['secret',origin,'sb_secret_fake',{origin,publishableKey:'sb_secret_fake'}],
 ['extra fields',origin,publishableKey,{...config,other:true}],
]){
 test('reject '+name,()=>assert.throws(()=>check(url,key,stored),/Official packaging/));
}
const roleKey='eyJ.'+Buffer.from('{"role":"service_role"}').toString('base64url')+'.synthetic';
test('reject service role',()=>assert.throws(()=>check(origin,roleKey,{origin,publishableKey:roleKey}),/Official packaging/));
