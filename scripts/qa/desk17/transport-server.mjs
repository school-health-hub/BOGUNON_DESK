// QA contract surrogate; never shipped or described as the actual mobile server.
import {createServer} from 'node:http';
export async function startTransport({origin,anonKey}){
 if(new URL(origin).hostname!=='127.0.0.1')throw Error('Local disposable Supabase required');
 let loseNext=false;
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Authorization');
  try{
   if(req.url==='/qa/mobile'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><html lang="ko"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DESK17 contract browser fixture</title><h1>모바일 계약 QA · 합성 데이터</h1><pre id="state"></pre></html>');return;}
   if(req.url!=='/api/desktop/work-items'||!['GET','POST'].includes(req.method)){res.writeHead(404).end();return;}
   const authorization=req.headers.authorization??'';
   const headers={apikey:anonKey,Authorization:authorization,'Content-Type':'application/json'};
   const user=await fetch(origin+'/auth/v1/user',{headers});if(!user.ok){res.writeHead(401).end('{}');return;}
   let body='';for await(const chunk of req){body+=chunk;if(body.length>100000){res.writeHead(413).end('{}');return;}}
   const result=await fetch(origin+'/rest/v1/rpc/'+(req.method==='GET'?'work_item_sync_snapshot':'mutate_work_item_sync'),{method:'POST',headers,body:JSON.stringify(req.method==='GET'?{}:{p_request:JSON.parse(body)})});
   const text=await result.text();if(req.method==='POST'&&loseNext&&result.ok){loseNext=false;res.destroy();return;}res.setHeader('Content-Type','application/json');res.writeHead(result.ok?200:/SYNC_(CONFLICT|DELETED|OPERATION_REUSED)/.test(text)?409:result.status).end(text);
  }catch{res.writeHead(503).end('{}');}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return {origin:'http://127.0.0.1:'+server.address().port,loseNextResponse:()=>{loseNext=true;},close:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();})};
}
