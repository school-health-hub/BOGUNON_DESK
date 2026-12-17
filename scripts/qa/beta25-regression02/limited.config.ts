import {defineConfig} from 'vitest/config';
import {BaseSequencer} from 'vitest/node';
import base from '../../../vite.config';
class LimitedOrder extends BaseSequencer{async sort(files:any[]){const order:string[]=JSON.parse(process.env.REG02_ORDER??'[]');if(!order.length)return super.sort(files);const rank=(f:any)=>order.findIndex(n=>f.moduleId.replaceAll('\\','/').endsWith('/'+n));return [...files].sort((a,b)=>rank(a)-rank(b));}}
export default defineConfig(async env=>{const config=await(typeof base==='function'?base(env):base),original=(config as any).test??{};return {...config,test:{...original,sequence:{...original.sequence,sequencer:LimitedOrder},setupFiles:[...(original.setupFiles??[]),...(process.env.REG02_OBSERVE_ACCOUNT==='1'?['scripts/qa/beta25-regression02/account-observer.ts']:[])]}};});
