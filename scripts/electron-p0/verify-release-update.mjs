import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

export async function verifyReleaseUpdate(root){
  const canonical=await readFile('config/production-electron-update.json');
  const expected='c8a451c563be720aad41d7df40947ac4e54c367b66ece9955ea17b4f372ca342';
  if(createHash('sha256').update(canonical.toString('utf8').replace(/\r\n/g,'\n')).digest('hex')!==expected)throw Error('Approved update configuration digest changed');
  if(!(await readFile(join(root,'update-config.json'))).equals(canonical))throw Error('Packaged update configuration differs from the approved configuration');
  const main=await readFile(join(root,'main/main.mjs'),'utf8');
  if(/B22 Disposable QA Root|b22-qa\/manifest\.json|BOGUNON_B22_TEST_CHANNEL|setDefaultCACertificates/.test(main))throw Error('Disposable QA update settings found in packaged Main');
}
