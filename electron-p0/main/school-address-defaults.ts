import {AdminStore} from './admin-store.js';
import {adminAddresses} from '../admin-protocol.js';
import {schoolAddressPreview,withSchoolAddresses} from '../school-launcher.js';
import type {SchoolInfo} from '../school-protocol.js';

/** Local defaults only: never launch sites or replace an existing address. */
export async function fillSchoolAddressDefaults(store:AdminStore,school:SchoolInfo,beforeWrite?:()=>Promise<void>){
 const current=await store.load();
 if(current.recovered)throw Error('Recovered addresses are read only');
 let next=current.document;
 for(const environment of ['school','evpn'] as const){
  // Build each environment from its own registered proposals, not the selected mode.
  const scoped=schoolAddressPreview(school,{...next,launcher:{environment,evpn:adminAddresses(next,'evpn'),...(next.launcher?.entryUrl?{entryUrl:next.launcher.entryUrl}:{})}});
  const missing=scoped.entries.filter(row=>!row.currentUrl&&row.proposed?.verification==='official-source-reviewed').map(row=>row.system);
  if(missing.length)next=withSchoolAddresses(next,scoped,missing);
 }
 if(JSON.stringify(next)===JSON.stringify(current.document))return;
 // Filling both environments must not change the user's active environment.
 next={...next,launcher:{...next.launcher!,environment:current.document.launcher?.environment??'school'}};
 await store.save(next,current.document.revision,beforeWrite);
}
