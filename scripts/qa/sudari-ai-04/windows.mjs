import assert from 'node:assert/strict';
import {app} from 'electron';
import {createRequire} from 'node:module';
import {mkdir,mkdtemp,readFile,writeFile,rename} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {loadChatGptNative,readChatGptAddonDigest} from './loader/chatgpt-native.js';

async function run() {
  assert.equal(process.platform,'win32');
  assert.equal(process.arch,'x64');
  assert.equal(process.type,'browser');
  assert.equal(app.isPackaged,false);
  const root=process.env.SUDARI_QA_ROOT;
  const profile=await mkdtemp(join(tmpdir(),'sudari-ai04-'));
  app.setPath('userData',profile);
  await app.whenReady();
  const appRoot=join(root,'electron-p0-app');
  const addon=join(root,'chatgpt-main','chatgpt_main.node');
  const pin=readChatGptAddonDigest(appRoot);
  assert.match(pin??'',/^[a-f0-9]{64}$/);
  const credentials=join(profile,'credentials');
  const bytes=await readFile(addon);
  const held=join(root,'chatgpt-main','held.node');
  await rename(addon,held);
  try {
    assert.equal(loadChatGptNative(root,credentials,pin),null);
    const changed=Buffer.from(bytes);
    changed[changed.length-1]^=1;
    await writeFile(addon,changed);
    assert.equal(loadChatGptNative(root,credentials,pin),null);
    const broken=Buffer.from('damaged dll');
    await writeFile(addon,broken);
    const {createHash}=await import('node:crypto');
    assert.equal(loadChatGptNative(root,credentials,createHash('sha256').update(broken).digest('hex')),null);
  } finally {
    await writeFile(addon,bytes);
  }
  assert.ok(loadChatGptNative(root,credentials,pin));
  const binding=createRequire(import.meta.url)(addon);
  assert.equal(binding.isSynthetic(),false);
  assert.equal('seedSynthetic' in binding,false);
  assert.equal('syntheticDispatchCount' in binding,false);
  assert.equal(typeof binding.generateApproved,'function');
  await mkdir(join(root,'evidence'),{recursive:true});
  await writeFile(join(root,'evidence','WINDOWS-NATIVE.json'),JSON.stringify({
    sourceSha:process.env.GITHUB_SHA,platform:process.platform,arch:process.arch,electron:process.versions.electron,
    sha256:pin,stagedFixedPath:'PASS',missingTamperedAndInvalidAddon:'PASS',syntheticExportsAbsent:'PASS',
    realInference:'NOT RUN',installer:'NOT RUN',dpapi:'REUSED 49444403275',
  },null,2));
}
const deadline=setTimeout(()=>app.exit(1),30_000);
void run().then(()=>{clearTimeout(deadline);app.exit(0);},error=>{console.error(error);app.exit(1);});
