import {defineConfig} from 'vite';import {fileURLToPath} from 'node:url';
export default defineConfig({publicDir:false,envDir:false,build:{ssr:true,target:'node24',outDir:fileURLToPath(new URL('../../../build/workspace-serverless',import.meta.url)),emptyOutDir:true,
 rollupOptions:{input:fileURLToPath(new URL('../server/serverless/vercel-entry.ts',import.meta.url)),external:[/^node:/,'pg'],output:{entryFileNames:'handler.mjs'}}},ssr:{noExternal:true}});
