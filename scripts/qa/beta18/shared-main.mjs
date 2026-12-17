// Reuse the original build.mjs shared Main stages. Bare tsc output is not the product runtime.
import {build} from 'vite';
await build({configFile:false,publicDir:false,logLevel:'warn',build:{target:'node24',outDir:'build/electron-p0-app',emptyOutDir:false,copyPublicDir:false,minify:false,lib:{entry:'electron-p0/workspace-health-protocol.ts',formats:['es'],fileName:()=> 'workspace-health-protocol.js'}}});
await build({configFile:'electron-p0/vite.account.config.ts'});
