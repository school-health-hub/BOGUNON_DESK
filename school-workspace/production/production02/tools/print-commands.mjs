/** Approval preparation only: emits argument arrays, never spawns psql or opens a socket. */
import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
export function commandsFor(phase){
 const root='school-workspace/';
 const core="SET bogunon.workspace_target='xxownwxxajzrviuvvfiu';SET bogunon.workspace_plan='SCHOOL-09D-0:CLOSED';";
 const phases={preflight:['-f',root+'school09d0/sql/00-hosted-preflight-select.sql'],foundation:['-c',core,'-f',root+'school09d0/sql/01-install-closed-candidate.sql','-f',root+'school09d0/sql/02-postflight-select.sql'],instructor:['-c',"SET bogunon.h1_plan='REVIEW-CLOSED';",'-f',root+'hosted-h1/sql/01-instructor-addon-closed.sql'],mfa:['-c',"SET bogunon.admin_mfa_plan='REVIEW-CLOSED';",'-f',root+'admin-mfa/closed-candidate.sql'],'close-core':['-c',core,'-f',root+'school09d0/sql/03-emergency-close.sql'],'close-instructor':['-f',root+'hosted-h1/sql/02-emergency-close-addon.sql']};
 if(!Object.hasOwn(phases,phase))throw Error('unsupported_phase');
 return {executable:'psql',arguments:['-X','--set=ON_ERROR_STOP=1','--dbname=service=bogunon-workspace',...phases[phase]],requiresExplicitProductionApproval:phase!=='preflight',endpoint:'xxownwxxajzrviuvvfiu',executionPerformed:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const root=resolve(import.meta.dirname,'../../../..'),lock=JSON.parse(await readFile(resolve(root,'school-workspace/production/install-lock.json'),'utf8'));
 for(const f of lock.files)if(createHash('sha256').update(await readFile(resolve(root,f.path))).digest('hex')!==f.sha256)throw Error('sql_hash_mismatch');
 console.log(JSON.stringify(commandsFor(process.argv[2]??'preflight'),null,2));
}
