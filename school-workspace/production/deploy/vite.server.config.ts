import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({publicDir:false,envDir:false,build:{ssr:true,target:'node24',outDir:fileURLToPath(new URL('../../../build/workspace-server',import.meta.url)),emptyOutDir:true,
  rollupOptions:{input:fileURLToPath(new URL('../server/web-entry.ts',import.meta.url)),external:[/^node:/],output:{entryFileNames:'server.mjs'}}},ssr:{noExternal:true}});
