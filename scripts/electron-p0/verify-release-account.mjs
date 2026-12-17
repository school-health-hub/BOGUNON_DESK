import {readFile} from 'node:fs/promises';

export function requirePublicAccount(config, origin, parse, env=process.env) {
  const url=env.VITE_SUPABASE_URL?.trim();
  const key=env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || (url!==origin && url!==origin+'/') || !key ||
      !parse(config) || config.origin!==origin || config.publishableKey!==key ||
      Object.keys(config).sort().join(',')!=='origin,publishableKey') {
    throw Error('Official packaging requires the production public account configuration');
  }
}

export async function verifyReleaseAccount() {
  const {parseAccountConfig}=await import('../../build/electron-p0-app/main/account-network.js');
  const {origin}=JSON.parse(await readFile('config/production-supabase.json','utf8'));
  const config=JSON.parse(await readFile('build/electron-p0-app/account-config.json','utf8'));
  requirePublicAccount(config,origin,parseAccountConfig);
}
