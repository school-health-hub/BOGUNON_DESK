// @vitest-environment jsdom
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {adminAddresses,emptyAdmin} from '../admin-protocol';
import {DEFAULT_SHORTCUTS,shortcutState,withVerifiedShortcutDefaults} from '../school-launcher';
import {PaletteSchoolShortcuts} from '../renderer/school-profile/SchoolShortcuts';
import {SchoolInitialSetup,SchoolProfileProvider} from '../renderer/school-profile/SchoolProfile';

const school={schoolCode:'1234567',schoolName:'검증 보건고',officeCode:'R10',officeName:'경상북도교육청'};
const ok=<T,>(data:T)=>({ok:true as const,data});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});

it('fills only confirmed missing defaults and preserves user addresses and templates',()=>{
 const current=emptyAdmin();
 const custom={...current,systems:{...current.systems,portal:'https://gbe.eduptl.kr/'},
  launcher:{environment:'evpn' as const,evpn:{...current.systems,neis:'https://gbe.neis.go.kr/'}}};
 const next=withVerifiedShortcutDefaults(school,custom,DEFAULT_SHORTCUTS);
 expect(next.systems).toEqual(custom.systems);
 expect(adminAddresses(next)).toEqual(custom.launcher.evpn);
 expect(next.launcher).toMatchObject({entryUrl:'https://evpn.gbe.kr/',environment:'evpn'});
 expect(next.templates).toEqual(current.templates);
 expect(withVerifiedShortcutDefaults(school,{...custom,launcher:{...custom.launcher,entryUrl:'https://evpn.gbe.kr/start'}},DEFAULT_SHORTCUTS).launcher?.entryUrl).toBe('https://evpn.gbe.kr/start');
});

it('uses confirmed account school through the existing apply path without NEIS search',async()=>{
 const search=vi.fn();
 const before={document:{version:1,revision:0,school:null},recovered:false,bogunon:'unavailable'};
 const after={...before,document:{...before.document,revision:1,school}};
 const load=vi.fn().mockResolvedValueOnce(ok(before)).mockResolvedValue(ok(after));
 const applySchool=vi.fn().mockResolvedValue(ok(after));
 vi.stubGlobal('electronWork',{school:{load,search,cancel:vi.fn()},account:{
  status:vi.fn().mockResolvedValue(ok({status:'signedIn',configured:true,secureStorage:true,revision:7,school})),applySchool,
 }});
 render(<SchoolProfileProvider><SchoolInitialSetup/></SchoolProfileProvider>);
 fireEvent.click(await screen.findByRole('button',{name:'계정 학교 적용'}));
 await waitFor(()=>expect(applySchool).toHaveBeenCalledWith({accountRevision:7,expectedSchoolRevision:0}));
 expect(screen.queryByRole('button',{name:'NEIS 학교 검색'})).toBeNull();
 expect(search).not.toHaveBeenCalled();
});

it('retains NEIS search as the unconnected initial setup path',async()=>{
 vi.stubGlobal('electronWork',{school:{load:vi.fn().mockResolvedValue(ok({document:{school:null},recovered:false})),cancel:vi.fn()}});
 render(<SchoolProfileProvider><SchoolInitialSetup/></SchoolProfileProvider>);
 expect(await screen.findByRole('button',{name:'NEIS 학교 검색'})).toBeDefined();
});

it('shows only selected shortcuts and sends scoped IDs and the current revision',async()=>{
 const current={...emptyAdmin(),systems:{portal:'https://gbe.eduptl.kr/',neis:'',edufine:''}};
 const view=shortcutState(school,current,false);
 const environment=vi.fn().mockResolvedValue(ok({...view,environment:'evpn',revision:1}));
 const open=vi.fn().mockResolvedValue(ok({status:'launched'}));
 render(<PaletteSchoolShortcuts api={{load:async()=>ok(view),environment,open}}/>);
 expect(screen.queryByRole('button',{name:/^eVPN$/})).toBeNull();
 fireEvent.click(await screen.findByRole('button',{name:'외부 · eVPN'}));
 await waitFor(()=>expect(environment).toHaveBeenCalledWith('evpn',0));
 fireEvent.click(screen.getByRole('button',{name:'업무포털'}));
 await waitFor(()=>expect(open).toHaveBeenCalledWith('portal',1));
});
