import {checkedConfig, type H1Config} from '../../hosted-h1/server/http.js';
export const PROJECT_REF = 'xxownwxxajzrviuvvfiu';
export interface ProductionConfig {
  enabled: boolean; projectRef: typeof PROJECT_REF; origin: string; publicKey: string;
  appOrigin: string; sessionDirectory: string; sessionKey: string; replicas: 1;
}
/** Server/Main only. No environment defaults may select another Supabase project. */
export function productionConfig(env: NodeJS.ProcessEnv): ProductionConfig {
  if (env.SCHOOL_WORKSPACE_ENABLE !== 'approved-production') throw Error('workspace_closed');
  if (env.SCHOOL_SUPABASE_PROJECT_REF !== PROJECT_REF || env.SCHOOL_SUPABASE_URL !== `https://${PROJECT_REF}.supabase.co`)
    throw Error('workspace_project_mismatch');
  const origin = env.SCHOOL_WEB_ORIGIN ?? '', u = new URL(origin);
  if (u.protocol !== 'https:' || u.origin !== origin || u.username || u.password) throw Error('workspace_origin_invalid');
  if (!env.SCHOOL_SESSION_DIRECTORY?.startsWith('/') || !/^[a-f0-9]{64}$/.test(env.SCHOOL_SESSION_KEY ?? '') || env.SCHOOL_WEB_REPLICAS !== '1')
    throw Error('workspace_storage_required');
  checkedConfig({mode:'hosted-candidate',origin:env.SCHOOL_SUPABASE_URL,projectRef:PROJECT_REF,publicKey:env.SCHOOL_SUPABASE_PUBLISHABLE_KEY ?? ''});
  return {enabled:true,projectRef:PROJECT_REF,origin:env.SCHOOL_SUPABASE_URL,publicKey:env.SCHOOL_SUPABASE_PUBLISHABLE_KEY!,
    appOrigin:origin,sessionDirectory:env.SCHOOL_SESSION_DIRECTORY!,sessionKey:env.SCHOOL_SESSION_KEY!,replicas:1};
}
export function httpConfig(c: Pick<ProductionConfig,'projectRef'|'origin'|'publicKey'>): H1Config {
  if(c.projectRef!==PROJECT_REF || c.origin!==`https://${PROJECT_REF}.supabase.co`) throw Error('workspace_project_mismatch');
  return checkedConfig({mode:'hosted-candidate',...c});
}
