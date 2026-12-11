// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest';import {cleanup,render,screen,fireEvent,waitFor} from '@testing-library/react';import {BogunonAccount} from '../renderer/school-profile/BogunonAccount';import type {AccountState} from '../account-protocol';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';import ts from 'typescript';
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
const school={officeCode:'B10',officeName:'서울특별시교육청',schoolCode:'1000001',schoolName:'합성학교'},state:AccountState={status:'signedIn',configured:true,secureStorage:true,revision:7,user:{id:'11111111-1111-4111-8111-111111111111',email:'synthetic@example.test',displayName:'합성 사용자'},school,schoolStatus:'ready',message:'연결 확인'};
it('shows sanitized identity and compares the account school without silently applying; honors cancel/failure/success and logout',async()=>{
 const local={document:{version:1 as const,revision:3,school:{...school,schoolName:'보존할 기존 학교'}},recovered:false,bogunon:'unavailable' as const},onSchoolApplied=vi.fn(async()=>{}),api={status:vi.fn(async()=>({ok:true,data:state})),applySchool:vi.fn().mockResolvedValueOnce({ok:true,data:null}).mockResolvedValueOnce({ok:false,error:{message:'합성 저장 실패'}}).mockResolvedValueOnce({ok:true,data:local}),signOut:vi.fn(async()=>({ok:true,data:{...state,status:'signedOut',user:null,school:null}})),refresh:vi.fn(),signIn:vi.fn(),cancel:vi.fn()};vi.stubGlobal('electronWork',{account:api});const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
 render(<BogunonAccount local={local} onSchoolApplied={onSchoolApplied}/>);await screen.findByText(/현재 계정: 합성 사용자/);expect(screen.getByText(/이 PC의 학교: 보존할 기존 학교/)).toBeTruthy();expect(api.applySchool).not.toHaveBeenCalled();const button=screen.getByRole('button',{name:'계정 학교 확인 후 이 PC에 적용'});fireEvent.click(button);await waitFor(()=>expect(api.applySchool).toHaveBeenCalledOnce());expect(onSchoolApplied).not.toHaveBeenCalled();await waitFor(()=>expect((button as HTMLButtonElement).disabled).toBe(false));fireEvent.click(button);await screen.findByText('합성 저장 실패');expect(onSchoolApplied).not.toHaveBeenCalled();fireEvent.click(button);await waitFor(()=>expect(onSchoolApplied).toHaveBeenCalledOnce());expect(api.applySchool).toHaveBeenLastCalledWith({accountRevision:7,expectedSchoolRevision:3});await waitFor(()=>expect((screen.getByRole('button',{name:'연결 해제하기'}) as HTMLButtonElement).disabled).toBe(false));fireEvent.click(screen.getByRole('button',{name:'연결 해제하기'}));await waitFor(()=>expect(api.signOut).toHaveBeenCalledOnce());expect(fetcher).not.toHaveBeenCalled();
});
it('disables login when public config/security storage is absent and clears old server data after the next status',async()=>{
 const api={status:vi.fn(async()=>({ok:true,data:{...state,status:'signedOut',configured:false,secureStorage:false,user:null,school:null,message:'공개 설정 필요'}}))};vi.stubGlobal('electronWork',{account:api});render(<BogunonAccount local={null} onSchoolApplied={async()=>{}}/>);await screen.findByText(/연결 상태: 연결되지 않음/);expect((screen.getByRole('button',{name:'Google 계정으로 연결하기'}) as HTMLButtonElement).disabled).toBe(true);expect(screen.queryByText(/합성 사용자/)).toBeNull();expect(screen.queryByRole('button',{name:'계정 학교 확인 후 이 PC에 적용'})).toBeNull();
});
it('uses the in-app account confirmation with explicit actions and keyboard cancellation',async()=>{
 let reviewListener:(review:{id:string;kind:'signIn';message:string;detail:string})=>void=()=>{};
 const answerReview=vi.fn();
 const api={status:vi.fn(async()=>({ok:true,data:{...state,status:'signedOut',user:null,school:null}})),onReview:vi.fn((listener:typeof reviewListener)=>{reviewListener=listener;return vi.fn();}),answerReview};
 vi.stubGlobal('electronWork',{account:api});
 render(<BogunonAccount local={null} onSchoolApplied={async()=>{}}/>);
 await screen.findByText(/연결 상태: 연결되지 않음/);
 reviewListener({id:'synthetic-review',kind:'signIn',message:'internal',detail:'internal'});
 const modal=await screen.findByRole('dialog',{name:'BOGUNON 계정 연결'});
 expect(modal.textContent).toContain('이 PC에 저장된 메모와 설정은 유지됩니다.');
 expect(modal.textContent).not.toContain('internal');
 fireEvent.keyDown(document,{key:'Escape'});
 await waitFor(()=>expect(answerReview).toHaveBeenCalledWith({id:'synthetic-review',accepted:false}));
 expect(screen.queryByRole('dialog',{name:'BOGUNON 계정 연결'})).toBeNull();
});
it.each([
 ['signingIn','Google 로그인 진행 중'],['signedIn','연결됨'],['expired','로그인 기간이 끝남'],['temporaryError','연결 상태를 확인하지 못함'],['storageError','이 PC의 보안 저장소를 사용할 수 없음'],
] as const)('explains %s account state without exposing internal identifiers',async(status,label)=>{
 const api={status:vi.fn(async()=>({ok:true,data:{...state,status,user:status==='signedIn'?state.user:null,school:null}}))};
 vi.stubGlobal('electronWork',{account:api});
 render(<BogunonAccount local={null} onSchoolApplied={async()=>{}}/>);
 const statusLine=await screen.findByText(`연결 상태: ${label}`);
 expect(statusLine.textContent).not.toContain(state.user!.id);
});
it('exposes only fixed typed account IPC with no password/token/URL/session import or generic request interface',async()=>{
 const exposed:Record<string,any>={},invoke=vi.fn(async()=>({ok:true,data:state})),code=ts.transpileModule(readFileSync('electron-p0/preload/preload.cts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;runInNewContext(code,{exports:{},process:{sandboxed:true,contextIsolated:true},require:()=>({contextBridge:{exposeInMainWorld:(key:string,value:unknown)=>{exposed[key]=value;}},ipcRenderer:{invoke,on:vi.fn(),removeListener:vi.fn(),send:vi.fn()}})});const api=exposed.electronWork.account;expect(Object.isFrozen(api)).toBe(true);expect(Object.keys(api).sort()).toEqual(['answerReview','applySchool','cancel','onReview','refresh','signIn','signOut','status']);await api.signIn('forged password');expect(invoke.mock.calls.at(-1)).toEqual(['p2:account:signIn']);const input={accountRevision:7,expectedSchoolRevision:3};await api.applySchool(input,'extra');expect(invoke.mock.calls.at(-1)).toEqual(['p2:account:applySchool',input]);expect(api.getToken).toBeUndefined();expect(api.setSession).toBeUndefined();expect(api.openExternal).toBeUndefined();
});

it('does not offer disconnect for a signed-out account',async()=>{
 vi.stubGlobal('electronWork',{account:{status:vi.fn(async()=>({ok:true,data:{...state,status:'signedOut',user:null,school:null}}))}});
 render(<BogunonAccount local={null} onSchoolApplied={async()=>{}}/>);
 await screen.findByText(/연결 상태: 연결되지 않음/);
 expect(screen.queryByRole('button',{name:'연결 해제하기'})).toBeNull();
 expect(screen.getByRole('button',{name:'Google 계정으로 연결하기'})).toBeDefined();
});
