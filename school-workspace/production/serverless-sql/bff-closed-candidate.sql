-- Independent BFF auth store REVIEW candidate. NOT part of core54/MFA/Instructor install-lock.
BEGIN;
SET LOCAL lock_timeout='5s';
SELECT pg_advisory_xact_lock(hashtextextended('bogunon:workspace-bff:v1',0));
DO $guard$ BEGIN
 IF current_user<>session_user OR current_user<>'postgres' OR current_database()<>'postgres'
 OR current_setting('bogunon.bff_target',true)IS DISTINCT FROM 'xxownwxxajzrviuvvfiu'
 OR current_setting('bogunon.bff_plan',true)IS DISTINCT FROM 'REVIEW-CLOSED'
 OR (SELECT rolsuper FROM pg_roles WHERE rolname=current_user)
 THEN RAISE EXCEPTION 'bff_explicit_closed_review_required';END IF;
 IF to_regnamespace('workspace_bff_private')IS NOT NULL OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('ws_bff_owner','ws_bff_backend'))
 THEN RAISE EXCEPTION 'bff_name_collision_manual_review';END IF;
END $guard$;
CREATE ROLE ws_bff_owner NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB NOREPLICATION;
CREATE ROLE ws_bff_backend NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB NOREPLICATION;
GRANT ws_bff_owner TO postgres WITH INHERIT FALSE, SET TRUE;
CREATE SCHEMA workspace_bff_private AUTHORIZATION ws_bff_owner;
SET LOCAL ROLE ws_bff_owner;
REVOKE ALL ON SCHEMA workspace_bff_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE workspace_bff_private.records(
 namespace text NOT NULL CHECK(namespace IN('flow','session')),
 key_hash text NOT NULL CHECK(key_hash~'^[a-f0-9]{64}$'),
 revision bigint NOT NULL CHECK(revision>0),
 expires_at timestamptz NOT NULL,
 ciphertext text,
 revoked boolean NOT NULL DEFAULT false,
 PRIMARY KEY(namespace,key_hash),
 CHECK((revoked AND ciphertext IS NULL)OR(NOT revoked AND ciphertext IS NOT NULL AND length(ciphertext)BETWEEN 1 AND 65536))
);
ALTER TABLE workspace_bff_private.records ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_bff_private.records FORCE ROW LEVEL SECURITY;
CREATE POLICY backend_records ON workspace_bff_private.records FOR ALL TO ws_bff_backend USING(true)WITH CHECK(true);
GRANT USAGE ON SCHEMA workspace_bff_private TO ws_bff_backend;
GRANT SELECT,INSERT,UPDATE ON workspace_bff_private.records TO ws_bff_backend;
-- No DELETE for backend: revocation tombstones cannot be resurrected by stale CAS.
CREATE INDEX records_expiry ON workspace_bff_private.records(expires_at);
CREATE FUNCTION workspace_bff_private.cas(n text,k text,ev bigint,c text,e timestamptz,r boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE changed integer;
BEGIN
 IF n NOT IN('flow','session')OR k!~'^[a-f0-9]{64}$'OR ev<0 OR e IS NULL THEN RAISE EXCEPTION 'invalid_bff_record';END IF;
 IF ev=0 THEN
  INSERT INTO workspace_bff_private.records(namespace,key_hash,revision,expires_at,ciphertext,revoked)
  VALUES(n,k,1,e,c,r)ON CONFLICT DO NOTHING;
 ELSE
  UPDATE workspace_bff_private.records SET revision=revision+1,ciphertext=c,expires_at=e,revoked=r
  WHERE namespace=n AND key_hash=k AND revision=ev AND NOT revoked;
 END IF;
 GET DIAGNOSTICS changed=ROW_COUNT;
 RETURN changed=1;
END$$;
REVOKE ALL ON FUNCTION workspace_bff_private.cas(text,text,bigint,text,timestamptz,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION workspace_bff_private.cas(text,text,bigint,text,timestamptz,boolean) TO ws_bff_backend;
CREATE FUNCTION workspace_bff_private.expire_records()RETURNS integer
LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE changed integer;
BEGIN
 WITH expired AS(SELECT namespace,key_hash FROM workspace_bff_private.records
  WHERE NOT revoked AND expires_at<=statement_timestamp() LIMIT 100 FOR UPDATE SKIP LOCKED)
 UPDATE workspace_bff_private.records r SET revoked=true,ciphertext=NULL,revision=r.revision+1
 FROM expired e WHERE r.namespace=e.namespace AND r.key_hash=e.key_hash;
 GET DIAGNOSTICS changed=ROW_COUNT;RETURN changed;
END$$;
REVOKE ALL ON FUNCTION workspace_bff_private.expire_records() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION workspace_bff_private.expire_records() TO ws_bff_backend;
-- Owner has no Auth or Workspace grants. Backend is NOLOGIN, no principal/password provisioned.
RESET ROLE;
COMMIT;
