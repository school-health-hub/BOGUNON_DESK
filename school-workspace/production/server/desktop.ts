import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {H1Http} from '../../hosted-h1/server/http.js';
import {H1Auth} from '../../hosted-h1/server/auth.js';
import {createH1Runtime} from '../../hosted-h1/server/runtime.js';
import {FileSessionBlob,WindowsSessionVault,type SafeStoragePort} from '../../auth/electron/vault.js';
import {PROJECT_REF,httpConfig} from './config.js';
export interface DesktopDeployment {enabled:true;projectRef:typeof PROJECT_REF;origin:string;publicKey:string}
/** Only the packaged deployment file selects production. No QA flag activates this path. */
export async function readDesktopDeployment(appPath:string):Promise<DesktopDeployment|undefined>{
  try{
    const data=await readFile(join(appPath,'main','workspace-production.json'),'utf8');if(data.length>4096)throw Error();const c=JSON.parse(data);
    if(c.enabled!==true)return undefined;
    if(Object.keys(c).sort().join()!=='enabled,origin,projectRef,publicKey')throw Error();
    httpConfig(c);return c;
  }catch{return undefined;}
}
export async function createDesktopProduction(c:DesktopDeployment,safeStorage:SafeStoragePort,profile:string,open:(url:string)=>Promise<void>){
  httpConfig(c);const vault=new WindowsSessionVault(safeStorage,new FileSessionBlob(join(profile,'workspace-auth-production')));
  const auth=new H1Auth(new H1Http(httpConfig(c)),vault,open);await auth.restore();return createH1Runtime(auth);
}
