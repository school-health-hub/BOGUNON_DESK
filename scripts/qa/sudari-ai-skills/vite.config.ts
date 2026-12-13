import product from '../../../electron-p0/vite.config';
import {defineConfig} from 'vite';
import {resolve} from 'node:path';
// Reuse product aliases/styles; this reduced Host intentionally omits unrelated providers.
export default defineConfig({...product,root:resolve('scripts/qa/sudari-ai-skills'),plugins:(product.plugins as any[]).filter(p=>p?.name!=='p0-closed-renderer'),build:{outDir:resolve('artifacts/sudari-ai-skills/renderer'),emptyOutDir:true,rollupOptions:{input:resolve('scripts/qa/sudari-ai-skills/index.html')}}});
