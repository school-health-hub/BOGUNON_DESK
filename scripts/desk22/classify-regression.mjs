import {readFile,writeFile} from 'node:fs/promises';

const [baselinePath,b1Path,outputPath]=process.argv.slice(2);if(!baselinePath||!b1Path||!outputPath)throw Error('usage: baseline.json b1.json output.json');
const load=async path=>JSON.parse(await readFile(path,'utf8'));
const environment=/UPDATE_QA_TEMP|Electron failed to install|Downloading Electron binary|fetch failed|ECONNREFUSED|ENOTFOUND|EAI_AGAIN|runner image|toolchain/i;
const collect=value=>{const map=new Map();for(const file of value.testResults??[]){const assertions=file.assertionResults??[];if(!assertions.length&&file.status==='failed')map.set(`SUITE: ${file.name}`,{status:'failed',message:(file.message??'').slice(0,4000)});for(const item of assertions){const name=item.fullName??`${file.name} :: ${item.title}`;map.set(name,{status:item.status,message:(item.failureMessages??[]).join('\n').slice(0,4000)});}}return map;};
const baseline=await load(baselinePath),b1=await load(b1Path),a=collect(baseline),b=collect(b1),names=[...new Set([...a.keys(),...b.keys()])].sort(),items=[];
for(const name of names){const before=a.get(name),after=b.get(name);if(before?.status!=='failed'&&after?.status!=='failed')continue;let classification='UNRESOLVED',reason='Result is absent from one side or cannot be compared.';
 if(after?.status==='failed'&&environment.test(after.message)){classification='ENVIRONMENT';reason='B1 failure message identifies a runner/dependency/environment prerequisite.';}
 else if(before?.status==='failed'&&after?.status==='failed'){classification='BASELINE_EXISTING';reason='The same named test or suite fails at beta.24 and B1 under the same runner preparation.';}
 else if(before?.status!=='failed'&&after?.status==='failed'){classification='DESK22_NEW_REGRESSION';reason='The test passes at beta.24 but fails at B1 under matched conditions.';}
 else if(before?.status==='failed'&&after?.status!=='failed'){classification='BASELINE_EXISTING';reason='The beta.24 failure is absent from B1; it is not a new regression.';}
 items.push({name,baseline:before??{status:'not-run',message:''},b1:after??{status:'not-run',message:''},classification,reason});
}
const counts=Object.fromEntries(['BASELINE_EXISTING','ENVIRONMENT','DESK22_NEW_REGRESSION','FLAKY','UNRESOLVED'].map(key=>[key,items.filter(x=>x.classification===key).length]));
const output={schemaVersion:1,baseline:{sha:'e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6',numTotalTests:baseline.numTotalTests,numPassedTests:baseline.numPassedTests,numFailedTests:baseline.numFailedTests,numPendingTests:baseline.numPendingTests},b1:{sha:'d07b123b02d2248ca6586160b1cb293969426bfb',numTotalTests:b1.numTotalTests,numPassedTests:b1.numPassedTests,numFailedTests:b1.numFailedTests,numPendingTests:b1.numPendingTests},counts,items};await writeFile(outputPath,`${JSON.stringify(output,null,2)}\n`);console.log(JSON.stringify({baseline:output.baseline,b1:output.b1,counts}));
