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
 const out=join(root,'release-'+label);
 fs.mkdirSync(out);
 const compiler=await req('app-builder-lib/out/toolsets/windows.js').getMakeNsisPath();
 const file=join(root,label+'.nsi');
 fs.writeFileSync(file,[
  'Unicode true',
  'Name "'+productName+'"',
  'RequestExecutionLevel user',
  'InstallDir "$LOCALAPPDATA\\Programs\\'+productName+'"',
  'OutFile "'+join(out,'BOGUNON-UPDATE-QA-Setup-'+version+'-x64.exe')+'"',
  'Section',
  'SetOutPath "$INSTDIR"',
  'SetOverwrite on',
  'File "'+join(dir,productName+'.exe')+'"',
  'WriteUninstaller "$INSTDIR\\Uninstall.exe"',
  'SectionEnd',
  'Section "Uninstall"',
  'Delete "$INSTDIR\\'+productName+'.exe"',
  'Delete "$INSTDIR\\Uninstall.exe"',
  'SectionEnd'
 ].join('\r\n'));
 execFileSync(compiler.path,[file],{stdio:'inherit',env:{...process.env,...compiler.env}});
}
