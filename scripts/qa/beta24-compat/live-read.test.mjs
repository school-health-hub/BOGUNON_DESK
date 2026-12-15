import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyBeta23Inventory } from './live-read.mjs';

const school = '01234567-0123-0123-0123-0123456789ab';
const role = 'HEALTH_ASSISTANT';
const status = { mode: 'production', connected: true, access: {
  schools: [{ id: school, role, status: 'active', from: '2020-01-01', until: null }]
} };
const ready = { phase: 'ready', school_id: school, items: [], locations: [] };

test('approved school and ready inventory use only the expected calls', async () => {
  const calls = [];
  const runtime = { status: async () => status, call: async (...args) => {
    calls.push(args);
    return ready;
  } };
  assert.equal((await verifyBeta23Inventory(runtime, school, role)).verdict, 'PASS');
  assert.deepEqual(calls, [['school', 'selectSchool', { school }], ['inventory', 'refresh', { school }]]);
});

for (const [name, inventory] of [
  ['offline', { ...ready, phase: 'offline' }],
  ['cross-school row', { ...ready, items: [{ school_id: 'other' }] }]
]) {
  test(`rejects ${name}`, async () => {
    assert.deepEqual(await verifyBeta23Inventory({ status: async () => status, call: async () => inventory }, school, role),
      { verdict: 'FAIL', stage: 'inventory-read' });
  });
}

test('missing membership stops before school selection', async () => {
  const runtime = { status: async () => ({ ...status, access: { schools: [] } }),
    call: async () => assert.fail('unexpected call') };
  assert.deepEqual(await verifyBeta23Inventory(runtime, school, role), { verdict: 'FAIL', stage: 'membership' });
});

test('exception detail is withheld from the result', async () => {
  const runtime = { status: async () => { throw Error('fixture detail'); } };
  assert.deepEqual(await verifyBeta23Inventory(runtime, school, role), { verdict: 'FAIL', stage: 'connection' });
});
