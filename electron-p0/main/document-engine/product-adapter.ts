import type {DocumentCapabilities,DocumentFileInfo,DocumentJobResponse} from '../../document-engine-protocol.js';
import type {ProductDocumentCreateHwpx,ProductDocumentEditHwpx,ProductDocumentFileInfo,ProductDocumentRead,ProductDocumentReadOutput,ProductDocumentSelectInput,ProductDocumentSelectOutput} from '../../product-document-protocol.js';
import {createInput,editInput} from './contracts.js';
import {DocumentGrantStore,type DocumentOwner} from './grant-store.js';
import type {DocumentProcessingService} from './service.js';

type Service=Pick<DocumentProcessingService,'getCapabilities'|'readDocument'|'createHwpx'|'editHwpxCopy'|'cancelJob'|'getJobStatus'|'cancelJobsForOwner'|'dispose'>;
type Ports=Readonly<{pickInput(consumer:'official-document',operation:'read-document'|'edit-hwpx-copy'):Promise<string|undefined>;pickOutput(consumer:'official-document'|'general-writer',operation:'create-hwpx'|'edit-hwpx-copy'):Promise<string|undefined>}>;
const exact=(value:unknown,keys:readonly string[])=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')===[...keys].sort().join(',');
const grantId=(value:unknown)=>typeof value==='string'&&/^[0-9a-f-]{36}$/i.test(value);
const file=(value:DocumentFileInfo):ProductDocumentFileInfo=>({name:value.name,bytes:value.bytes,sha256:value.sha256,format:value.format});
const sanitize=<T>(response:DocumentJobResponse<T>):DocumentJobResponse<T>=>{
 const output=response.output as unknown;
 if(!output||typeof output!=='object')return response;
 if('text' in output&&'file' in output)return {...response,output:{text:(output as {text:string}).text,file:file((output as {file:DocumentFileInfo}).file)} as T};
 if('path' in output&&'name' in output)return {...response,output:file(output as DocumentFileInfo) as T};
 return response;
};

/** Product boundary: renderer inputs carry grants, never executable arguments, environment values or paths. */
export class ProductDocumentAdapter{
 constructor(private readonly service:Service,private readonly grants:DocumentGrantStore,private readonly ports:Ports){}
 getCapabilities(owner:DocumentOwner):Promise<DocumentJobResponse<DocumentCapabilities>>{return this.service.getCapabilities(owner);}
 async selectInput(value:unknown,owner:DocumentOwner){
  if(!exact(value,['consumer','operation']))throw Error('INPUT_INVALID');const request=value as ProductDocumentSelectInput;
  if(request.consumer!=='official-document'||!['read-document','edit-hwpx-copy'].includes(request.operation))throw Error('INPUT_INVALID');const path=await this.ports.pickInput(request.consumer,request.operation);return path?this.grants.issueInput(owner,path,request.consumer,request.operation):null;
 }
 async selectOutput(value:unknown,owner:DocumentOwner){
  if(!exact(value,['consumer','operation']))throw Error('INPUT_INVALID');const request=value as ProductDocumentSelectOutput;
  const allowed=request.consumer==='official-document'&&['create-hwpx','edit-hwpx-copy'].includes(request.operation)||request.consumer==='general-writer'&&request.operation==='create-hwpx';if(!allowed)throw Error('INPUT_INVALID');const path=await this.ports.pickOutput(request.consumer as 'official-document'|'general-writer',request.operation);return path?this.grants.issueOutput(owner,path,request.consumer,request.operation):null;
 }
 async readDocument(value:unknown,owner:DocumentOwner):Promise<DocumentJobResponse<ProductDocumentReadOutput>>{
  if(!exact(value,['consumer','grantId'])||!grantId((value as ProductDocumentRead).grantId)||(value as ProductDocumentRead).consumer!=='official-document')throw Error('INPUT_INVALID');const request=value as ProductDocumentRead,selected=await this.grants.consume(owner,request.grantId,request.consumer,'read-document');return sanitize(await this.service.readDocument({path:selected.path},owner)) as DocumentJobResponse<ProductDocumentReadOutput>;
 }
 async createHwpx(value:unknown,owner:DocumentOwner):Promise<DocumentJobResponse<ProductDocumentFileInfo>>{
  if(!exact(value,['consumer','markdown','outputGrantId'])||!grantId((value as ProductDocumentCreateHwpx).outputGrantId)||!['official-document','general-writer'].includes((value as ProductDocumentCreateHwpx).consumer))throw Error('INPUT_INVALID');const request=value as ProductDocumentCreateHwpx,selected=await this.grants.consume(owner,request.outputGrantId,request.consumer,'create-hwpx');createInput({markdown:request.markdown,outputPath:selected.path});return sanitize(await this.service.createHwpx({markdown:request.markdown,outputPath:selected.path},owner)) as DocumentJobResponse<ProductDocumentFileInfo>;
 }
 async editHwpxCopy(value:unknown,owner:DocumentOwner):Promise<DocumentJobResponse<ProductDocumentFileInfo>>{
  if(!exact(value,['consumer','inputGrantId','operations','outputGrantId']))throw Error('INPUT_INVALID');const request=value as ProductDocumentEditHwpx;if(request.consumer!=='official-document'||!grantId(request.inputGrantId)||!grantId(request.outputGrantId))throw Error('INPUT_INVALID');
  const input=await this.grants.consume(owner,request.inputGrantId,request.consumer,'edit-hwpx-copy'),output=await this.grants.consume(owner,request.outputGrantId,request.consumer,'edit-hwpx-copy');editInput({inputPath:input.path,outputPath:output.path,operations:request.operations});return sanitize(await this.service.editHwpxCopy({inputPath:input.path,outputPath:output.path,operations:request.operations},owner)) as DocumentJobResponse<ProductDocumentFileInfo>;
 }
 cancelJob(value:unknown,owner:DocumentOwner){if(!exact(value,['jobId']))throw Error('INPUT_INVALID');return sanitize(this.service.cancelJob(value,owner));}
 getJobStatus(value:unknown,owner:DocumentOwner){if(!exact(value,['jobId']))throw Error('INPUT_INVALID');return sanitize(this.service.getJobStatus(value,owner));}
 revoke(owner:DocumentOwner){this.grants.revokeOwner(owner);this.service.cancelJobsForOwner(owner);}
 async dispose(){this.grants.dispose();await this.service.dispose();}
}
