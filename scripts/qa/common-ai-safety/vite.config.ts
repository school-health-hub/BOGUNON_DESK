import product from '../../../electron-p0/vite.config';
import {defineConfig} from 'vite';import {resolve} from 'node:path';
export default defineConfig({...product,root:resolve('scripts/qa/common-ai-safety'),envDir:resolve('scripts/qa/common-ai-safety'),envPrefix:'QA_PUBLIC_',plugins:(product.plugins as any[]).filter(p=>p?.name!=='p0-closed-renderer'),build:{outDir:resolve('artifacts/common-ai-safety/renderer'),emptyOutDir:true,rollupOptions:{input:resolve('scripts/qa/common-ai-safety/index.html')}}});
