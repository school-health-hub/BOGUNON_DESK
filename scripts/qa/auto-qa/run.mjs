import {execFileSync,spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';

const baseline='8a1d8bb79284c20c062c38675acca9e11b7f9171';
const areas=[
 ['desktop','바탕화면 위젯·시계',/widget|clock|desktop/i,['src/components/dashboard/DesktopWidgetLayout.test.tsx','modern-rose-widgets.test.tsx']],
 ['calendar','달력·일정',/calendar|schedule/i,['src/widgets/CalendarWidget.test.ts','local-calendar-ui.test.tsx']],
 ['today','오늘의 보건실·오늘의 보건업무',/today|summarywidget/i,['src/widgets/TodaySummaryWidget.test.tsx','src/widgets/todayTaskNavigation.test.ts']],
 ['tasks','할 일',/task|work-item/i,['local-tasks-ui.test.tsx','local-tasks-store.test.ts']],
 ['memo','빠른 메모',/memo/i,['quick-memo-surface.test.tsx','memo-ipc.test.ts']],
 ['launcher','Dock·Launcher',/dock|launcher/i,['workspace-dock-modal.test.tsx','compact-school-launcher.test.tsx']],
 ['official','공문작업실',/official/i,['official-document-files-ui.test.tsx','official-document-privacyGuard.test.ts']],
 ['newsletter','보건소식지 제작소',/newsletter/i,['newsletter-b-integration.test.ts','newsletter-b-ui.test.tsx']],
 ['purchase','Purchase Helper',/purchase/i,['purchase-save-preservation.test.tsx','purchase-export-ui.test.tsx']],
 ['finder','교육영상 Finder',/finder|education-video/i,['finder-search-ui.test.tsx','finder-v2-compat.test.ts']],
 ['inventory','Inventory',/inventory/i,['inventory-workspace.test.tsx','inventory-store.test.ts']],
 ['finance','Finance',/finance/i,['finance-ui.test.tsx','finance-ipc.test.ts']],
 ['record','생활기록부 도우미',/record-helper|student-record/i,['record-helper-ui.test.tsx','record-helper.test.ts']],
 ['sudari','수다리',/sudari|skill|writer/i,['compact-workspace.test.tsx','skills-engine.test.ts','sudari-panel-placement.test.ts']],
 ['settings','사용자 설정',/settings|preference|store/i,['widget-selection-layout.test.tsx','src/dashboard/storage.test.ts']],
 ['account','계정 연결',/account|auth|vault/i,['account-ui.test.tsx','account.test.ts']],
 ['exit','업데이트·종료 보호',/update|exit/i,['update-ui.test.tsx','update-work-guard.test.tsx']],
 ['boundary','IPC·AI 안전·소유권',/preload|ipc|authority|permission/i,['ai-safety-preload-contract.test.ts','ai-safety-integration.test.ts']]
].map(([id,name,pattern,files])=>({id,name,pattern,files:files.map(f=>f.includes('/')?f:'electron-p0/tests/'+f)}));
const args=process.argv.slice(2);
const option=key=>args.find(a=>a.startsWith('--'+key+'='))?.split('=')[1];
const base=option('base')??baseline;
const git=(...argv)=>execFileSync('git',argv,{encoding:'utf8'}).trim();
const changed=git('diff','--name-only',base,'HEAD','--').split('\n').filter(Boolean);
const product=changed.filter(f=>!/^((docs|scripts\/qa|\.github\/workflows)\/|AGENTS\.md$|BETA19-)/.test(f));
const runtime=product.filter(f=>!f.includes('/tests/')&&!/\.test\.[cm]?[jt]sx?$/.test(f));
const common=runtime.some(f=>/main\.mts|P0App|package(-lock)?\.json|protocol\.ts|PaletteApp|bridge\.d\.ts|preload\.cts/.test(f)||!areas.some(a=>a.pattern.test(f)));
const requested=option('areas')?.split(',');
if(requested?.some(id=>!areas.some(a=>a.id===id)))throw Error('Unknown area');
const selected=areas.filter(a=>requested?requested.includes(a.id):common||product.some(f=>a.pattern.test(f)));
for(const a of areas)for(const f of a.files)if(!existsSync(f))throw Error('Missing suite '+f);
const report={source:git('rev-parse','HEAD'),base:git('rev-parse',base),changed,product:runtime,common,inventory:areas.map(({id,name,files})=>({id,name,files})),selected:selected.map(a=>a.id),checks:[]};
function run(name,file,argv) {
 const r=spawnSync(process.execPath,[file,...argv],{stdio:'inherit'});
 report.checks.push({name,status:r.status===0?'PASS':'FAIL',exit:r.status});
}
if(args.includes('--run')){
 if(runtime.length || args.includes('--types'))for(const config of ['electron-p0/tsconfig.json','electron-p0/tsconfig.renderer.json'])
  run(config,'node_modules/typescript/bin/tsc',['--noEmit','-p',config]);
 for(const area of selected)run(area.id,'node_modules/vitest/vitest.mjs',['run',...area.files,'--no-file-parallelism','--maxWorkers=1']);
}
const output=option('out');
if(output){mkdirSync(dirname(resolve(output)),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2));}
console.log(JSON.stringify(report,null,2));
if(report.checks.some(c=>c.status==='FAIL'))process.exitCode=1;
