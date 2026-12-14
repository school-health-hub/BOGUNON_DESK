import {build} from 'vite';
// Bundle existing workspace projections for Main without broadening Main's TS root or runtime dependencies.
await build({configFile:false,publicDir:false,logLevel:'warn',build:{target:'node24',outDir:'build/electron-p0-app/main',emptyOutDir:false,copyPublicDir:false,minify:false,lib:{entry:'electron-p0/assistant-projection.ts',formats:['cjs'],fileName:()=> 'sudari-projection.cjs'}}});
