import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {imageDimensions} from './purchase-image-files.js';
/** Memory input only, never a renderer-selected filesystem path. One owned, short-lived handoff. */
export class OfficialCaptureInbox{
 private root:string|null=null;private paths:string[]|null=null;private busy=false;
 constructor(private readonly tempRoot:string){}
 get pending(){return this.root!==null||this.busy;}
 async stage(input:unknown){
  if(this.pending||!Array.isArray(input)||input.length<1||input.length>10)throw Error('Invalid capture');
  let total=0;
  for(const bytes of input){if(!(bytes instanceof Uint8Array)||bytes.byteLength<1||bytes.byteLength>10*1024*1024)throw Error('Invalid capture');total+=bytes.byteLength;if(total>30*1024*1024)throw Error('Capture limit');imageDimensions(Buffer.from(bytes));}
  this.busy=true;
  try{
   this.root=await mkdtemp(join(this.tempRoot,'bogunon-official-handoff-'));this.paths=[];
   for(const [i,bytes] of input.entries()){const path=join(this.root,i+'.png');await writeFile(path,bytes,{flag:'wx',mode:0o600});this.paths.push(path);}
  }catch(error){await this.clear();throw error;}finally{this.busy=false;}
 }
 take(){const paths=this.paths;this.paths=null;return paths??undefined;}
 async clear(){const root=this.root;this.root=null;this.paths=null;if(root)await rm(root,{recursive:true,force:true});}
}
