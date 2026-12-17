import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {encryptRecoveryBackup,publicFingerprint} from './update-key-store.mjs';
import {validateRecoverySecret,verifyBackup,signedProbe} from './beta18-signing.mjs';
test('dedicated recovery secret is required',()=>{assert.throws(()=>validateRecoverySecret('short'));assert.throws(()=>validateRecoverySecret(undefined));});
test('new Ed25519 recovery roundtrip and tamper rejection',()=>{
 const pem=generateKeyPairSync('ed25519').privateKey.export({type:'pkcs8',format:'pem'}).toString();
 const secret='synthetic-test-only-not-an-operational-secret',backup=encryptRecoveryBackup(pem,secret),fp=publicFingerprint(pem);
 assert.equal(verifyBackup(backup,secret,fp),pem);
 assert.throws(()=>verifyBackup(backup,'different-test-only-recovery-secret',fp));
 assert.throws(()=>verifyBackup({...backup,tag:Buffer.alloc(16).toString('base64')},secret,fp));
 assert.throws(()=>verifyBackup(backup,secret,'0'.repeat(64)));
 assert.equal(signedProbe(pem).version,'2.0.0-beta.19');
});
