import {describe,expect,it,vi} from 'vitest';
import {bFixture} from '../../electron-p0/tests/newsletter-b-fixture';
import {NEWSLETTER_HWPX_LIMITATIONS,newsletterToHwpxMarkdown,saveNewsletterHwpx} from './newsletterHwpx';

describe('DESK22-C5 newsletter HWPX snapshot',()=>{
 it('serializes accepted title, publication metadata, topics and Korean manuscript only',()=>{const fixture=bFixture(),markdown=newsletterToHwpxMarkdown(fixture);expect(markdown).toContain(`# ${fixture.project.title}`);expect(markdown).toContain(fixture.design.publicationMeta.issueLabel);for(const topic of fixture.project.topics)expect(markdown).toContain(`## ${topic.title}`);expect(markdown).toContain('합성 안내');expect(markdown).not.toContain('asset:');expect(markdown).not.toContain('prompt');expect(NEWSLETTER_HWPX_LIMITATIONS).toHaveLength(2);});
 it('takes the manuscript snapshot before opening the Main-owned save dialog',async()=>{const fixture=bFixture(),events:string[]=[],seen:string[]=[];const bridge={selectOutput:vi.fn(async()=>{events.push('dialog');return {ok:true,data:{grantId:'00000000-0000-4000-8000-000000000001'}};}),createHwpx:vi.fn(async(input:{markdown:string})=>{events.push('create');seen.push(input.markdown);return {ok:true,data:{jobId:'job',operation:'create-hwpx',success:true,status:'succeeded',output:{name:'원고.hwpx',bytes:1,sha256:'a'.repeat(64),format:'hwpx'},warnings:[],limitations:[]}};})} as never;expect((await saveNewsletterHwpx(bridge,fixture))?.name).toBe('원고.hwpx');expect(events).toEqual(['dialog','create']);expect(seen[0]).toContain('합성 JSON 호환성');});
});
