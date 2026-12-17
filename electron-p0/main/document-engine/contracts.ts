import type {DocumentCreateHwpxInput,DocumentEditHwpxInput,DocumentEditOperation,DocumentReadInput} from '../../document-engine-protocol.js';

const exact=(value:unknown,keys:readonly string[]):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')===[...keys].sort().join(',');
const safeText=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&!value.includes('\0')&&Buffer.byteLength(value,'utf8')<=max;

export function readInput(value:unknown):DocumentReadInput{if(!exact(value,['path'])||!safeText(value.path,32768))throw Error();return {path:value.path as string};}
// Keep prose and tables. Images, raw tags and resource destinations are outside this subset.
function safeMarkdown(text:string){
 return !/!\s*\[|<\s*(?:[!/?]|[a-z])|\b(?:file|data|blob):|\\\\|[a-z]:[\\/](?!\/)|]\s*\(|^[^\S\r\n\u2028\u2029]*\[[^\]\r\n\u2028\u2029]+\]:/im.test(text)
  && !/(?:^|[^:])\/\//m.test(text);
}
export function createInput(value:unknown):DocumentCreateHwpxInput{if(!exact(value,['markdown','outputPath'])||!safeText(value.markdown,2*1024*1024)||!safeText(value.outputPath,32768))throw Error();if(!safeMarkdown(value.markdown as string))throw Error("INPUT_INVALID");return {markdown:value.markdown as string,outputPath:value.outputPath as string};}
export function editInput(value:unknown):DocumentEditHwpxInput{
 if(!exact(value,['inputPath','operations','outputPath'])||!safeText(value.inputPath,32768)||!safeText(value.outputPath,32768)||!Array.isArray(value.operations)||!value.operations.length||value.operations.length>100)throw Error();
 const operations=value.operations.map(operation=>{
  if(!operation||typeof operation!=='object'||Array.isArray(operation))throw Error();
  if(!exact(operation,'occurrence' in operation?['find','occurrence','op','replace']:['find','op','replace'])||operation.op!=='replace_text'||!safeText(operation.find,65536)||typeof operation.replace!=='string'||operation.replace.includes('\0')||Buffer.byteLength(operation.replace)>65536)throw Error();
  if('occurrence' in operation&&(!Number.isSafeInteger(operation.occurrence)||(operation.occurrence as number)<1||(operation.occurrence as number)>10000))throw Error();
  return {op:'replace_text',find:operation.find as string,replace:operation.replace as string,...('occurrence' in operation?{occurrence:operation.occurrence as number}:{})} satisfies DocumentEditOperation;
 });
 return {inputPath:value.inputPath as string,outputPath:value.outputPath as string,operations};
}
