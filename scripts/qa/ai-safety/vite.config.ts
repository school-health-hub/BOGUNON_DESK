import product from '../../../electron-p0/vite.config';
import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({...product,root:resolve('scripts/qa/ai-safety'),build:{outDir:resolve('build/ai-safety-renderer'),emptyOutDir:true,rollupOptions:{input:resolve('scripts/qa/ai-safety/index.html')}}});
