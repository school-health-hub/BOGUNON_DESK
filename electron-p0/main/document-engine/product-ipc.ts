import {randomUUID} from 'node:crypto';
import type {DocumentCapabilities,DocumentJobResponse} from '../../document-engine-protocol.js';
import type {IpcResult} from '../../protocol.js';
import {DOCUMENT_ENGINE_SOURCE,DOCUMENT_ENGINE_VERSION} from './manifest.js';
import {DocumentOwnerRegistry} from './grant-store.js';
import type {ProductDocumentAdapter} from './product-adapter.js';

type Event={sender:unknown;senderFrame:unknown};
type Adapter=Pick<ProductDocumentAdapter,'getCapabilities'|'selectInput'|'selectOutput'|'readDocument'|'createHwpx'|'editHwpxCopy'|'cancelJob'|'getJobStatus'|'revoke'|'dispose'>;
const limitations=Object.freeze(['문서 엔진 제품 연결 후보가 비활성화되어 있습니다.']);
const unavailable=():DocumentJobResponse<DocumentCapabilities>=>({jobId:randomUUID(),operation:'capabilities',success:false,status:'unavailable',output:{available:false,engineVersion:DOCUMENT_ENGINE_VERSION,sourceSha:DOCUMENT_ENGINE_SOURCE,operations:{readHwp:false,readHwpx:false,createHwpx:false,editHwpxCopy:false},limits:{concurrency:1,timeoutMs:30_000,maxInputBytes:25*1024*1024,maxTextBytes:2*1024*1024,maxOutputBytes:25*1024*1024},limitations},errorCode:'ENGINE_UNAVAILABLE',warnings:[],limitations});
const failure=(code:'FORBIDDEN'|'INVALID_INPUT'|'INTERNAL_ERROR'|'CONFLICT'):IpcResult<never>=>({ok:false,error:{code,message:code==='FORBIDDEN'?'허용되지 않은 문서 처리 요청입니다.':code==='INVALID_INPUT'?'문서 처리 입력 형식을 확인해 주세요.':code==='CONFLICT'?'같은 이름의 파일이 이미 있습니다. 기존 파일은 덮어쓰지 않았습니다.':'문서 엔진을 사용할 수 없습니다. 기존 기능은 유지됩니다.',retryable:code==='INTERNAL_ERROR'}});

/** Lazy C1 product wiring. Disabled mode never invokes the adapter factory or engine probe. */
export function createProductDocumentHandlers(options:Readonly<{enabled:boolean;factory:()=>Promise<Adapter>|Adapter;authorize:(event:Event,value?:unknown)=>void}>){
 const owners=new DocumentOwnerRegistry();let instance:Adapter|undefined,pending:Promise<Adapter>|undefined,disposed=false;const watched=new WeakSet<object>();
 const adapter=async()=>{if(!options.enabled||disposed)throw Error('ENGINE_UNAVAILABLE');if(instance)return instance;pending??=Promise.resolve(options.factory()).then(value=>(instance=value));return pending;};
 const allowed=(event:Event,value?:unknown)=>{try{options.authorize(event,value);return true;}catch{return false;}};
 const owner=(event:Event)=>{if(!event.sender||typeof event.sender!=='object'||!event.senderFrame||typeof event.senderFrame!=='object')throw Error('FORBIDDEN');const sender=event.sender as object&{once?:(name:string,fn:()=>void)=>void;on?:(name:string,fn:()=>void)=>void};
  if(!watched.has(sender)&&sender.once&&sender.on){watched.add(sender);const revoke=()=>owners.revokeSender(sender,value=>instance?.revoke(value));sender.once('destroyed',revoke);sender.on('will-navigate',revoke);sender.on('render-process-gone',revoke);}return owners.owner(sender,event.senderFrame as object);};
 const call=(method:'selectInput'|'selectOutput'|'readDocument'|'createHwpx'|'editHwpxCopy'|'cancelJob'|'getJobStatus',count=1)=>async(event:Event,...args:unknown[]):Promise<IpcResult<unknown>>=>{
  if(!allowed(event,args[0]))return failure('FORBIDDEN');if(args.length!==count)return failure('INVALID_INPUT');try{return {ok:true,data:await (await adapter())[method](args[0],owner(event))};}catch(error){return failure(error instanceof Error&&error.message==='INPUT_INVALID'?'INVALID_INPUT':error instanceof Error&&error.message==='OUTPUT_EXISTS'?'CONFLICT':'INTERNAL_ERROR');}
 };
 return {
  capabilities:async(event:Event,...args:unknown[]):Promise<IpcResult<DocumentJobResponse<DocumentCapabilities>>>=>{if(!allowed(event))return failure('FORBIDDEN');if(args.length)return failure('INVALID_INPUT');if(!options.enabled)return {ok:true,data:unavailable()};try{return {ok:true,data:await (await adapter()).getCapabilities(owner(event))};}catch{return {ok:true,data:unavailable()};}},
  selectInput:call('selectInput'),selectOutput:call('selectOutput'),read:call('readDocument'),createHwpx:call('createHwpx'),editHwpxCopy:call('editHwpxCopy'),cancel:call('cancelJob'),status:call('getJobStatus'),
  async dispose(){disposed=true;const current=instance??await pending?.catch(()=>undefined);await current?.dispose();},
  get initialized(){return instance!==undefined;},
 };
}
