// @vitest-environment jsdom
import {it,expect,vi,afterEach,beforeAll} from 'vitest';import {cleanup,render,screen,fireEvent,waitFor,within} from '@testing-library/react';
import {mkdtemp,readFile,writeFile,rm,access} from 'node:fs/promises';import {join,resolve} from 'node:path';import {tmpdir} from 'node:os';
import {SchoolProfileProvider,SchoolInitialSetup,SchoolProfileSettings,SchoolLauncherProfile} from '../renderer/school-profile/SchoolProfile';import {SchoolAdmin} from '../renderer/school-admin/SchoolAdmin';
import {SchoolProfileStore,createSchoolHandlers} from '../main/school-profile';import {AdminStore} from '../main/admin-store';import {createAdminHandlers} from '../main/admin-ipc';import {ExcelService} from '../main/purchase-excel';import {emptyAdmin,type AdminBridge} from '../admin-protocol';import type {SchoolBridge,SchoolInfo} from '../school-protocol';
// This integration test exercises native adminReview; missing CLI is an environment failure,
// not a clipboard assertion failure. CI builds the locked original CLI before this suite.
const excelExecutable=process.env.PURCHASE_EXCEL_TEST_EXECUTABLE??resolve('tools/purchase-excel-cli/target/debug/purchase-excel-cli'+(process.platform==='win32'?'.exe':''));
beforeAll(async()=>{try{await access(excelExecutable);}catch{throw Error('Native Excel test prerequisite missing: run cargo build --locked --manifest-path tools/purchase-excel-cli/Cargo.toml before school-profile-ui tests');}});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
const first:SchoolInfo={officeCode:'B10',officeName:'서울특별시교육청',schoolCode:'1000001',schoolName:'합성초등학교'},second:SchoolInfo={officeCode:'J10',officeName:'경기도교육청',schoolCode:'2000001',schoolName:'합성중학교'};
async function setup(existing=true){
 const root=await mkdtemp(join(tmpdir(),'school-flow-')),store=new SchoolProfileStore(join(root,'school')),admin=new AdminStore(join(root,'admin')),frame={},contents={mainFrame:frame,getURL:()=> 'file:///synthetic'},event={sender:contents,senderFrame:frame};
 if(existing)await store.save(first,0);await admin.save({...emptyAdmin(),systems:{portal:'https://school.synthetic.eduptl.kr/',neis:'https://school.synthetic.neis.go.kr/',edufine:''},launcher:{environment:'school',evpn:{portal:'',neis:'https://evpn.synthetic.neis.go.kr/',edufine:''}}},0);
 const fetcher=vi.fn(async()=>new Response(JSON.stringify({schoolInfo:[{head:[{RESULT:{CODE:'INFO-000'}}]},{row:[{ATPT_OFCDC_SC_CODE:second.officeCode,ATPT_OFCDC_SC_NM:second.officeName,SD_SCHUL_CODE:second.schoolCode,SCHUL_NM:second.schoolName}]}]}),{headers:{'content-type':'application/json'}})),handlers=createSchoolHandlers(contents,contents.getURL(),{store,fetch:fetcher});
 const openExternal=vi.fn(async()=>{}),copy=vi.fn(async()=>{}),pick=vi.fn(async():Promise<string|undefined>=>undefined),excel=new ExcelService(excelExecutable,join(root,'tmp')),adminHandlers=createAdminHandlers(contents,contents.getURL(),{store:admin,excel,protectedRoot:root,pick,save:async()=>undefined,review:async()=>true,openExternal,copy,schoolProfile:()=>store.load()});
 const bind=(h:object)=>Object.fromEntries(Object.entries(h).filter(([key])=>!['dispose','flush'].includes(key)).map(([key,fn])=>[key,(...args:unknown[])=>fn(event,...args)]));const schoolApi=bind(handlers) as SchoolBridge;vi.stubGlobal('electronWork',{school:schoolApi,admin:bind(adminHandlers) as object as AdminBridge});const network=vi.fn(()=>{throw Error('Renderer network forbidden');});vi.stubGlobal('fetch',network);vi.spyOn(window,'confirm').mockReturnValue(true);
 return {root,store,admin,schoolApi,fetcher,openExternal,pick,copy,network,cleanup:async()=>{cleanup();handlers.dispose();adminHandlers.dispose();await store.flush();await admin.flush();await excel.flush();await rm(root,{recursive:true,force:true});}};
}
async function findSchool(scope:ReturnType<typeof within>){fireEvent.change(scope.getByLabelText('학교명'),{target:{value:'합성'}});fireEvent.click(scope.getByRole('button',{name:'NEIS 학교 검색'}));await scope.findByRole('button',{name:'학교 선택 · 합성중학교'});}
it('connects initial NEIS selection and explicit shortcut completion to the shared launcher address review',async()=>{
 const h=await setup(false);
 try{
  render(<SchoolProfileProvider><SchoolInitialSetup/><SchoolLauncherProfile onConfigure={()=>{}}/></SchoolProfileProvider>);
  const scope=within(await screen.findByRole('dialog',{name:'학교 초기 설정'}));
  expect(scope.getByLabelText('학교명')).toBeTruthy();
  await findSchool(scope);
  expect((await h.store.load()).document.school).toBeNull();
  fireEvent.click(scope.getByRole('button',{name:'학교 선택 · 합성중학교'}));
  await scope.findByRole('button',{name:'설정 완료'});
  expect((await h.store.load()).document.school).toEqual(second);
  // Address review belongs to the launcher/settings, not the compact initial setup.
  const launcher=within(screen.getByRole('region',{name:'행정 런처 학교 프로필'}));
  await launcher.findByText('초기값: https://goe.neis.go.kr');
  const neisChoice=launcher.getByLabelText('나이스 초기 주소 적용 선택') as HTMLInputElement;
  expect(neisChoice.checked).toBe(false);
  fireEvent.click(neisChoice);
  fireEvent.click(launcher.getByRole('button',{name:'선택한 초기 주소 확인 후 적용'}));
  await launcher.findByText('선택한 주소 저장을 완료했습니다. 학교·다른 환경·복무 초안·Excel 데이터는 유지했습니다.');
  expect((await h.admin.load()).document.systems.neis).toBe('https://goe.neis.go.kr/');
  expect((await h.admin.load()).document.systems.portal).toBe('https://school.synthetic.eduptl.kr/');
  fireEvent.click(scope.getByRole('button',{name:'설정 완료'}));
  await waitFor(()=>expect(screen.queryByRole('dialog',{name:'학교 초기 설정'})).toBeNull());
  expect(launcher.getByText(second.schoolName)).toBeTruthy();
  expect(h.network).not.toHaveBeenCalled();
 }finally{await h.cleanup();}
});
it('keeps original addresses, unsaved leave/URL text and real Excel review while the common school changes',async()=>{
 const h=await setup();try{const before=await readFile(join(h.root,'admin','admin.json'));const path=join(h.root,'synthetic.csv');await writeFile(path,'업무,수량\n합성 업무,2\n선택하지 않은 업무,99');h.pick.mockResolvedValue(path);render(<SchoolProfileProvider><SchoolAdmin onClose={()=>{}}/></SchoolProfileProvider>);await screen.findByText(/로컬 설정을 불러왔습니다/);await screen.findByText(first.schoolName);
 fireEvent.change(screen.getByLabelText('신청 사유'),{target:{value:'합성 미저장 사유'}});fireEvent.click(screen.getByRole('button',{name:'검토용 초안 만들기'}));fireEvent.change(screen.getByLabelText('복무 검토 본문'),{target:{value:'합성 직접 수정 원고'}});fireEvent.click(screen.getByRole('button',{name:'CSV/XLSX 가져오기'}));await screen.findByLabelText('검토 열 2 형식');fireEvent.change(screen.getByLabelText('검토 열 2 형식'),{target:{value:'number'}});fireEvent.click(screen.getByRole('button',{name:'열 매핑·행 검증'}));await waitFor(()=>expect(screen.getAllByText('검토 가능')).toHaveLength(2));fireEvent.click(screen.getByLabelText('2행 선택'));
 fireEvent.click(screen.getByRole('button',{name:'업무포털 주소 설정'}));fireEvent.change(screen.getByLabelText('업무포털 공식 주소'),{target:{value:'https://unsaved.synthetic.eduptl.kr/'}});fireEvent.click(screen.getByText('학교 선택·변경'));const scope=within(screen.getByRole('region',{name:'공통 학교 프로필'}));await findSchool(scope);fireEvent.click(scope.getByRole('button',{name:'학교 선택 · 합성중학교'}));await scope.findByText(/학교 프로필을 저장했습니다/);
 expect((screen.getByLabelText('복무 검토 본문') as HTMLTextAreaElement).value).toBe('합성 직접 수정 원고');expect((screen.getByLabelText('업무포털 공식 주소') as HTMLInputElement).value).toBe('https://unsaved.synthetic.eduptl.kr/');expect((screen.getByLabelText('검토 열 2 형식') as HTMLSelectElement).value).toBe('number');expect((screen.getByLabelText('2행 선택') as HTMLInputElement).checked).toBe(true);expect(await readFile(join(h.root,'admin','admin.json'))).toEqual(before);
 expect((screen.getByRole('button',{name:'선택한 초기 주소 확인 후 적용'}) as HTMLButtonElement).disabled).toBe(true);fireEvent.change(screen.getByLabelText('업무포털 공식 주소'),{target:{value:'https://school.synthetic.eduptl.kr/'}});await screen.findByText('초기값: https://goe.neis.go.kr');fireEvent.click(screen.getByLabelText('나이스 초기 주소 적용 선택'));fireEvent.click(screen.getByRole('button',{name:'선택한 초기 주소 확인 후 적용'}));await screen.findByText('학교 초기 주소를 저장했습니다. 복무 원고와 Excel 검토 상태는 유지했습니다.');expect((screen.getByLabelText('복무 검토 본문') as HTMLTextAreaElement).value).toBe('합성 직접 수정 원고');expect((screen.getByLabelText('2행 선택') as HTMLInputElement).checked).toBe(true);expect((await h.admin.load()).document.systems.neis).toBe('https://goe.neis.go.kr/');fireEvent.click(screen.getByRole('button',{name:'선택 행 복사'}));await waitFor(()=>expect(h.copy).toHaveBeenCalledExactlyOnceWith('업무 (1)\t수량 (2)\r\n합성 업무\t2'));fireEvent.click(screen.getByRole('button',{name:'eVPN'}));await screen.findByText(/eVPN 주소 환경을 저장했습니다/);fireEvent.click(screen.getByRole('button',{name:'나이스 열기'}));await waitFor(()=>expect(h.openExternal).toHaveBeenCalledWith('https://evpn.synthetic.neis.go.kr/'));expect((await h.store.load()).document.school).toEqual(second);expect(h.network).not.toHaveBeenCalled();
 }finally{await h.cleanup();}
});
it('preserves selected school when confirmation is canceled or storage fails, then restores on reopen',async()=>{
 const h=await setup();try{let view=render(<SchoolProfileProvider><SchoolProfileSettings/></SchoolProfileProvider>);await screen.findByText(/현재 학교: 합성초등학교/);await findSchool(within(screen.getByRole('region',{name:'공통 학교 프로필'})));vi.mocked(window.confirm).mockReturnValueOnce(false);fireEvent.click(screen.getByRole('button',{name:'학교 선택 · 합성중학교'}));expect((await h.store.load()).document.school).toEqual(first);vi.spyOn(h.schoolApi,'select').mockResolvedValueOnce({ok:false,error:{code:'STORAGE_ERROR',retryable:true,message:'합성 학교 저장 실패'}});fireEvent.click(screen.getByRole('button',{name:'학교 선택 · 합성중학교'}));await screen.findByText('합성 학교 저장 실패');expect(screen.getByText(/현재 학교: 합성초등학교/)).toBeTruthy();view.unmount();view=render(<SchoolProfileProvider><SchoolProfileSettings/></SchoolProfileProvider>);await screen.findByText(/현재 학교: 합성초등학교/);expect((await h.store.load()).document.school).toEqual(first);
 }finally{await h.cleanup();}
});
it('shows search failures and allows skip/retry without overwriting any profile',async()=>{
 const h=await setup(false);try{vi.spyOn(h.schoolApi,'search').mockResolvedValueOnce({ok:false,error:{code:'STORAGE_ERROR',retryable:true,message:'합성 NEIS 연결 실패'}});render(<SchoolProfileProvider><SchoolInitialSetup/></SchoolProfileProvider>);const dialog=await screen.findByRole('dialog');fireEvent.change(within(dialog).getByLabelText('학교명'),{target:{value:'합성'}});fireEvent.click(within(dialog).getByRole('button',{name:'NEIS 학교 검색'}));await screen.findByText('합성 NEIS 연결 실패');expect((await h.store.load()).document.school).toBeNull();fireEvent.click(screen.getByRole('button',{name:'나중에 설정'}));expect(screen.queryByRole('dialog')).toBeNull();
 }finally{await h.cleanup();}
});

it('keeps a dismissed initial setup closed while settings temporarily suspend it',async()=>{
 const h=await setup(false);try{
  const view=render(<SchoolProfileProvider><SchoolInitialSetup suspended={false}/></SchoolProfileProvider>);
  const dialog=await screen.findByRole('dialog',{name:'학교 초기 설정'});
  fireEvent.click(within(dialog).getByRole('button',{name:'나중에 설정'}));
  expect(screen.queryByRole('dialog',{name:'학교 초기 설정'})).toBeNull();
  view.rerender(<SchoolProfileProvider><SchoolInitialSetup suspended/></SchoolProfileProvider>);
  view.rerender(<SchoolProfileProvider><SchoolInitialSetup suspended={false}/></SchoolProfileProvider>);
  expect(screen.queryByRole('dialog',{name:'학교 초기 설정'})).toBeNull();
  expect((await h.store.load()).document.school).toBeNull();
 }finally{await h.cleanup();}
});

it('keeps address preview choices and old settings when native confirmation is canceled or saving fails',async()=>{
 const h=await setup();try{const before=await readFile(join(h.root,'admin','admin.json'));const apply=vi.spyOn(window.electronWork.admin!,'applySchoolAddresses').mockResolvedValueOnce({ok:true,data:null}).mockResolvedValueOnce({ok:false,error:{code:'STORAGE_ERROR',message:'합성 주소 저장 실패',retryable:true}});render(<SchoolProfileProvider><SchoolProfileSettings/></SchoolProfileProvider>);await screen.findByText('초기값: https://sen.neis.go.kr');const choice=screen.getByLabelText('나이스 초기 주소 적용 선택') as HTMLInputElement;fireEvent.click(choice);fireEvent.click(screen.getByRole('button',{name:'선택한 초기 주소 확인 후 적용'}));await screen.findByText('주소 적용을 취소했습니다. 학교와 기존 주소는 유지됩니다.');expect(choice.checked).toBe(true);fireEvent.click(screen.getByRole('button',{name:'선택한 초기 주소 확인 후 적용'}));await screen.findByText('합성 주소 저장 실패');expect(apply).toHaveBeenCalledTimes(2);expect(await readFile(join(h.root,'admin','admin.json'))).toEqual(before);expect((await h.store.load()).document.school).toEqual(first);expect(h.network).not.toHaveBeenCalled();}finally{await h.cleanup();}
});
it('cancels only its owned pending Main operation when the address review closes and ignores its late reply',async()=>{
 const h=await setup();try{const before=await readFile(join(h.root,'admin','admin.json'));let release!:(v:any)=>void;vi.spyOn(window.electronWork.admin!,'applySchoolAddresses').mockImplementationOnce(()=>new Promise(resolve=>{release=resolve;}));const cancel=vi.spyOn(window.electronWork.admin!,'cancel');const view=render(<SchoolProfileProvider><SchoolProfileSettings/></SchoolProfileProvider>);await screen.findByText('초기값: https://sen.neis.go.kr');fireEvent.click(screen.getByLabelText('나이스 초기 주소 적용 선택'));fireEvent.click(screen.getByRole('button',{name:'선택한 초기 주소 확인 후 적용'}));await waitFor(()=>expect(release).toBeTypeOf('function'));view.unmount();expect(cancel).toHaveBeenCalledOnce();release({ok:true,data:null});await Promise.resolve();expect(await readFile(join(h.root,'admin','admin.json'))).toEqual(before);}finally{await h.cleanup();}
});
