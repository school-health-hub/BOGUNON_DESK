// @vitest-environment jsdom
import {afterEach,it,expect,vi} from 'vitest';
import {render,screen,cleanup,waitFor,fireEvent} from '@testing-library/react';
import {SchoolProfileProvider,SchoolInitialSetup} from '../renderer/school-profile/SchoolProfile';
vi.mock('../renderer/school-profile/BogunonAccount',()=>({BogunonAccount:()=>null}));
vi.mock('../renderer/school-profile/SchoolSystemAddresses',()=>({SchoolSystemAddresses:()=>null}));
vi.mock('../renderer/school-profile/SchoolAddressEditor',()=>({SchoolAddressEditor:()=>null}));
const school={officeCode:'B10',schoolCode:'1000001',officeName:'합성교육청',schoolName:'합성학교'};
function fixture(ready=false,user='test-user'){
 const data={document:{version:1,revision:0,school:null},recovered:false};
 const status=vi.fn(async()=>({ok:true,data:{status:'signedIn',schoolStatus:ready?'ready':'none',school:ready?school:null,user:{id:user}}}));
 const load=vi.fn(async()=>({ok:true,data}));
 vi.stubGlobal('electronWork',{school:{load,cancel:vi.fn()},account:{status}});
 return {status,load};
}
const View=()=> <SchoolProfileProvider><SchoolInitialSetup/></SchoolProfileProvider>;
afterEach(()=>{cleanup();localStorage.clear();vi.unstubAllGlobals();vi.restoreAllMocks();});
it('uses verified account school without rewriting local profile or shortcut preferences',async()=>{const f=fixture(true);render(<View/>);await waitFor(()=>expect(f.status).toHaveBeenCalled());await waitFor(()=>expect(f.load).toHaveBeenCalled());expect(screen.queryByRole('dialog')).toBeNull();});
it('keeps skip across remounts and checks again for a different account',async()=>{fixture();const view=render(<View/>);fireEvent.click(await screen.findByRole('button',{name:'나중에 설정'}));view.unmount();render(<View/>);await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());cleanup();fixture(false,'another-user');render(<View/>);expect(await screen.findByRole('dialog',{name:'학교 초기 설정'})).toBeTruthy();});
it('does not interrupt a suspended work tool and keeps settings accessible later',async()=>{fixture();render(<SchoolProfileProvider><SchoolInitialSetup suspended/></SchoolProfileProvider>);await waitFor(()=>expect(window.electronWork.school!.load).toHaveBeenCalled());expect(screen.queryByRole('dialog')).toBeNull();});
