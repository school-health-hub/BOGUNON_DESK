-- READ ONLY catalog check. Expected before a fresh CLOSED install, never changes settings.
SELECT current_user,current_database(),version();
SELECT rolname,rolsuper,rolbypassrls,rolcreaterole,rolcreatedb FROM pg_roles WHERE rolname IN(current_user,'ws_owner','ws_runtime','ws_bff_owner','ws_bff_backend');
SELECT n.nspname,c.relname,c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN('workspace','workspace_private','workspace_instructor','workspace_instructor_private','workspace_admin_mfa','workspace_bff_private')ORDER BY 1,2;
SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),pg_get_userbyid(p.proowner),p.prosecdef,p.proconfig FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE p.proname LIKE 'ws_v2_%'OR n.nspname='workspace_bff_private'ORDER BY 1,2;
SELECT extname,extversion,n.nspname FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace WHERE extname='btree_gist';
SELECT has_database_privilege(current_user,current_database(),'CREATE')AS create_extension,has_schema_privilege(current_user,'extensions','CREATE')AS extensions_create;
