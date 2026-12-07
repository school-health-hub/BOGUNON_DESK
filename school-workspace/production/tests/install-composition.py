"""New D0 + Instructor + MFA CLOSED composition only. Synthetic, network-none PG17.6."""
from pathlib import Path
import subprocess, json, time, uuid, os
ROOT=Path(__file__).resolve().parents[3]
D=['docker','--host=unix:///var/run/docker.sock']
NAME='desk15-composition-'+uuid.uuid4().hex[:12]
IMAGE='postgres:17.6-bookworm@sha256:f3bd19c606e442c3d7bdfa8002e03fe260a1023351e0ea4598032022b68dd6e3'
ENV={k:v for k,v in os.environ.items() if k not in ('DOCKER_HOST','DOCKER_CONTEXT','DOCKER_TLS','DOCKER_TLS_VERIFY','DOCKER_CERT_PATH')}
results=[]
def command(args,**kw):return subprocess.run(D+args,env=ENV,text=True,capture_output=True,timeout=90,**kw)
def sql(q,role='fixture_root',ok=True):
 p=command(['exec','-i',NAME,'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U',role,'-d','postgres'],input=q)
 if ok:assert p.returncode==0,p.stderr[-1500:]
 return p

def check(name,query):
 value=sql(query).stdout.strip().splitlines()[-1];assert value=='t',(name,value)
 results.append({'name':name,'classification':'LOCAL DB','status':'PASS'})
def file(path,markers=''):
 sql(markers+(ROOT/path).read_text(),role='postgres')
def state():
 return sql("SELECT md5(string_agg(p.oid::regprocedure::text||pg_get_functiondef(p.oid),'|' ORDER BY p.oid::regprocedure::text)) FROM pg_proc p WHERE pronamespace='auth'::regnamespace").stdout.strip()
try:
 r=command(['run','-d','--name',NAME,'--network','none','--tmpfs','/var/lib/postgresql/data:rw,noexec,nosuid,size=256m','-e','POSTGRES_HOST_AUTH_METHOD=trust',IMAGE,'-c',"listen_addresses=",'-c','log_statement=none','-c','log_min_error_statement=panic']);assert r.returncode==0,r.stderr
 for _ in range(120):
  if command(['exec',NAME,'pg_isready','-U','postgres']).returncode==0 and 'init process complete' in command(['logs',NAME]).stdout:break
  time.sleep(.25)
 else:raise RuntimeError('local_postgres_start_failed')
 for path in ['school-workspace/local/tests/auth_fixture.sql','school-workspace/school06/tests/bootstrap.sql']:
  sql((ROOT/path).read_text().replace("'school01a'","'postgres'"),role='postgres')
 sql('CREATE ROLE fixture_setup LOGIN SUPERUSER',role='postgres');sql('ALTER ROLE postgres RENAME TO fixture_root',role='fixture_setup')
 sql("CREATE ROLE postgres LOGIN NOSUPERUSER BYPASSRLS CREATEROLE NOINHERIT;GRANT CREATE ON DATABASE postgres TO postgres;GRANT USAGE,CREATE ON SCHEMA public TO postgres WITH GRANT OPTION;GRANT USAGE ON SCHEMA auth TO postgres;GRANT REFERENCES(id)ON auth.users TO postgres;GRANT SELECT(id,user_id,created_at,not_after)ON auth.sessions TO postgres;GRANT EXECUTE ON FUNCTION auth.uid(),auth.jwt()TO postgres;CREATE ROLE supabase_admin NOLOGIN NOBYPASSRLS;ALTER SCHEMA auth OWNER TO supabase_admin;GRANT USAGE ON SCHEMA auth TO supabase_auth_admin;CREATE ROLE service_role NOLOGIN NOBYPASSRLS;")
 before=state()
 markers="SET bogunon.workspace_target='xxownwxxajzrviuvvfiu';SET bogunon.workspace_plan='SCHOOL-09D-0:CLOSED';"
 file('school-workspace/school09d0/sql/01-install-closed-candidate.sql',markers)
 file('school-workspace/hosted-h1/sql/01-instructor-addon-closed.sql',"SET bogunon.h1_plan='REVIEW-CLOSED';")
 file('school-workspace/admin-mfa/closed-candidate.sql',"SET bogunon.admin_mfa_plan='REVIEW-CLOSED';")
 check('combined core54+Instructor2 installation retains CLOSED wrappers',"SELECT count(*)=56 AND bool_and(NOT has_function_privilege('authenticated',p.oid,'EXECUTE') AND NOT has_function_privilege('anon',p.oid,'EXECUTE')) FROM pg_proc p WHERE pronamespace='public'::regnamespace AND left(proname,3)='ws_'")
 check('both Instructor RPCs exist under core manifest54',"SELECT (SELECT count(*) FROM workspace_private.h3_rpc_manifest)=54 AND (SELECT count(*) FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname LIKE 'ws_v1_instructor_%')=2")
 check('MFA verifier cannot read Auth source tables',"SELECT NOT has_any_column_privilege('ws_admin_mfa_verifier','auth.sessions','SELECT') AND NOT has_any_column_privilege('ws_runtime','auth.sessions','SELECT')")
 check('Workspace runtime roles cannot bypass RLS',"SELECT bool_and(NOT rolbypassrls AND NOT rolsuper AND NOT rolcanlogin) FROM pg_roles WHERE rolname IN ('ws_runtime','ws_authz_reader','ws_admin_mfa_verifier')")
 check('Instructor school storage uses forced RLS',"SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid='workspace_instructor.instructor_schedules'::regclass")
 check('MFA intent storage forces RLS',"SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid='workspace_admin_mfa.intents'::regclass")
 check('existing personal sentinel rows unchanged',"SELECT (SELECT count(*) FROM public.tasks)=2 AND (SELECT count(*) FROM public.events)=2 AND (SELECT count(*) FROM public.medication_items)=2")
 assert state()==before
 results.append({'name':'Auth functions unchanged by cumulative install','classification':'LOCAL DB','status':'PASS'})
 denied=sql('SET ROLE authenticated;SELECT * FROM workspace_instructor.instructor_schedules',ok=False)
 assert denied.returncode!=0
 results.append({'name':'raw Instructor tables denied','classification':'LOCAL DB','status':'PASS'})
 denied=sql("SET ROLE authenticated;SELECT public.ws_v1_instructor_read(gen_random_uuid(),'2026-12')",ok=False)
 assert denied.returncode!=0
 results.append({'name':'CLOSED Instructor RPC denies authenticated','classification':'LOCAL DB','status':'PASS'})
 # Abort on duplicate addon instead of inventing a partial replay or dropping its data.
 denied=sql("SET bogunon.h1_plan='REVIEW-CLOSED';"+(ROOT/'school-workspace/hosted-h1/sql/01-instructor-addon-closed.sql').read_text(),role='postgres',ok=False)
 assert denied.returncode!=0
 results.append({'name':'duplicate addon fails closed without destructive replay','classification':'LOCAL DB','status':'PASS'})
 file('school-workspace/hosted-h1/sql/02-emergency-close-addon.sql',"SET bogunon.h1_plan='REVIEW-CLOSED';")
 file('school-workspace/school09d0/sql/03-emergency-close.sql',markers)
 check('combined emergency closure preserves all56 CLOSED',"SELECT count(*)=56 AND bool_and(NOT has_function_privilege('authenticated',p.oid,'EXECUTE')) FROM pg_proc p WHERE pronamespace='public'::regnamespace AND left(proname,3)='ws_'")
 print(json.dumps({'checks':results,'hosted':'NOT RUN','synthetic_only':True},indent=2))
finally:
 command(['rm','-f',NAME])
