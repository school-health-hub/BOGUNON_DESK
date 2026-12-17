import product from '../../../electron-p0/vite.config';
import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({...product,root:resolve('scripts/qa/electron-host'),envDir:resolve('scripts/qa/electron-host'),envPrefix:'DESK_QA_PUBLIC_',build:{outDir:process.env.DESK_QA_RENDERER,emptyOutDir:true,rollupOptions:{input:resolve('scripts/qa/electron-host/index.html')}}});
