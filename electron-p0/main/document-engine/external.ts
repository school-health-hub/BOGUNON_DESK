import {crc32,inflateRawSync} from 'node:zlib';
import {verifySafeHwpxArchive} from './zip-policy.js';

function check(ok:unknown):asserts ok {if(!ok)throw Error('CORRUPT_DOCUMENT');}
const limit=16*1024*1024;

// Text-only packages. Match local and central headers, bound actual inflation and
// require a contiguous archive so the CLI cannot see a second hidden entry.
function hwpx(b:Buffer){
 verifySafeHwpxArchive(b);
 const end=b.length-22;
 check(end>=0&&b.readUInt32LE(end)===0x06054b50&&!b.readUInt16LE(end+20)&&!b.readUInt32LE(end+4));
 const count=b.readUInt16LE(end+10),central=b.readUInt32LE(end+16);
 check(count<=512&&count===b.readUInt16LE(end+8));
 let index=central,remaining=limit;
 const names=new Set<string>(),ranges:[number,number][]=[];
 for(let i=0;i<count;i++){
  const flags=b.readUInt16LE(index+8),method=b.readUInt16LE(index+10),size=b.readUInt32LE(index+20);
  const length=b.readUInt32LE(index+24),n=b.readUInt16LE(index+28),at=b.readUInt32LE(index+42);
  const name=b.toString('utf8',index+46,index+46+n);
  check(!names.has(name)&&/^(?:mimetype|version\.xml|settings\.xml|Contents\/(?:header\.xml|section\d+\.xml|content\.hpf)|Preview\/Prv(?:Text\.txt|Image\.png)|META-INF\/(?:manifest\.xml|container\.(?:xml|rdf)|rhwp-hwp5-origin))$/.test(name));
  names.add(name);
  check(!(flags&~0x806)&&(method===0||method===8)&&length<=remaining&&at+30<=central&&b.readUInt32LE(at)===0x04034b50);
  check(b.readUInt16LE(at+6)===flags&&b.readUInt16LE(at+8)===method&&b.readUInt16LE(at+26)===n&&b.toString('utf8',at+30,at+30+n)===name);
  check(b.subarray(at+14,at+26).equals(b.subarray(index+16,index+28)));
  const start=at+30+n+b.readUInt16LE(at+28);
  check(start+size<=central);
  ranges.push([at,start+size]);
  const packed=b.subarray(start,start+size);
  const raw=method===0?packed:inflateRawSync(packed,{maxOutputLength:Math.max(1,length)});
  check(raw.length===length&&crc32(raw)===b.readUInt32LE(at+14));
  remaining-=length;
  if(name==='mimetype')check(raw.toString()==='application/hwp+zip');
  if(/\.(xml|hpf|rdf)$/.test(name)){
   const text=new TextDecoder('utf-8',{fatal:true}).decode(raw);
   check(!/\0|<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|<(?:[\w.-]+:)?(?:script|ole|include|encryption-data|binaryData|object)\b|(?:file|data|javascript):|(?:HYPERLINK|DDEAUTO)/i.test(text));
   for(const ref of text.matchAll(/\b(?:href|src|full-path|target|path|base)\s*=\s*(["'])([\s\S]*?)\1/gi)){
    check(!ref[2]||/^(?:Contents\/(?:header|section\d+)\.xml|Preview\/PrvText\.txt|Contents\/content\.hpf|META-INF\/container\.rdf|settings\.xml|\/)$/.test(ref[2]));
   }
  }
  index+=46+n+b.readUInt16LE(index+30)+b.readUInt16LE(index+32);
 }
 let next=0;
 for(const [start,stop] of ranges.sort((a,b)=>a[0]-b[0])){check(start===next);next=stop;}
 check(next===central&&index===end&&['mimetype','Contents/header.xml','Contents/section0.xml','Contents/content.hpf'].every(n=>names.has(n)));
}

// HWP 5, CFB v3 with inline DIFAT only. Inspect both FATs and the actual
// FileHeader stream (never a byte-pattern search). Reject embedded objects.
function hwp(b:Buffer){
 const u=(i:number)=>b.readUInt32LE(i),end=0xfffffffe;
 check(b.length%512===0&&b.toString('hex',0,8)==='d0cf11e0a1b11ae1'&&b.readUInt16LE(26)===3&&u(28)===0x9fffe&&b.readUInt16LE(32)===6&&u(56)===4096&&!u(72));
 const count=b.length/512-1,fats=u(44);
 check(fats>0&&fats<=109&&count<=128*fats);
 const used=new Set<number>(),smallUsed=new Set<number>();
 function sector(id:number){
  check(id<count&&!used.has(id));used.add(id);
  return b.subarray((id+1)*512,(id+2)*512);
 }
 const fat=Buffer.concat(Array.from({length:fats},(_,i)=>sector(u(76+i*4))));
 function chain(id:number,max:number,mini?:{table:Buffer;pool:Buffer}){
  const parts:Buffer[]=[];
  while(id!==end){
   check(parts.length<max);
   if(mini){
    check(!smallUsed.has(id)&&64*(id+1)<=mini.pool.length);
    smallUsed.add(id);parts.push(mini.pool.subarray(64*id,64*(id+1)));
   }else parts.push(sector(id));
   id=(mini?.table??fat).readUInt32LE(4*id);
  }
  return Buffer.concat(parts);
 }
 const dir=chain(u(48),128);
 const size=(i:number)=>{check(!dir.readUInt32LE(i+124));return dir.readUInt32LE(i+120);};
 const start=(i:number)=>dir.readUInt32LE(i+116);
 check(dir[66]===5&&size(0)<=limit);
 const mini={table:chain(u(60),u(64)),pool:chain(start(0),Math.ceil(size(0)/512)).subarray(0,size(0))};
 const streams=new Map<string,Buffer>();
 for(let i=128;i<dir.length;i+=128){
  const type=dir[i+66];if(type===0)continue;
  const n=dir.readUInt16LE(i+64);
  check(n>=4&&n<=64&&n%2===0&&dir.readUInt16LE(i+n-2)===0);
  const name=dir.toString('utf16le',i,i+n-2);
  if(type===1){check(/^(BodyText|DocOptions|Scripts)$/.test(name));continue;}
  check(type===2&&!streams.has(name)&&/^(FileHeader|DocInfo|Section\d+|PrvImage|PrvText|DefaultJScript|JScriptVersion|_LinkDoc|\x05HwpSummaryInformation|RhwpLineSegTags)$/.test(name));
  const len=size(i),small=len<4096;
  const data=chain(start(i),Math.ceil(len/(small?64:512)),small?mini:undefined);
  check(data.length>=len);streams.set(name,data.subarray(0,len));
 }
 const header=streams.get('FileHeader');
 check(header&&header.length===256&&header.toString('ascii',0,17)==='HWP Document File'&&header[35]===5&&header.readUInt32LE(36)<=1);
 check(streams.has('DocInfo')&&streams.has('Section0'));
 let remaining=limit;
 for(const [name,data] of streams){
  if(name==='_LinkDoc')check(data.readUInt16LE(0)===0);
  if(!/^(Section\d+|DocInfo|DefaultJScript|JScriptVersion)$/.test(name))continue;
  check(remaining>0);
  const raw=header[36]?inflateRawSync(data,{maxOutputLength:remaining}):data;
  remaining-=raw.length;check(remaining>=0&&raw.length>0);
  if(name==='DefaultJScript'){check(raw.toString('hex')==='00000000000000000000000000000000ffffffff');continue;}
  if(name==='JScriptVersion'){check(raw.toString('hex')==='0100000000000000');continue;}
  for(let p=0;p<raw.length;){
   const tag=raw.readUInt32LE(p);p+=4;
   let bytes=tag>>>20;if(bytes===4095){bytes=raw.readUInt32LE(p);p+=4;}
   check(p+bytes<=raw.length&&(tag&1023)!==18);
   p+=bytes;
  }
 }
}
export function checkExternalDocument(bytes:Buffer,extension:string){
 try{
  check(bytes.length<=6*1024*1024);
  if(extension==='.hwpx')hwpx(bytes);
  else{check(extension==='.hwp');hwp(bytes);}
 }catch{throw Error('CORRUPT_DOCUMENT');}
}
