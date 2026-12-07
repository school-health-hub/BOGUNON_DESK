import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({publicDir:false,envDir:false,build:{ssr:true,target:'node22',outDir:fileURLToPath(new URL('../../../build/electron-p0-app/main',import.meta.url)),emptyOutDir:false,
  rollupOptions:{input:fileURLToPath(new URL('../server/desktop.ts',import.meta.url)),external:[/^node:/],output:{entryFileNames:'workspace-production.js'}}},ssr:{noExternal:true}});
