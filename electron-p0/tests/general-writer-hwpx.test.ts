import {describe,expect,it} from 'vitest';
// @ts-expect-error this pinned test dependency has no declaration package here
import {JSDOM} from 'jsdom';
import axe from 'axe-core';
import {vi} from 'vitest';
vi.mock('electron',()=>({app:{},BrowserWindow:class{},ipcMain:{handle:vi.fn()},session:{},screen:{}}));
const {writerHtml}=await import('../main/low-writer');

describe('DESK22-C4 general writer HWPX UX',()=>{
 it('keeps the general draft separate from the AI request and exposes only new-file export',()=>{
  const html=writerHtml('text');
  expect(html).toContain('id="brief"');expect(html).toContain('id="draft"');expect(html).toContain('HWPX 새 파일 저장');
  expect(html).toContain('api.documents.selectOutput()');expect(html).not.toContain('selectInput');expect(html).not.toContain('editHwpxCopy');
 });
 it('states structural limits and protects the reviewed draft on cancel or failure',()=>{
  const html=writerHtml('text');expect(html).toContain('병합 셀은 완전 보존되지 않을 수 있습니다');expect(html).toContain('기존 원고는 유지됩니다');
 });
 it('supports responsive zoom, forced colors, keyboard focus return and live progress',()=>{
  const html=writerHtml('text');expect(html).toContain('@media(max-width:520px)');expect(html).toContain('@media(forced-colors:active)');expect(html).toContain('aria-busy');expect(html).toContain('aria-live="polite"');expect(html).toContain('focus.focus()');
 });
 it('has no serious or critical axe-core violations in its initial document UI',async()=>{
  const dom=new JSDOM(writerHtml('text'),{runScripts:'outside-only'});dom.window.eval(axe.source);const result=await (dom.window as unknown as {axe:typeof axe}).axe.run(dom.window.document,{rules:{'color-contrast':{enabled:false}}});expect(result.violations.filter(item=>['serious','critical'].includes(item.impact??''))).toEqual([]);
 });
 it('does not expose HWPX export to newsletter or image writer kinds',()=>{for(const kind of ['newsletter-text','education-image'] as const)expect(writerHtml(kind)).not.toContain('HWPX 새 파일 저장');});
});
