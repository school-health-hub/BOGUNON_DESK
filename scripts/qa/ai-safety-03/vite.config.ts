import product from '../../../electron-p0/vite.config';
import {defineConfig} from 'vite';import {resolve} from 'node:path';
export default defineConfig({...product,root:resolve('scripts/qa/ai-safety-03'),envDir:resolve('scripts/qa/ai-safety-03'),envPrefix:'QA_PUBLIC_',plugins:(product.plugins as any[]).filter(p=>p?.name!=='p0-closed-renderer'),build:{outDir:resolve('artifacts/ai-safety-03/renderer'),emptyOutDir:true,rollupOptions:{input:resolve('scripts/qa/ai-safety-03/index.html')}}});
