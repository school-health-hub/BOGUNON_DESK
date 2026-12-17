-- Destructive data operations are deliberately absent. Separate production approval required.
BEGIN;SET LOCAL lock_timeout='5s';
DO $$BEGIN IF current_user<>session_user OR current_user<>'postgres' OR current_setting('bogunon.desk16_plan',true)IS DISTINCT FROM 'EMERGENCY-CLOSE' THEN RAISE EXCEPTION 'explicit_close_required';END IF;END$$;
SET LOCAL ROLE ws_owner;
UPDATE workspace_instructor_private.v2_release SET state='closed';
RESET ROLE;SET LOCAL ROLE ws_runtime;
REVOKE ALL ON FUNCTION public.ws_v2_instructor_read(uuid,text,uuid),public.ws_v2_instructor_write(uuid,text,jsonb,bigint,uuid),public.ws_v2_instructor_replace(uuid,uuid,date,jsonb,bigint,uuid),public.ws_v2_settlement_save(uuid,jsonb,bigint,uuid),public.ws_v2_budget_correct(uuid,uuid,date,date,numeric,boolean,bigint,uuid),public.ws_v2_settlement_history(uuid,uuid)FROM PUBLIC,anon,authenticated,service_role;
COMMIT;
