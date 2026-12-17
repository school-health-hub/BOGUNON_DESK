import fs from 'node:fs';import path from 'node:path';
const realFetch=globalThis.fetch;
if(realFetch)globalThis.fetch=async function(input,init){let host='';try{host=new URL(typeof input==='string'||input instanceof URL?input:input.url).hostname;}catch{}
 if(host==='api.openai.com'||host==='api.anthropic.com'||host==='generativelanguage.googleapis.com'||host==='aiplatform.googleapis.com'||host.endsWith('.aiplatform.googleapis.com')){const root=process.env.FINAL_QA_DIAGNOSTICS;if(root){fs.mkdirSync(root,{recursive:true});fs.appendFileSync(path.join(root,`blocked-ai-${process.pid}.ndjson`),JSON.stringify({reason:'LIVE_AI_PROHIBITED',pid:process.pid})+'\n');}throw Error('Live AI network is prohibited by final regression QA');}
 return realFetch.call(this,input,init);
};
