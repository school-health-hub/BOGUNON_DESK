import {randomUUID} from 'node:crypto';
import {SupabaseIdentityProvider} from '../../auth/server/supabase-provider.js';
import type {SecretSession} from '../../auth/server/ports.js';
import {H1Http} from '../../hosted-h1/server/http.js';
/** Persist a Workspace revocation tombstone as well as asking official Auth to log out. */
export class WorkspaceIdentityProvider extends SupabaseIdentityProvider {
  constructor(private http:H1Http){super(http.config.origin,http.config.publicKey,http.fetch);}
  override async revoke(session:SecretSession){
    let failed=false;
    try{await this.http.rpc(session.accessToken,'ws_v1_revoke_current_session',{p_request_id:randomUUID()},AbortSignal.timeout(10000));}catch{failed=true;}
    try{await super.revoke(session);}catch{failed=true;}
    if(failed)throw Error('remote_revocation_unconfirmed');
  }
}
