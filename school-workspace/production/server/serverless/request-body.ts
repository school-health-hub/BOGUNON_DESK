import type {IncomingMessage} from 'node:http';
/** Supports both raw Node requests and Vercel's parsed body without depending on instance state. */
export async function jsonBody(req:IncomingMessage & {body?:unknown}):Promise<Record<string,unknown>>{
 const length=Number(req.headers['content-length']??0);if(!Number.isFinite(length)||length<0||length>1048576)throw Error('body_limit');
 let body:unknown=req.body;
 if(body===undefined){let size=0;const chunks:Buffer[]=[];for await(const part of req){const b=Buffer.from(part);size+=b.length;if(size>1048576)throw Error('body_limit');chunks.push(b);}body=JSON.parse(Buffer.concat(chunks).toString());}
 else if(typeof body==='string'||Buffer.isBuffer(body))body=JSON.parse(String(body));
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['group','method','input'].includes(k)))throw Error('invalid_body');
 const b=body as Record<string,unknown>;const size=Buffer.byteLength(JSON.stringify(b));if(size>1048576||b.group!=='instructor'&&size>4096)throw Error('body_limit');return b;
}
