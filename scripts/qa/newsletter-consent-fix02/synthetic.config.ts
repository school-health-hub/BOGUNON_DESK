import {defineConfig} from 'vitest/config';
import base from '../../../vite.config';
export default defineConfig(async env=>{const config=await(typeof base==='function'?base(env):base);return {...config,test:{...config.test,setupFiles:[...(config.test?.setupFiles??[]),'scripts/qa/newsletter-consent-fix02/no-live-fetch.ts']}};});
