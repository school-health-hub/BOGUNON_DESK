-- READ ONLY after CLOSED install; SET ROLE here grants no new privileges.
BEGIN READ ONLY;
SET LOCAL ROLE ws_owner;
SELECT state,migration,checksum FROM workspace_instructor_private.v2_release;
SELECT state FROM workspace_instructor_private.release;
SELECT count(*)AS core_rpc_count FROM workspace_private.h3_rpc_manifest;
RESET ROLE;
SELECT n.nspname,c.relname,pg_get_userbyid(c.relowner)AS owner,c.relrowsecurity,c.relforcerowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN('workspace_instructor','workspace_bff_private')AND c.relkind='r'ORDER BY 1,2;
SELECT p.oid::regprocedure AS signature,pg_get_userbyid(p.proowner)AS owner,p.prosecdef,p.proconfig,has_function_privilege('authenticated',p.oid,'EXECUTE')AS authenticated_execute,has_function_privilege('anon',p.oid,'EXECUTE')AS anon_execute FROM pg_proc p WHERE p.proname LIKE 'ws_v2_%'ORDER BY 1;
COMMIT;
