import {describe,it,expect,vi} from 'vitest';
import {distributionProfileName,assertDistributionAction,STORE_BUILD} from '../distribution';
import {getVisibleToolDefinitions} from '../renderer/toolbox/toolDefinitions';
import {isElectronCommand} from '../renderer/desktop-utilities/commands';
describe('distribution isolation',()=>{
 it('preserves standard Finance and default profile',()=>{
  expect(STORE_BUILD).toBe(false);
  expect(distributionProfileName('P')).toBe('P');
  expect(getVisibleToolDefinitions(false).some(t=>t.id==='finance')).toBe(true);
  expect(()=>assertDistributionAction('finance',false)).not.toThrow();
 });
 it('uses a separate Store namespace with no implicit migration',()=>{
  expect(distributionProfileName('P',true)).toBe('P-STORE');
 });
 it.each(['finance','p2:finance:load','p2:finance:restoreBackup','p0:update:check','p0:update:download','p0:update:install','p0:update:confirm-install','p0:update:release-details'])('denies Store action %s',action=>{
  expect(()=>assertDistributionAction(action,true)).toThrow();
 });
 it.each(['p0:update:status','official-document','purchase-helper','work-folder','local-calendar'])('preserves supported action %s',action=>{
  expect(()=>assertDistributionAction(action,true)).not.toThrow();
 });
 it('does not add unsupported Finance commands',()=>{
  expect(isElectronCommand('finance')).toBe(false);
 });
 it('Store toolbox/search excludes Finance before selection',async()=>{
  vi.resetModules();vi.stubGlobal('__BOGUNON_STORE__',true);
  try{const {getVisibleToolDefinitions:visible,matchesToolSearch}=await import('../renderer/toolbox/toolDefinitions');
   expect(visible(false).some(t=>t.id==='finance')).toBe(false);
   expect(visible(true).filter(t=>matchesToolSearch(t,'MY FINANCE'))).toEqual([]);
  }finally{vi.unstubAllGlobals();vi.resetModules();}
 });
});
