-- NOT part of CLOSED install sequence. Requires distinct explicit production activation approval.
BEGIN;SET LOCAL lock_timeout='5s';
DO $$BEGIN IF current_user<>session_user OR current_user<>'postgres'OR current_setting('bogunon.desk16_plan',true)IS DISTINCT FROM 'APPROVED-ACTIVATION'THEN RAISE EXCEPTION 'activation_not_approved';END IF;END$$;
SET LOCAL ROLE ws_owner;
DO $$BEGIN IF NOT EXISTS(SELECT 1 FROM workspace_private.h3_release WHERE state='active')THEN RAISE EXCEPTION 'core_must_be_separately_approved';END IF;END$$;
UPDATE workspace_instructor_private.release SET state='active';
UPDATE workspace_instructor_private.v2_release SET state='active';
RESET ROLE;SET LOCAL ROLE ws_runtime;
-- Only these six purpose-specific v2 functions. No private schema/client grants, no v1 activation.
GRANT EXECUTE ON FUNCTION public.ws_v2_instructor_read(uuid,text,uuid),public.ws_v2_instructor_write(uuid,text,jsonb,bigint,uuid),public.ws_v2_instructor_replace(uuid,uuid,date,jsonb,bigint,uuid),public.ws_v2_settlement_save(uuid,jsonb,bigint,uuid),public.ws_v2_budget_correct(uuid,uuid,date,date,numeric,boolean,bigint,uuid),public.ws_v2_settlement_history(uuid,uuid)TO authenticated;
COMMIT;
