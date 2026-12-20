import fs from 'node:fs';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
const req=createRequire(resolve('package.json'));
const r=req('resedit');
const root=process.env.UPDATE_QA_NSIS_ROOT;
const productName='BOGUNON UPDATE ISOLATED QA';
for(const [label,n] of [['a',90],['b',91]]){
 const version='2.0.0-beta.'+n;
 const dir=join(root,label);
 fs.mkdirSync(dir,{recursive:true});
 const cs=join(root,'fixture'+label+'.cs');
 fs.writeFileSync(cs,'using System.Reflection; [assembly: AssemblyVersion("2.0.0.'+n+'")] class QA { static void Main() {} }');
 execFileSync(join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),['/nologo','/target:winexe','/out:'+join(dir,'fixture.exe'),cs]);
 const pe=r.NtExecutable.from(fs.readFileSync(join(dir,'fixture.exe')));
 const resources=r.NtExecutableResource.from(pe);
 for(const info of r.Resource.VersionInfo.fromEntries(resources.entries)){
 for(const lang of info.getAllLanguagesForStringValues())info.setStringValues(lang,{FileVersion:version,ProductVersion:version,ProductName:productName});
 info.outputToResourceEntries(resources.entries);}
 resources.outputResource(pe);
 fs.renameSync(join(dir,'fixture.exe'),join(dir,productName+'.exe'));
 fs.writeFileSync(join(dir,productName+'.exe'),Buffer.from(pe.generate()));
 const app=join(dir,'resources/app');fs.mkdirSync(app,{recursive:true});
 const pkg={name:'isolated-updater-qa',version,main:'main.js',description:'QA',author:'QA'};
 fs.writeFileSync(join(app,'package.json'),JSON.stringify(pkg));
 fs.writeFileSync(join(app,'main.js'),"require('electron').app.quit()");
 const project=join(root,'fixture'+label);fs.mkdirSync(project);
 fs.writeFileSync(join(project,'package.json'),JSON.stringify(pkg));
 const config={electronVersion:req('electron/package.json').version,appId:'kr.sungandi.schoolhealthdesk.updateisolatedqa',productName,directories:{output:join(root,'release-'+label)},win:{signAndEditExecutable:false},nsis:{oneClick:false,perMachine:false,allowElevation:false,allowToChangeInstallationDirectory:false,deleteAppDataOnUninstall:false,shortcutName:productName,uninstallDisplayName:productName,runAfterFinish:false,artifactName:'BOGUNON-UPDATE-QA-Setup-'+version+'-x64.exe'},compression:'normal'};
 fs.writeFileSync(join(project,'builder.json'),JSON.stringify(config));
 execFileSync(process.execPath,[resolve('node_modules/electron-builder/cli.js'),'--config','builder.json','--prepackaged',dir,'--win','nsis','--x64','--publish','never'],{cwd:project,stdio:'inherit'});
}
