// Packaging inspection only. No app execution, accounts, or profile access.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve,normalize} from 'node:path';
import {pathToFileURL} from 'node:url';
import {extractFile,listPackage} from '@electron/asar';
const fail=label=>{
 console.log('::error title=Package contract::'+label);
 throw Error('Package boundary: '+label+' (configuration values withheld)');
};
process.on('uncaughtExceptionMonitor',error=>{
 console.log('::error title=Package inspection error::'+
   (/^ENOENT|^ERR_/.test(error.code??'')?error.code+' '+(typeof error.path==='string'?error.path.replaceAll('\\','/').split('/').slice(-3).join('/'):''):error.name));
});
const check=(value,label)=>{if(!value)fail(label);};
const digest=b=>createHash('sha256').update(b).digest('hex');
const source=process.env.PRODUCT_SOURCE_SHA;
check(source===process.env.GITHUB_SHA,'source pin');
const resume=process.env.B22_RESUME==='true';
const staged=resume?process.env.MRC_PORTABLE_ASAR:'release-electron-p0/win-unpacked/resources/app.asar';
const nativeHashes=resume?Object.fromEntries((await readFile(join(process.env.GOOGLE_PRODUCT_ROOT,'export/NATIVE-SHA256SUMS.txt'),'utf8')).trim().split(/\r?\n/).map(line=>{const [hash,file]=line.trim().split(/\s+/);return [file,hash.toLowerCase()];})):{};
const expected=JSON.parse(await readFile(process.env.BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG,'utf8'));
const compiled=['desktop-surface-protocol.js','school-launcher.js','main/school-address-defaults.js','main/school-profile.js','main/account-ipc.js','main/desktop-surface-domain.js','main/bogunon-calendar-ipc.js','main/workspace-desktop-client.js','main/workspace-desktop.js','main/google-calendar/oauth.js','main/google-calendar/write-ipc.js','main/work-items-http.js','main/sudari-projection.cjs','main/sudari-assistant.js','preload/palette-preload.cjs','preload/preload.cjs'];
const reports=[];
const {sudariProviderStates}=await import(pathToFileURL(resolve('build/electron-p0-app/main/sudari-provider-state.js')).href);
const emptyApi={connected:false,provider:null,model:null,busy:false};
const eligible={accountId:'fixture',phase:'ready',planUsageEnabled:true,model:'fixture',models:[{id:'fixture'}],busy:false};
const state=(chat,loaded=true)=>sudariProviderStates(emptyApi,chat,loaded)[0];
check(state(eligible).execution==='ready','packaged Provider readiness');
check(state(eligible,false).reason==='LEGACY_BLOCKED','missing addon fail closed');
check(state({...eligible,phase:'reauthentication-required'}).reason==='AUTH_EXPIRED','expired auth blocked');
check(state({...eligible,planUsageEnabled:false,phase:'permission-required'}).reason==='PLAN_REQUIRED','missing permission blocked');
for(const kind of ['PORTABLE','NSIS']){
 const asar=process.env['MRC_'+kind+'_ASAR'];check(!!asar,'embedded ASAR location');
 check(digest(await readFile(asar))===digest(await readFile(staged)),'embedded ASAR parity');
 const entries=listPackage(asar).map(p=>p.replaceAll('\\','/').replace(/^\//,''));
 const get=p=>extractFile(asar,normalize(p));
 const meta=JSON.parse(get('build-meta.json').toString()),pkg=JSON.parse(get('package.json').toString());
 check(meta.sourceSha===source&&meta.dirty===false&&pkg.version==='2.0.0-beta.25','source/version/clean');
 check(entries.filter(p=>p==='google-calendar-product-oauth.json').length===1&&!entries.includes('google-calendar-oauth.json'),'OAuth product/QA boundary');
 check(JSON.stringify(JSON.parse(get('google-calendar-product-oauth.json').toString()))===JSON.stringify(expected),'approved OAuth equality');
 check(/GOOGLE_CALENDAR_ENABLED\s*=\s*true/.test(get('calendar-release.js').toString()),'Google Calendar capability');
 const scopes=get('main/google-calendar/oauth.js').toString().match(/export const googleScopes = \[([^\]]+)\]/)?.[1]?.match(/'[^']+'/g)?.map(value=>value.slice(1,-1));
 check(JSON.stringify(scopes)===JSON.stringify(['openid','email','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/calendar.events']),'approved scope list');
 const syncSource=get('main/work-items-http.js').toString();
 check(syncSource.includes('https://app.bogunon.com')&&syncSource.includes("redirect: 'error'"),'official sync origin and redirect guard');
 check(!entries.includes('desk17-sync-config.json'),'sync remains disabled by default');
 const account=JSON.parse(get('account-config.json').toString());
 const production=JSON.parse(await readFile('config/production-supabase.json','utf8'));
 check(account.origin===production.origin&&!!account.publishableKey,'BOGUNON public account config');
 check(JSON.stringify(JSON.parse(get('workspace-desktop.json').toString()))===JSON.stringify(JSON.parse(await readFile('config/workspace-desktop.json','utf8'))),'workspace Gate config parity');
 check(JSON.parse(get('workspace-desktop.json').toString()).enabled===true,'workspace Gate enabled');
 check(JSON.stringify(JSON.parse(get('update-config.json').toString()))===JSON.stringify(JSON.parse(await readFile('config/production-electron-update.json','utf8'))),'update feed unchanged');
 for(const p of compiled){
  const module=get(p);
  check(module.length>0,'compiled module present '+p);
  if(!resume)check(digest(module)===digest(await readFile(join('build/electron-p0-app',p))),'compiled module parity '+p);
 }
 check(get('main/school-address-defaults.js').toString().includes('official-source-reviewed'),'verified-only school address defaults');
 check(get('main/desktop-surface-domain.js').toString().includes('modern-rose-c'),'C starter profile');
 const js=entries.filter(p=>p.startsWith('renderer/assets/')&&p.endsWith('.js'));
 const css=entries.filter(p=>p.startsWith('renderer/assets/')&&p.endsWith('.css'));
 const allJs=js.map(p=>get(p).toString()).join('\n'),allCss=css.map(p=>get(p).toString()).join('\n');
 for(const token of ['mrc-clock','mrc-summary','mrc-calendar','mrc-tasks','modern-rose-workspace'])check(allJs.includes(token)&&allCss.includes(token),'C Renderer '+token);
 check(allJs.includes('CompactSchoolLauncher')||allJs.includes('학교 업무 시스템'),'Compact Launcher Renderer');
 for(const name of ['main/finance-ipc.js','workspace-health-protocol.js','renderer/palette/index.html','renderer/index.html','main/workspace-production.js'])get(name);
 check(digest(await readFile(join(asar,'..','update-helper','bogunon-update-helper.exe')))===digest(await readFile('build/update-helper/bogunon-update-helper.exe')),'update helper parity');
 const native={};for(const cli of ['my-finance-cli','purchase-excel-cli','official-document-cli','chatgpt-auth-cli','record-helper-cli']){
  const bytes=await readFile(join(asar,'..',cli,cli+'.exe'));check(digest(bytes)===(resume?nativeHashes[cli+'.exe']:digest(await readFile(join('build',cli,cli+'.exe')))),'native parity '+cli);native[cli]=digest(bytes);
 }
 check(get('update-config.json').equals(await readFile('config/production-electron-update.json')),'exact approved update configuration');
 check(!entries.some(p=>/b22-qa|test-channel|host\.pem|ca\.key/.test(p)),'QA update channel files excluded');
 check(!/BOGUNON_B22_TEST_CHANNEL|B22 Disposable QA Root|setDefaultCACertificates/.test(get('main/main.mjs').toString()),'QA trust bootstrap excluded');
 check(allJs.includes('sudari-update-panel')&&get('preload/palette-preload.cjs').toString().includes('p0:sudari:update:status'),'SUDARI update UI and bridge included');
 const update=JSON.parse(get('update-config.json').toString());
 const registry=JSON.parse(await readFile('config/beta18-update-key.json','utf8'));
 check(digest((await import('node:crypto')).createPublicKey(update.publicKeyPem).export({type:'spki',format:'der'}))===registry.fingerprint,'new Ed25519 fingerprint');
 check(registry.fingerprint==='5a668acacf646ea5b238a69b2aff896374a3f14a1f9f2a0ddd338e585ba43bdf','approved fingerprint');
 check(!entries.some(p=>/ed25519-recovery|signing-verification|(?:^|\/)\.env(?:$|\.)/.test(p)),'no key backup or environment files');
 for(const file of ['task-links.js','finished-newsletter-protocol.js','newsletter-zod.js','main/sudari-settings.js','main/sudari-fullscreen.js','main/finished-newsletter-ipc.js','main/finished-newsletter.js'])get(file);
 const sprites={};
 for(const name of ['all-done','focus','goodbye','greeting','idle','reminder','success','update','urgent']){
  const original=digest(await readFile('electron-p0/renderer/palette/sudari/assets/'+name+'.png'));
  check(entries.some(p=>p.startsWith('renderer/')&&p.endsWith('.png')&&digest(get(p))===original),'official sprite '+name);sprites[name]=original;
 }
 for(const token of ['newsletter-method-card','finished-workarea'])check(allJs.includes(token)&&allCss.includes(token),'newsletter UI '+token);
 if(!resume)for(const file of ['main/update-service.js','main/main.mjs','main/account-vault.js','main/finished-newsletter.js','main/finished-newsletter-ipc.js'])check(digest(get(file))===digest(await readFile(join('build/electron-p0-app',file))),'guard/runtime parity '+file);
 const pin=JSON.parse(get('main/chatgpt-native-integrity.json').toString());
 check(pin.format===1&&pin.sourceSha===source&&pin.sha256==='f64edff46c75306ba40c9b66211fc25f1824eee8b4037bad49875d442d407073','approved addon source/hash');
 check(digest(await readFile(join(asar,'..','chatgpt-main','chatgpt_main.node')))===pin.sha256,'embedded native addon bytes');
 for(const file of ['Sniglet-Regular.ttf','sniglet-OFL.txt']){
  check(get('main/sudari-assets/'+file).equals(await readFile('scripts/qa/sudari-ux-03/fonts/'+file)),'approved '+file);
 }
 check(!entries.some(p=>/pacifico|sudari-live|synthetic-transport/i.test(p)),'unapproved font and QA transport excluded');
 check(digest(get('main/sudari-provider-state.js'))===digest(await readFile('build/electron-p0-app/main/sudari-provider-state.js')),'embedded Provider readiness parity');
 const wordmark=get('main/sudari-assistant-html.js').toString();
 check(wordmark.includes('400 27px SudariWordmark')&&wordmark.includes('letter-spacing:1.1px'),'approved Sniglet geometry');
 check(!/BOGUNON-SUDARI-LIVE-01|request-used\.json|sudari-fixture-token/.test(get('main/main.mjs').toString()),'LIVE generation limit excluded');
 const resources=join(asar,'..');
 const {verifyOcrRuntime}=await import(pathToFileURL(resolve('build/electron-p0-app/main/purchase-image-ocr.js')).href);
 await verifyOcrRuntime(resources+'/purchase-ocr');
 reports.push({kind,status:'PASS',sourceSha:source,dirty:false,version:pkg.version,asarSha256:digest(await readFile(asar)),embeddedAsarMatchesStaged:!resume,embeddedAsarMatchesEachOther:true,originalStagedComparison:resume?'Original runner ended; immutable EXE hash/source binding reused':'PASS',modernRoseC:true,schoolAddressAutofill:true,compactLauncher:true,approvedOAuthConfigMatches:true,qaOAuthExcluded:true,googleCalendarEnabled:true,bogunonAccountConfigured:true,workspaceGateEnabled:true,finance:true,updateFeedUnchanged:true,newPublicKeyFingerprint:registry.fingerprint,sprites,finishedNewsletter:true,taskLinks:true,pdfZodRuntime:'verified in isolated emitted graph',privateKeyBackupExcluded:true,native,ocrVerified:true,configurationValuesLogged:false,actualWindowsGUI:'NOT RUN',osDpi:'NOT RUN',liveOAuth:'NOT RUN',installationUpdate:'NOT RUN'});
}
await writeFile(join(process.env.GOOGLE_PRODUCT_ROOT,'export/BETA25-PACKAGE.json'),JSON.stringify({status:'PASS',sourceSha:source,controllerSha:process.env.GITHUB_SHA,checks:reports},null,2));
console.log('BETA25_PACKAGE_RESULT '+JSON.stringify({status:'PASS',sourceSha:source,checks:reports}));
