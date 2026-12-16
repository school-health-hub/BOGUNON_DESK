import type {IpcResult} from '../../protocol.js';
import type {DocumentJobResponse} from '../../document-engine-protocol.js';
import type {DocumentProcessingService} from './service.js';

type Event={sender:unknown;senderFrame:unknown};
type Service=Pick<DocumentProcessingService,'getCapabilities'|'readDocument'|'createHwpx'|'editHwpxCopy'|'cancelJob'|'getJobStatus'>;
const failure=(code:'FORBIDDEN'|'INVALID_INPUT'|'INTERNAL_ERROR'):IpcResult<never>=>({ok:false,error:{code,message:code==='FORBIDDEN'?'허용되지 않은 문서 처리 요청입니다.':code==='INVALID_INPUT'?'문서 처리 입력 형식을 확인해 주세요.':'문서 엔진을 사용할 수 없습니다. 기존 문서와 기능은 유지됩니다.',retryable:code==='INTERNAL_ERROR'}});

/** Restricted handlers only. No executable, argv, environment, URL or general command crosses IPC. */
export function createDocumentProcessingHandlers(service:Service,authorize:(event:Event)=>void){
 const allowed=(event:Event)=>{try{authorize(event);return true;}catch{return false;}};
 const one=(method:'readDocument'|'createHwpx'|'editHwpxCopy'|'cancelJob'|'getJobStatus')=>async(event:Event,...args:unknown[]):Promise<IpcResult<DocumentJobResponse>>=>{
  if(!allowed(event))return failure('FORBIDDEN');if(args.length!==1)return failure('INVALID_INPUT');
  try{return {ok:true,data:await service[method](args[0])};}catch{return failure('INTERNAL_ERROR');}
 };
 return {
  capabilities:async(event:Event,...args:unknown[]):Promise<IpcResult<DocumentJobResponse>>=>{if(!allowed(event))return failure('FORBIDDEN');if(args.length)return failure('INVALID_INPUT');try{return {ok:true,data:await service.getCapabilities()};}catch{return failure('INTERNAL_ERROR');}},
  read:one('readDocument'),createHwpx:one('createHwpx'),editHwpxCopy:one('editHwpxCopy'),cancel:one('cancelJob'),status:one('getJobStatus'),
 };
}
