import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
export default defineConfig({root:fileURLToPath(new URL('../../school05/ui',import.meta.url)),plugins:[react()],publicDir:false,envDir:false,
  build:{outDir:fileURLToPath(new URL('../../../build/workspace-web',import.meta.url)),emptyOutDir:true,target:'es2022'}});
