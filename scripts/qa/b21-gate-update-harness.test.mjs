import {expect,test} from 'vitest';
test.skipIf(process.env.GATE_UPDATE_HARNESS!=='true')('frozen Windows NSIS via isolated transport and verified updater handoff',async()=>{
  await import('./b21-gate-update-harness.mjs');
  expect(process.exitCode??0).toBe(0);
},210000);
