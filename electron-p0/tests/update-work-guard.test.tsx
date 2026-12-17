// @vitest-environment jsdom
import {afterEach,describe,expect,it} from 'vitest';
import {cleanup,render} from '@testing-library/react';
import {UpdateWorkRegistry,updateWorkRegistry,useUpdateWorkGuard} from '../../src/components/workspace/UpdateWorkGuard';
afterEach(cleanup);
describe('update work barrier',()=>{
 it('does not let one clean module erase another module or another instance',()=>{
  const registry=new UpdateWorkRegistry(),a=Symbol(),b=Symbol();
  registry.set(a,'공문',true);registry.set(b,'공문',true);
  registry.set(a,'공문',false);expect(registry.pending()).toEqual(['공문']);
  registry.remove(b);expect(registry.pending()).toEqual([]);
 });
 it('tracks mounted dirty and saving states, then releases only on clean state or unmount',()=>{
  function Work({pending}:{pending:boolean}){useUpdateWorkGuard('합성 업무',pending);return null;}
  const view=render(<Work pending={false}/>);
  expect(updateWorkRegistry.pending()).toEqual([]);
  view.rerender(<Work pending={true}/>);
  expect(updateWorkRegistry.pending()).toEqual(['합성 업무']);
  view.rerender(<Work pending={false}/>);
  expect(updateWorkRegistry.pending()).toEqual([]);
  view.rerender(<Work pending={true}/>);view.unmount();
  expect(updateWorkRegistry.pending()).toEqual([]);
 });
});
