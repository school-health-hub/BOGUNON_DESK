import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeDesktop,seal,unseal,sha} from './google-oauth-product-final-01.mjs';
const id='123456789012-'+'a'.repeat(24)+'.apps.googleusercontent.com';
const input={installed:{client_id:id,client_secret:'synthetic_'+'x'.repeat(20)}};
const fingerprint=sha(Buffer.from(id));
test('GC09 Desktop input becomes exact product schema',()=>assert.deepEqual(normalizeDesktop(input,fingerprint),{version:1,channel:'product',clientId:id,clientSecret:input.installed.client_secret}));
test('reject missing, wrong client, web client and token-bearing input',()=>{
 for(const [value,hash] of [[null,fingerprint],[input,'0'.repeat(64)],[{web:input.installed},fingerprint],[{installed:{...input.installed,refresh_token:'synthetic'}},fingerprint],[input,undefined]]){
 assert.throws(()=>normalizeDesktop(value,hash),e=>!e.message.includes(id)&&!e.message.includes(input.installed.client_secret));
 }});
test('reject malformed/extra config fields',()=>{
 assert.throws(()=>normalizeDesktop({installed:{client_id:id,client_secret:'x'}},fingerprint));
 assert.throws(()=>normalizeDesktop({...input,access_token:'synthetic'},fingerprint));
});
test('encrypted candidate roundtrip, wrong passphrase and tamper rejection',()=>{
 const password='synthetic-test-passphrase-'.repeat(2),bytes=Buffer.from('synthetic executable archive');
 const encrypted=seal(bytes,password);assert.ok(!encrypted.includes(bytes));assert.deepEqual(unseal(encrypted,password),bytes);
 assert.throws(()=>unseal(encrypted,password+'x'));const changed=Buffer.from(encrypted);changed[changed.length-1]^=1;
 assert.throws(()=>unseal(changed,password));assert.throws(()=>seal(bytes,'short'));
});
