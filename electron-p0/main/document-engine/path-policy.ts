import {lstat,realpath} from 'node:fs/promises';
import {dirname,isAbsolute,parse,relative,resolve,win32} from 'node:path';

export class DocumentPathError extends Error{}
export const forbiddenWindowsPath=(path:string)=>/^[\\/]{2}/.test(path)||/^\\\\/.test(path)||/^\\\\[?.]\\/.test(path)||/^[A-Za-z]:[^\\/]/.test(path)||path.split(/[\\/]/).some((part,index)=>index>0&&part.includes(':'));
const inside=(root:string,path:string)=>{const r=relative(root,path);return r===''||(!r.startsWith('..')&&!isAbsolute(r));};

export async function rejectLinks(path:string,stop:string,allowMissingLeaf:boolean,allowMissingTail=false){
 const chain:string[]=[];let current=path;
 while(true){
  chain.unshift(current);if(current===stop)break;const parent=dirname(current);if(parent===current)throw new DocumentPathError("root mismatch");current=parent;
 }
 for(const current of chain){
  try{const info=await lstat(current);if(info.isSymbolicLink())throw new DocumentPathError('linked path');}
  catch(error){if(allowMissingTail&&(error as NodeJS.ErrnoException).code==='ENOENT')return;if(allowMissingLeaf&&current===path&&(error as NodeJS.ErrnoException).code==='ENOENT'){}else if((error as NodeJS.ErrnoException).code==='ENOENT')throw new DocumentPathError('missing path');else throw error;}

 }
}

export class DocumentPathPolicy{
 private roots:readonly string[]=[];
 constructor(private readonly configuredRoots:readonly string[]){if(!configuredRoots.length)throw new DocumentPathError('missing roots');}
 async ready(){
  const values:string[]=[];
  for(const root of this.configuredRoots){if(!isAbsolute(root)||forbiddenWindowsPath(root))throw new DocumentPathError('invalid root');await rejectLinks(resolve(root),parse(resolve(root)).root,false);const actual=await realpath(root);await rejectLinks(actual,parse(actual).root,false);values.push(actual);}
  this.roots=Object.freeze(values);return this;
 }
 private async rootFor(path:string,output:boolean){
  if(!this.roots.length)throw new DocumentPathError('not ready');
  if(typeof path!=='string'||!path||path.includes('\0')||!isAbsolute(path)||forbiddenWindowsPath(path)||win32.basename(path).includes(':'))throw new DocumentPathError('invalid path');
  const absolute=resolve(path),candidate=output?dirname(absolute):absolute;if(!this.roots.some(root=>inside(root,candidate)))throw new DocumentPathError("outside root");await rejectLinks(candidate,parse(candidate).root,false);
  const canonical=await realpath(candidate).catch(()=>{throw new DocumentPathError('missing path');});
  const comparable=(value:string)=>process.platform==='win32'?value.toLowerCase():value;if(comparable(canonical)!==comparable(resolve(candidate)))throw new DocumentPathError('linked path');
  const root=this.roots.find(value=>inside(value,canonical));if(!root)throw new DocumentPathError('outside root');
  await rejectLinks(output?absolute:canonical,root,output);return {absolute,root,canonical};
 }
 async input(path:string){return (await this.rootFor(path,false)).canonical;}
 async output(path:string){const checked=await this.rootFor(path,true);try{await lstat(checked.absolute);throw new DocumentPathError('output exists');}catch(error){if((error as NodeJS.ErrnoException).code!=='ENOENT')throw error;}return checked.absolute;}
}
