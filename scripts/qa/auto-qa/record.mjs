import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {PDFDocument} from 'pdf-lib';

const exe=join(dirname(process.env.FINAL02_INSTALL_EXE),'resources','record-helper-cli','record-helper-cli.exe');
const root=process.env.RC_PRIVATE;
const synthetic='Synthetic health education project';
const pdf=await PDFDocument.create();
pdf.addPage().drawText(synthetic);
const valid=await pdf.save({useObjectStreams:false});
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const checks=[];
for(const [name,bytes,validInput] of [['synthetic.pdf',valid,true],['damaged.pdf',Buffer.from('invalid synthetic PDF'),false]]){
  const path=join(root,name);
  await writeFile(path,bytes,{flag:'wx'});
  try {
    const child=spawnSync(exe,[],{input:JSON.stringify({version:1,path}),encoding:'utf8',timeout:30000,
      env:{SystemRoot:process.env.SystemRoot,WINDIR:process.env.WINDIR,TEMP:root,TMP:root}});
    assert.equal(child.status,0);
    const reply=JSON.parse(child.stdout);
    assert.equal(reply.ok,true);
    if(validInput){assert.equal(reply.data.reports.length,1);assert.ok(reply.data.reports[0].text.includes(synthetic));}
    else {assert.equal(reply.data.reports.length,0);assert.equal(reply.data.failures.length,1);}
    assert.equal(digest(await readFile(path)),digest(bytes));
    checks.push({name,status:'PASS',sha256:digest(bytes)});
  } catch(error){checks.push({name,status:'FAIL',reason:String(error.message).slice(0,180)});}
}
await writeFile(join(process.env.RC_EVIDENCE,'record.json'),JSON.stringify({layer:'installed native helper',checks},null,2));
if(checks.some(c=>c.status==='FAIL'))process.exitCode=1;
