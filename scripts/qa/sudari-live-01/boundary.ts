import {open} from 'node:fs/promises';
import type {ChatGptNativePort} from '../../../electron-p0/main/chatgpt-native.js';
import {AiSafetyError} from '../../../electron-p0/main/ai-safety/privacy.js';

export const prompt = '보건실 운영시간 안내 문구를 한 문장으로 써 주세요.';

export function oneRequest(native: ChatGptNativePort, ledger: string, permitted: ()=>boolean, completed: (model:string)=>void): ChatGptNativePort {
  return {
    async generate(approval,generation,model,signal){
      const exact = JSON.stringify({model,input:[{role:'user',content:prompt}],store:false,stream:true});
      if (!permitted() || signal.aborted || approval.body!==exact)
        throw new AiSafetyError('UNINSPECTABLE');
      // Consume before dispatch. A failed or interrupted attempt is never retried.
      const handle=await open(ledger,'wx').catch(error=>{
        if(error?.code==='EEXIST')throw new AiSafetyError('CHANGED','DUPLICATE_REQUEST');
        throw error;
      });
      try{await handle.writeFile(JSON.stringify({state:'consumed',model}));await handle.sync();}
      finally{await handle.close();}
      if (!permitted() || signal.aborted) throw new AiSafetyError('CANCELLED');
      const result=await native.generate(approval,generation,model,signal);
      if(!signal.aborted)completed(model);
      return result;
    },
  };
}
