import { execFileSync } from 'node:child_process';
import { mkdir,copyFile,writeFile,readFile,lstat,rm } from 'node:fs/promises';
const run=(args)=>execFileSync(process.execPath,args,{stdio:'inherit'});
run(['scripts/electron-p0/build-ocr.mjs']);
await import('./bundle-sudari-projection.mjs');
run(['node_modules/typescript/bin/tsc','-p','electron-p0/tsconfig.json']);
run(['node_modules/typescript/bin/tsc','-p','electron-p0/tsconfig.renderer.json']);
run(['node_modules/typescript/bin/tsc','-p','electron-p0/tsconfig.tests.json']);
run(['scripts/electron-p0/bundle-newsletter-validation.mjs']);
run(['scripts/electron-p0/bundle-finished-newsletter.mjs']);
// Root app intentionally has no runtime npm dependencies. Bundle this strict shared validator for Main.
const {build:bundleHealth}=await import('vite');
await bundleHealth({configFile:false,publicDir:false,logLevel:'warn',build:{target:'node24',outDir:'build/electron-p0-app',emptyOutDir:false,copyPublicDir:false,minify:false,lib:{entry:'electron-p0/workspace-health-protocol.ts',formats:['es'],fileName:()=> 'workspace-health-protocol.js'}}});
run(['node_modules/vite/bin/vite.js','build','--config','electron-p0/vite.account.config.ts']);
run(['node_modules/vite/bin/vite.js','build','--config','school-workspace/production/deploy/vite.desktop.config.ts']);
run(['node_modules/vite/bin/vite.js','build','--config','electron-p0/vite.instructor.config.ts']);
run(['node_modules/vite/bin/vite.js','build','--config','electron-p0/vite.config.ts']);
await mkdir('build/electron-p0-app',{recursive:true});
await copyFile('electron-p0/package.json','build/electron-p0-app/package.json');
const { productOAuthFilename, readProductOAuthConfig } = await import('../../build/electron-p0-app/main/google-calendar/config.js');
const oauthDestination = 'build/electron-p0-app/' + productOAuthFilename;
const {GOOGLE_CALENDAR_ENABLED}=await import('../../build/electron-p0-app/calendar-release.js');
if(!GOOGLE_CALENDAR_ENABLED&&process.env.BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG)throw Error('Google Calendar configuration is excluded from this public release');
const oauthInput = GOOGLE_CALENDAR_ENABLED ? process.env.BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG : undefined;
if (process.env.BOGUNON_RELEASE_BUILD==='1' && GOOGLE_CALENDAR_ENABLED && !oauthInput)
  throw Error('Official build requires the approved Google Calendar product OAuth input');
if (oauthInput) {
  const config = await readProductOAuthConfig(oauthInput);
  if (!config) throw new Error('Invalid Google Calendar product OAuth release configuration');
  const serialized = JSON.stringify(config);
  try {
    await writeFile(oauthDestination, serialized, { flag: 'wx' });
  } catch (error) {
    if (error?.code !== 'EEXIST' || !await readProductOAuthConfig(oauthDestination) ||
        JSON.stringify(await readProductOAuthConfig(oauthDestination)) !== serialized) {
      throw new Error('Google Calendar OAuth output already exists or cannot be safely written. Use a fresh release output.');
    }
  }
} else {
  const existing = await lstat(oauthDestination).catch(error => {
    if (error?.code !== 'ENOENT') throw error;
    return undefined;
  });
  if (existing) throw new Error('Unexpected Google Calendar product OAuth configuration. Use a fresh release output.');
}

await copyFile('config/production-electron-update.json','build/electron-p0-app/update-config.json');
const {parseAccountConfig}=await import('../../build/electron-p0-app/main/account-network.js');
const production=JSON.parse(await readFile('config/production-supabase.json','utf8'));
const {loadEnv}=await import('vite');
const authEnv=loadEnv('production',process.cwd(),'VITE_SUPABASE_');
let matchingAuthOrigin=false;try{const candidate=new URL(authEnv.VITE_SUPABASE_URL?.trim()||production.origin);matchingAuthOrigin=candidate.protocol==='https:'&&candidate.origin===production.origin&&!candidate.username&&!candidate.password;}catch{}
const accountConfig=matchingAuthOrigin?parseAccountConfig({origin:production.origin,publishableKey:authEnv.VITE_SUPABASE_PUBLISHABLE_KEY}):null;
if(process.env.BOGUNON_RELEASE_BUILD==='1') (await import('./verify-release-account.mjs')).requirePublicAccount(accountConfig,production.origin,parseAccountConfig);
// Only the same public anon/publishable key accepted by Tauri; never embed service-role keys.
await writeFile('build/electron-p0-app/account-config.json',JSON.stringify(accountConfig??{origin:production.origin,publishableKey:''}));
console.log(`BOGUNON public auth configuration: ${accountConfig?'available':'missing or invalid (login disabled)'}`);
const sourceSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const dirty=!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim();
await writeFile('build/electron-p0-app/build-meta.json',JSON.stringify({sourceSha,dirty},null,2));

await copyFile('src-tauri/icons/32x32.png','build/electron-p0-app/tray.png');
await copyFile('src-tauri/icons/128x128@2x.png','build/electron-p0-app/app-icon.png');

// Retain the license for the bundled instructor XLSX worker in the existing ASAR main glob.
await copyFile('school-workspace/instructors/SHEETJS-LICENSE.txt','build/electron-p0-app/main/instructor-sheetjs-license.txt');

// Explicit separate Desktop deployment gate; never reuses the legacy direct-RPC configuration.
await copyFile('config/workspace-desktop.json','build/electron-p0-app/workspace-desktop.json');

const sudariAssetRoot='build/electron-p0-app/main/sudari-assets';
await mkdir(sudariAssetRoot,{recursive:true});
for(const file of ['PretendardVariable.woff2','OFL-1.1.txt']){
  await copyFile('src/newsletter/rendering/fonts/'+file,sudariAssetRoot+'/'+file);
}
await copyFile('electron-p0/renderer/palette/sudari/assets/greeting.png',sudariAssetRoot+'/greeting.png');

for(const file of ['pacifico-Pacifico-Regular.ttf','pacifico-OFL.txt']){
  await rm(sudariAssetRoot+'/'+file,{force:true});
}

for(const file of ['Sniglet-Regular.ttf','sniglet-OFL.txt']){
  await copyFile('scripts/qa/sudari-ux-03/fonts/'+file,sudariAssetRoot+'/'+file);
}
