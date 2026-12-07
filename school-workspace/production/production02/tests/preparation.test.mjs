import {test} from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {verifyBytes} from '../tools/sheetjs-integrity.mjs';
test('synthetic archive bytes verify against SHA512',()=>{const bytes=Buffer.from('synthetic integrity test; not SheetJS');assert.equal(verifyBytes(bytes,'sha512-'+createHash('sha512').update(bytes).digest('base64')),true);});
test('changed bytes and weak/malformed integrity are refused',()=>{assert.throws(()=>verifyBytes(Buffer.from('changed'),'sha512-'+createHash('sha512').update('original').digest('base64')));assert.throws(()=>verifyBytes(Buffer.from('x'),'sha1-weak'));});
import {commandsFor} from '../tools/print-commands.mjs';
test('foundation requires approval and preserves original transaction file',()=>{const c=commandsFor('foundation');assert.equal(c.executionPerformed,false);assert.equal(c.requiresExplicitProductionApproval,true);assert.ok(c.arguments.includes('school-workspace/school09d0/sql/01-install-closed-candidate.sql'));assert.ok(!c.arguments.includes('--single-transaction'));});
test('unsupported commands and raw targets cannot select another project',()=>{assert.throws(()=>commandsFor('baeruri'));assert.equal(commandsFor('close-core').endpoint,'xxownwxxajzrviuvvfiu');assert.equal(commandsFor('preflight').requiresExplicitProductionApproval,false);});
