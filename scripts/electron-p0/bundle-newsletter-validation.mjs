// Package the already-used locked Zod runtime once; preserve ZodError/schema identity across Main modules.
import {build} from 'vite';
import {readFile,writeFile} from 'node:fs/promises';
await build({configFile:false,publicDir:false,logLevel:'warn',plugins:[{
 name:'locked-main-zod',resolveId(id){if(id==='virtual:newsletter-zod')return '\0newsletter-zod';},
 load(id){if(id==='\0newsletter-zod')return "export {z} from 'zod';";}
}],build:{target:'node24',outDir:'build/electron-p0-app',emptyOutDir:false,copyPublicDir:false,minify:false,
 lib:{entry:'virtual:newsletter-zod',formats:['es'],fileName:()=> 'newsletter-zod.js'}}});
const files=['newsletter-ai-protocol.js','main/newsletter-ai-image.js','main/newsletter-ai-text.js','main/newsletter-ai-consent.js','main/newsletter-chatgpt-adapter.js','main/newsletter-ai-ipc.js'];
for(const file of files){
 const path='build/electron-p0-app/'+file,source=await readFile(path,'utf8');
 const relative=file.startsWith('main/')?'../newsletter-zod.js':'./newsletter-zod.js';
 const next=source.replace(/(from\s*['"])zod(['"])/g,(_all,start,end)=>start+relative+end);
 if(next===source&&!source.includes(relative))throw Error('Review Zod import staging contract: '+file);
 await writeFile(path,next);
}
