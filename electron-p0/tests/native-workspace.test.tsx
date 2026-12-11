// @vitest-environment jsdom
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {createRef} from 'react';
import {NativeWorkspaceProvider,useNativeWorkspaceClose} from '../../src/components/workspace/NativeWorkspaceContext';
import {WorkspaceHeader} from '../../src/components/workspace/WorkspaceHeader';
import {SurfaceDialog} from '../renderer/SurfaceDialog';
afterEach(cleanup);
it('keeps in-app navigation but suppresses duplicate native-window navigation',()=>{
 const back=vi.fn();const view=render(<WorkspaceHeader title="합성 업무" onBack={back} identity={null}/>);
 fireEvent.click(screen.getByRole('button',{name:'보건 업무로'}));expect(back).toHaveBeenCalledOnce();view.unmount();
 render(<NativeWorkspaceProvider native closeRef={{current:null}}><WorkspaceHeader title="합성 업무" onBack={back} identity={null}/></NativeWorkspaceProvider>);
 expect(screen.queryByRole('button',{name:'보건 업무로'})).toBeNull();
});
it('suppresses only the owning native dialog X; actual confirmation X and Escape remain active',()=>{
 const close=vi.fn();render(<SurfaceDialog title="설정" nativeWindow onClose={close}><button>설정 입력</button><SurfaceDialog title="확인" onClose={close}>미저장 확인</SurfaceDialog></SurfaceDialog>);
 expect(screen.queryByRole('button',{name:'설정 닫기'})).toBeNull();fireEvent.click(screen.getByRole('button',{name:'확인 닫기'}));expect(close).toHaveBeenCalledOnce();
 fireEvent.keyDown(document,{key:'Escape'});expect(close).toHaveBeenCalledTimes(2);
});
it('native close uses the current module guard and removes it on unmount',()=>{
 const close=vi.fn(),ref={current:null as (()=>void)|null};
 function Editor(){useNativeWorkspaceClose(close);return <p>합성 편집</p>;}
 const view=render(<NativeWorkspaceProvider native closeRef={ref}><Editor/></NativeWorkspaceProvider>);
 ref.current?.();expect(close).toHaveBeenCalledOnce();view.unmount();expect(ref.current).toBeNull();
});

it('routes native X through the current header guard and respects a busy editor',()=>{
 const back=vi.fn(),ref={current:null as (()=>void)|null};
 const view=render(<NativeWorkspaceProvider native closeRef={ref}><WorkspaceHeader title="합성 공문" onBack={back} identity={null}/></NativeWorkspaceProvider>);
 ref.current?.();expect(back).toHaveBeenCalledOnce();
 view.rerender(<NativeWorkspaceProvider native closeRef={ref}><WorkspaceHeader title="합성 공문" onBack={back} backDisabled identity={null}/></NativeWorkspaceProvider>);
 ref.current?.();expect(back).toHaveBeenCalledOnce();view.unmount();expect(ref.current).toBeNull();
});
