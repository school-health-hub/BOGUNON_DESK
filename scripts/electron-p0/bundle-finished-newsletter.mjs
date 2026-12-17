// Preserve existing settings/protocol identities; bundle only the existing locked PDF runtime.
import {build} from 'vite';
await build({configFile:false,publicDir:false,logLevel:'warn',build:{
 target:'node24',outDir:'build/electron-p0-app/main',emptyOutDir:false,copyPublicDir:false,minify:false,
 lib:{entry:'electron-p0/main/finished-newsletter.ts',formats:['es'],fileName:()=> 'finished-newsletter.js'},
 rollupOptions:{external:id=>id.startsWith('node:')||id==='./settings.js'||id==='../finished-newsletter-protocol.js'},
}});
