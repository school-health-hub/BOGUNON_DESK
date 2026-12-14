import {createServer} from 'vite';
import {PNG} from 'pngjs';
import {expect} from '@playwright/test';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {writeFile} from 'node:fs/promises';

export async function createSceneFixture(root) {
  const server = await createServer({configFile:false,cacheDir:join(root,'vite-cache'), server:{middlewareMode:true,hmr:false},appType:'custom'});
  try {
    const {approvedSyntheticB,syntheticImage} = await server.ssrLoadModule('/electron-p0/tests/newsletter-b-fixture.ts');
    const fixture = join(root,'synthetic-project.json');
    await writeFile(fixture,JSON.stringify(await approvedSyntheticB()));
    await writeFile(join(root,'synthetic.png'),syntheticImage);
    return fixture;
  } finally { await server.close(); }
}

export async function captureScene(page, root, out, stage) {
  await page.getByLabel('이미지 원본 연결').setInputFiles(join(root,'synthetic.png'));
  await expect(page.getByText(/1개 이미지 원본을 확인해 연결했습니다/)).toBeVisible();
  await page.getByRole('button',{name:'카드뉴스 7장',exact:true}).click();
  const preview = page.locator('svg[data-scene-hash]').filter({has:page.locator('image')}).first();
  await expect(preview).toBeVisible();
  const href = await preview.locator('image').first().evaluate(el=>el.getAttribute('href') || el.getAttributeNS('http://www.w3.org/1999/xlink','href'));
  if (!href?.startsWith('data:image/')) throw Error('Missing inline image in Scene');
  const decoded = await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();return img.naturalWidth},href);
  expect(decoded).toBeGreaterThan(0);
  await page.evaluate(()=>document.fonts.ready);
  const pixels = PNG.sync.read(await preview.screenshot({path:join(out,stage+'.png'),animations:'disabled'}));
  return {scene:await preview.getAttribute('data-scene-hash'),width:pixels.width,height:pixels.height,rgba:createHash('sha256').update(pixels.data).digest('hex')};
}
