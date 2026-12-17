import {httpConfig,PROJECT_REF} from '../config.js';
import {ORIGIN} from './engine.js';
import {checkedDatabaseUrl} from './postgres.js';
export function serverlessConfig(env:NodeJS.ProcessEnv){
 if(env.SCHOOL_WORKSPACE_ENABLE!=='approved-production')throw Error('workspace_closed');
 if(env.SCHOOL_SUPABASE_PROJECT_REF!==PROJECT_REF||env.SCHOOL_SUPABASE_URL!==`https://${PROJECT_REF}.supabase.co`||env.SCHOOL_WEB_ORIGIN!==ORIGIN)throw Error('workspace_target_mismatch');
 if(!/^[a-f0-9]{64}$/.test(env.SCHOOL_SESSION_KEY??''))throw Error('bff_key_required');
 const http=httpConfig({projectRef:PROJECT_REF,origin:env.SCHOOL_SUPABASE_URL,publicKey:env.SCHOOL_SUPABASE_PUBLISHABLE_KEY??''});
 const databaseUrl=checkedDatabaseUrl(env.SCHOOL_BFF_DATABASE_URL??'');
 return{http,databaseUrl,key:env.SCHOOL_SESSION_KEY!,origin:ORIGIN};
}
