const {readFileSync,existsSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
module.exports=async context=>{
 const distribution=JSON.parse(readFileSync('build/electron-p0-app/distribution.json','utf8'));
 if(distribution.channel!=='store'||distribution.finance!==false)throw Error('Store distribution metadata required');
 if((context.packager.config.win?.extraResources??[]).some(r=>JSON.stringify(r).includes('my-finance')))throw Error('Finance resource selected');
 await (await import('./record-package.mjs')).verifyRecordPackage('build/record-helper-cli',context.electronPlatformName);
 await (await import('./chatgpt-package.mjs')).verifyChatGptPackage('build/chatgpt-auth-cli',context.electronPlatformName);
 for(const cli of ['purchase-excel-cli','official-document-cli'])if(!existsSync('build/'+cli+'/'+cli+'.exe'))throw Error('Required native helper missing');
 execFileSync(process.execPath,['scripts/electron-p0/check-ocr-package.mjs'],{stdio:'inherit'});
 execFileSync(process.execPath,['--test','scripts/electron-p0/runtime-package.test.mjs'],{stdio:'inherit'});
 await (await import('./store-audit.mjs')).auditStore('build/electron-p0-app');
};
