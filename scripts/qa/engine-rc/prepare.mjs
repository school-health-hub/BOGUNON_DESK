import {checkExternalDocument} from '../../../build/electron-p0-app/main/document-engine/external.js';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {internalDocuments} from '../../../build/electron-p0-app/main/document-engine/installed.js';
import {DocumentProcessingService} from '../../../build/electron-p0-app/main/document-engine/service.js';
import {verifyDocumentEngine} from '../../../build/electron-p0-app/main/document-engine/manifest.js';
const root=resolve(process.env.RUNNER_TEMP,'engine-rc');
mkdirSync(root);
const resourcesRoot=resolve('electron-p0/resources/document-engine');
await verifyDocumentEngine(resourcesRoot);
const hash=x=>createHash('sha256').update(x).digest('hex');
const markdown='# 합성 보건 공문\n\n가상초등학교 합성 본문';
writeFileSync(join(root,'source.md'),markdown);
// Match the product serializers, including empty optional official draft fields.
const official=markdown+'\n\n## 붙임\n\n\n## 교직원 메신저\n\n\n## 기안 전 체크리스트\n';
const newsletter='# 합성 보건소식지\n\n- 발행: 10월호\n- 학교: 가상초등학교\n\n## 손 씻기\n\n합성 본문';
writeFileSync(join(root,'official.md'),official);
writeFileSync(join(root,'newsletter.md'),newsletter);
const pins={mode:'reviewed-local-v1'};
for(const ext of ['hwp','hwpx']){
 const out=join(root,'sample.'+ext);
 execFileSync(process.execPath,[join(resourcesRoot,'cli/genoffice.cjs'),'convert',join(root,'source.md'),'--to',ext,'--out',out,'--json'],{env:{SystemRoot:process.env.SystemRoot,TEMP:root,TMP:root,GENOFFICE_AUDIT_LOG:'off',GENOFFICE_RHWP_WASM:join(resourcesRoot,'wasm/rhwp_bg.wasm'),GENOFFICE_HWP5_WASM_PATH:join(resourcesRoot,'wasm/hwp5_bg.wasm')}});
 pins[ext]=hash(readFileSync(out));
}
const mockVault={isEncryptionAvailable:()=>true,encryptString:x=>Buffer.from(x),decryptString:x=>x.toString()};
const policy=p=>internalDocuments(p,root,mockVault,async()=>false);
writeFileSync(join(root,'external.md'),'# [안내] 건강한 생활!\n\n신뢰된 외부 공문 예시\n\n| 안내 | 방법 |\n|---|---|\n| 위생 | 손 씻기 |');
for(const ext of ['hwp','hwpx']){
 const out=join(root,'external.'+ext);
 execFileSync(process.execPath,[join(resourcesRoot,'cli/genoffice.cjs'),'convert',join(root,'external.md'),'--to',ext,'--out',out,'--json'],{env:{SystemRoot:process.env.SystemRoot,TEMP:root,TMP:root,GENOFFICE_AUDIT_LOG:'off',GENOFFICE_RHWP_WASM:join(resourcesRoot,'wasm/rhwp_bg.wasm'),GENOFFICE_HWP5_WASM_PATH:join(resourcesRoot,'wasm/hwp5_bg.wasm')}});
 const bytes=readFileSync(out);
 assert.notEqual(hash(bytes),pins[ext]);
 checkExternalDocument(bytes,'.'+ext);
 assert.throws(()=>checkExternalDocument(bytes.subarray(0,bytes.length-1),'.'+ext));
 const damaged=Buffer.from(bytes);
 if(ext==='hwpx')damaged[6]|=1;
 else {
  const signature=damaged.indexOf('HWP Document File');
  assert(signature>=0);
  damaged[signature+36]|=2;
 }
 assert.throws(()=>checkExternalDocument(damaged,'.'+ext));
}
console.log('PASS external text samples and blocked encrypted or damaged containers');
assert.equal(policy({...pins,hwp:'*'}),undefined);
assert.equal(policy({...pins,mode:'other'}),undefined);
const internal=policy(pins);
assert(internal);
const service=new DocumentProcessingService({internal,runtimePath:process.execPath,resourcesRoot,allowedRoots:[root],tempRoot:join(root,'tmp')});
const outputPath=join(root,'bad.hwpx');
assert.equal((await service.createHwpx({markdown:'학생명: 합성',outputPath})).errorCode,'INPUT_INVALID');
assert.equal((await service.editHwpxCopy({inputPath:join(root,'sample.hwpx'),outputPath,operations:[{op:'replace_text',find:'가상초등학교',replace:'<img src=x>'}]})).errorCode,'INPUT_INVALID');
assert.equal((await service.createHwpx({markdown,outputPath})).errorCode,'CANCELLED');
writeFileSync(join(root,'other.hwp'),'unverified');
let job=await service.readDocument({path:join(root,'other.hwp')});
while(job.status==='running'){await new Promise(r=>setTimeout(r,100));job=await service.getJobStatus({jobId:job.jobId});}
assert.equal(job.errorCode,'PATH_FORBIDDEN');
await service.dispose();
console.log('PASS internal content boundaries');
const config=JSON.parse(readFileSync('electron-p0/builder.json'));
config.extraMetadata={internalDocumentDigests:pins};
writeFileSync(join(root,'internal.json'),JSON.stringify(config));
