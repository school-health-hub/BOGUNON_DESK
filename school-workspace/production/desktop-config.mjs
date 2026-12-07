/** Writes only publishable configuration into a NEW post-freeze build directory. No activation by default. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const input=process.argv[2],output=process.argv[3];if(!input||!output)throw Error('input_and_new_build_directory_required');
const c=JSON.parse(await readFile(input,'utf8'));
if(Object.keys(c).sort().join()!=='enabled,origin,projectRef,publicKey'||c.projectRef!=='xxownwxxajzrviuvvfiu'||c.origin!=='https://xxownwxxajzrviuvvfiu.supabase.co'||typeof c.enabled!=='boolean'||c.enabled&&!/^sb_publishable_[A-Za-z0-9_-]+$/.test(c.publicKey))throw Error('invalid_desktop_deployment_configuration');
await mkdir(join(resolve(output),'main'),{recursive:true});await writeFile(join(resolve(output),'main/workspace-production.json'),JSON.stringify(c),{flag:'wx'});
