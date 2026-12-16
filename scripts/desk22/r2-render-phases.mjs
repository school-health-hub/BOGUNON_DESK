// Apply identical instrumentation to each immutable QA checkout before building.
import { readFileSync, writeFileSync } from 'node:fs';

const phases = {
  'src/newsletter/output/browserRasterizer.ts': [
    ['await face.load()', 'font-load'],
    ['await document.fonts.ready', 'font-ready'],
    ['await image.decode()', 'image-decode'],
    ['return await canvasPng(canvas)', 'png-encode'],
  ],
  'src/newsletter/output/outputEngine.ts': [
    ['const assets = await resolveDesignAssets', 'asset-resolve'],
    ['const a4Bytes = await input.rasterizer.rasterize', 'svg-render'],
    ['const a4PdfBytes = await input.pdfComposer.compose', 'pdf-compose'],
  ],
  'src/newsletter/rendering/NewsletterOutputControls.tsx': [
    ['const target = await pickNewsletterOutputTarget()', 'pick-ipc'],
    ['const outcome = await saveNewsletterOutput', 'save-ipc'],
  ],
};

const changes = Object.entries(phases).map(([path, anchors]) => {
  let source = readFileSync(path, 'utf8');
  for (const [anchor, phase] of anchors) {
    const lines = source.split('\n');
    const matches = lines.filter(line => line.includes(anchor));
    if (matches.length !== 1) throw Error(`Unexpected instrumentation anchor: ${path}: ${phase}`);
    const [line] = matches;
    const mark = suffix => `console.info("DESK22_R2:${phase}-${suffix}")`;
    const replacement = line.includes('return await')
      ? [mark('start'), line.replace('return await', 'const r2Encoded = await'), mark('end'), 'return r2Encoded']
      : [mark('start'), line, mark('end')];
    source = lines.map(value => value === line ? replacement.join('\n') : value).join('\n');
  }
  return [path, source];
});
for (const [path, source] of changes) writeFileSync(path, source);
