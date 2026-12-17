import {afterEach,expect,it,vi} from 'vitest';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {AdminStore} from '../main/admin-store';
import {SchoolProfileStore,createSchoolHandlers} from '../main/school-profile';
import {createAccountHandlers} from '../main/account-ipc';
import type {AccountService} from '../main/account-service';
import {fillSchoolAddressDefaults} from '../main/school-address-defaults';
import {emptyAdmin,adminAddresses} from '../admin-protocol';
import * as launcher from '../school-launcher';
import type {SchoolInfo} from '../school-protocol';
const school:SchoolInfo={officeCode:'B10',officeName:'서울특별시교육청',schoolCode:'1000001',schoolName:'합성학교'};
const roots:string[]=[];
afterEach(async()=>{vi.restoreAllMocks();for(const root of roots.splice(0))await rm(root,{recursive:true,force:true});});
async function fixture(){const root=await mkdtemp(join(tmpdir(),'school-defaults-'));roots.push(root);const admin=new AdminStore(join(root,'admin'));return {root,admin};}
it('fills both environments on school save, preserves existing URLs, preferences and drafts, and persists on reload',async()=>{
 const {root,admin}=await fixture();const initial={...emptyAdmin(),drafts:[{id:'synthetic',system:'neis' as const,kind:'연가' as const,startDate:'2026-12-12',endDate:'2026-12-12',startTime:'09:00',endTime:'18:00',reason:'합성',text:'보존할 합성 원고'}],shortcuts:{portal:true,neis:false,edufine:true,evpn:false},systems:{portal:'https://custom.eduptl.kr/',neis:'',edufine:''},launcher:{environment:'evpn' as const,evpn:{portal:'',neis:'https://remote.eduptl.kr/',edufine:''},entryUrl:'https://evpn.custom.go.kr/'}};
 await admin.save(initial,0);
 const profile=new SchoolProfileStore(join(root,'school'),undefined,(school,guard)=>fillSchoolAddressDefaults(admin,school,guard));
 expect(await profile.save(school,0)).toMatchObject({addressDefaults:'ready'});
 const saved=(await admin.load()).document;
 expect(saved.systems).toEqual({portal:'https://custom.eduptl.kr/',neis:'https://sen.neis.go.kr/',edufine:'https://klef.sen.go.kr/keris_ui/main.do'});
 expect(adminAddresses(saved,'evpn')).toEqual({portal:'https://sen.eduptl.kr/',neis:'https://remote.eduptl.kr/',edufine:'https://klef.sen.go.kr/keris_ui/main.do'});
 expect(saved.launcher?.entryUrl).toBe('https://evpn.custom.go.kr/');expect(saved.launcher?.environment).toBe('evpn');
 expect(saved.shortcuts).toEqual(initial.shortcuts);expect(saved.drafts).toEqual(initial.drafts);expect(saved.templates).toEqual(initial.templates);
 expect((await new AdminStore(join(root,'admin')).load()).document).toEqual(saved);
 const revision=saved.revision;await profile.save(school,1);expect((await admin.load()).document.revision).toBe(revision);
});
it('leaves all unconfirmed office defaults empty rather than inferring URLs',async()=>{
 const {admin}=await fixture();await fillSchoolAddressDefaults(admin,{...school,officeCode:'C10',officeName:'부산광역시교육청'});
 const document=(await admin.load()).document;expect(document.launcher?.entryUrl).toBeUndefined();expect(document.systems.portal).toBe('');expect(adminAddresses(document,'evpn').neis).toBe('');
 expect(document.systems.edufine).toBe('');expect(adminAddresses(document,'evpn').edufine).toBe('');
});
it('does not report address success when filling fails; school remains saved and can be reapplied',async()=>{
 const {root,admin}=await fixture();let fail=true;
 const failing=new AdminStore(join(root,'admin'),async()=>{throw Error('synthetic write failure');});
 const profile=new SchoolProfileStore(join(root,'school'),undefined,(selected,guard)=>fillSchoolAddressDefaults(fail?failing:admin,selected,guard));
 expect(await profile.save(school,0)).toMatchObject({addressDefaults:'failed',document:{school}});
 expect((await profile.load()).document.school).toEqual(school);
 expect((await admin.load()).document.revision).toBe(0);fail=false;
 expect(await profile.save(school,1)).toMatchObject({addressDefaults:'ready'});
 expect((await admin.load()).document.systems.portal).toBe('https://sen.eduptl.kr/');
});
it('does not fill addresses if school writing fails or the guard cancels',async()=>{
 const {root,admin}=await fixture();const fill=vi.fn();const failed=new SchoolProfileStore(join(root,'school'),async()=>{throw Error('synthetic disk error');},fill);
 await expect(failed.save(school,0)).rejects.toThrow();expect(fill).not.toHaveBeenCalled();
 await expect(fillSchoolAddressDefaults(admin,school,async()=>{throw Error('canceled');})).rejects.toThrow();expect((await admin.load()).document.revision).toBe(0);
});
it('preserves a concurrent address save instead of overwriting it',async()=>{
 const {admin}=await fixture();
 const load=admin.load.bind(admin);
 vi.spyOn(admin,'load').mockImplementationOnce(async()=>{
  const snapshot=await load();
  await admin.save({...emptyAdmin(),systems:{portal:'https://custom.eduptl.kr/',neis:'',edufine:''}},0);
  return snapshot;
 });
 await expect(fillSchoolAddressDefaults(admin,school)).rejects.toThrow();
 expect((await admin.load()).document.systems.portal).toBe('https://custom.eduptl.kr/');
 expect((await admin.load()).document.systems.neis).toBe('');
});
it('leaves recovered administrative bytes untouched and reports partial school application',async()=>{
 const {root,admin}=await fixture();await admin.save(emptyAdmin(),0);await admin.save((await admin.load()).document,1);
 const primary=join(root,'admin','admin.json');await writeFile(primary,'SYNTHETIC CORRUPT');
 const profile=new SchoolProfileStore(join(root,'school'),undefined,(school,guard)=>fillSchoolAddressDefaults(admin,school,guard));
 expect(await profile.save(school,0)).toMatchObject({addressDefaults:'failed'});
 expect(await readFile(primary,'utf8')).toBe('SYNTHETIC CORRUPT');
});
it('reapplying an existing account school fills missing addresses through the authenticated handler',async()=>{
 const {root,admin}=await fixture();const schoolRoot=join(root,'school');await new SchoolProfileStore(schoolRoot).save(school,0);
 const profile=new SchoolProfileStore(schoolRoot,undefined,(selected,guard)=>fillSchoolAddressDefaults(admin,selected,guard));
 const frame={},contents={mainFrame:frame,getURL:()=> 'file:///synthetic'},event={sender:contents,senderFrame:frame};
 const service={schoolSnapshot:()=>({school,userId:'synthetic-user'}),guardSchool:vi.fn(),refresh:async()=>({revision:2,user:{id:'synthetic-user'},school})} as unknown as AccountService;
 const review=vi.fn(async(..._args:unknown[])=>true);const handlers=createAccountHandlers(contents,contents.getURL(),service,profile,review);
 expect(await handlers.applySchool(event,{accountRevision:1,expectedSchoolRevision:1})).toMatchObject({ok:true,data:{addressDefaults:'ready',document:{revision:2,school}}});
 const saved=(await admin.load()).document;expect(saved.systems.portal).toBe('https://sen.eduptl.kr/');expect(adminAddresses(saved,'evpn').portal).toBe('https://sen.eduptl.kr/');expect(saved.launcher?.entryUrl).toBe('https://evpn.sen.go.kr/');
 expect(review.mock.calls[0]?.[2]).toContain('이전 교육청');expect(service.guardSchool).toHaveBeenCalled();
});
it('NEIS search selection uses the same defaults writer without storing on search alone',async()=>{
 const {root,admin}=await fixture();const profile=new SchoolProfileStore(join(root,'school'),undefined,(selected,guard)=>fillSchoolAddressDefaults(admin,selected,guard));
 const frame={},contents={mainFrame:frame,getURL:()=> 'file:///synthetic'},event={sender:contents,senderFrame:frame};
 const handlers=createSchoolHandlers(contents,contents.getURL(),{store:profile,fetch:async()=>new Response(JSON.stringify({schoolInfo:[{head:[{list_total_count:1},{RESULT:{CODE:'INFO-000'}}]},{row:[{ATPT_OFCDC_SC_CODE:school.officeCode,ATPT_OFCDC_SC_NM:school.officeName,SD_SCHUL_CODE:school.schoolCode,SCHUL_NM:school.schoolName,SCHUL_KND_SC_NM:'합성',ORG_RDNMA:'합성'}]}]}),{headers:{'content-type':'application/json'}})});
 const search=await handlers.search(event,{name:'합성',officeCode:'B10'});if(!search.ok)throw Error('search failed');expect((await admin.load()).document.revision).toBe(0);
 expect(await handlers.select(event,{searchId:search.data.searchId,officeCode:'B10',schoolCode:school.schoolCode,expectedRevision:0})).toMatchObject({ok:true,data:{addressDefaults:'ready'}});
 const saved=(await admin.load()).document;expect(saved.systems.neis).toBe('https://sen.neis.go.kr/');expect(adminAddresses(saved,'evpn').edufine).toBe('https://klef.sen.go.kr/keris_ui/main.do');handlers.dispose();
});
it('honors distinct per-environment proposals rather than copying school URLs to eVPN',async()=>{
 const {admin}=await fixture();const preview=launcher.schoolAddressPreview;
 vi.spyOn(launcher,'schoolAddressPreview').mockImplementation((...args)=>{
  const result=preview(...args);return {...result,entries:result.entries.map(row=>result.environment==='evpn'&&row.system==='portal'?{...row,proposed:{...row.proposed!,url:'https://remote.eduptl.kr/'}}:row)};
 });
 await fillSchoolAddressDefaults(admin,school);const saved=(await admin.load()).document;
 expect(saved.systems.portal).toBe('https://sen.eduptl.kr/');expect(adminAddresses(saved,'evpn').portal).toBe('https://remote.eduptl.kr/');
});
