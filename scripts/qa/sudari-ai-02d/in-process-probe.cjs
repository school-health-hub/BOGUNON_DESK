const {app} = require('electron');
const assert = require('node:assert/strict');
const {mkdtempSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {isAbsolute, join} = require('node:path');

app.setPath('userData', mkdtempSync(join(tmpdir(), 'sudari-native-abi-')));
app.whenReady().then(() => {
  assert.equal(process.type, 'browser');
  assert.ok(isAbsolute(process.env.SUDARI_PROBE_ADDON ?? ''));
  const {nativePid} = require(process.env.SUDARI_PROBE_ADDON);
  assert.equal(nativePid, process.pid);
  console.log(JSON.stringify({status:'PASS',electron:process.versions.electron,platform:process.platform,processType:process.type,sameProcess:true}));
  app.exit(0);
}).catch(error => {
  console.error(error.message);
  app.exit(1);
});
