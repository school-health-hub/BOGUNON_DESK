"""Windows native synthetic bootstrap only. Reuses unchanged CLOSED production04 SQL; no hosted endpoints."""
import os,subprocess,hashlib,json
from pathlib import Path
R=Path.cwd();out=Path(os.environ['TD2_EVIDENCE_ROOT']);bin=Path(os.environ['SCHOOL05_PG_BIN']);port=os.environ['SCHOOL05_PG_PORT']
assert os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted'
def sql(q,user='fixture_root'):
 p=subprocess.run([str(bin/'psql.exe'),'-X','-w','-qAt','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p',port,'-U',user,'-d','postgres','-f','-'],input=q,text=True,encoding='utf-8',capture_output=True,timeout=90)
 if p.returncode:raise RuntimeError(p.stderr[-2400:])
 return p.stdout.strip()
for f in ['school-workspace/local/tests/auth_fixture.sql','school-workspace/school06/tests/bootstrap.sql']:sql(Path(f).read_text(encoding='utf8').replace("'school01a'","'postgres'"),'postgres')
sql('CREATE ROLE fixture_setup LOGIN SUPERUSER','postgres');sql('ALTER ROLE postgres RENAME TO fixture_root','fixture_setup')
sql("CREATE ROLE postgres LOGIN NOSUPERUSER BYPASSRLS CREATEROLE NOINHERIT;GRANT CREATE ON DATABASE postgres TO postgres;GRANT USAGE,CREATE ON SCHEMA public TO postgres WITH GRANT OPTION;GRANT USAGE ON SCHEMA auth TO postgres;GRANT REFERENCES(id)ON auth.users TO postgres;GRANT SELECT(id,user_id,created_at,not_after)ON auth.sessions TO postgres;GRANT EXECUTE ON FUNCTION auth.uid(),auth.jwt()TO postgres;CREATE ROLE supabase_admin NOLOGIN NOBYPASSRLS;ALTER SCHEMA auth OWNER TO supabase_admin;GRANT USAGE ON SCHEMA auth TO supabase_auth_admin;CREATE ROLE service_role NOLOGIN NOBYPASSRLS;CREATE SCHEMA extensions AUTHORIZATION postgres;GRANT USAGE ON SCHEMA extensions TO PUBLIC")
markers="SET bogunon.workspace_target='xxownwxxajzrviuvvfiu';SET bogunon.workspace_plan='SCHOOL-09D-0:CLOSED';"
core='school-workspace/school09d0/sql/01-install-closed-candidate.sql';addon='school-workspace/hosted-h1/sql/01-instructor-addon-closed.sql';v2='school-workspace/production/production04/sql/02-instructor-v2-closed.sql'
sql(markers+Path(core).read_text(encoding='utf8'),'postgres')
sql("SET bogunon.h1_plan='REVIEW-CLOSED';"+Path(addon).read_text(encoding='utf8'),'postgres')
sql(Path('school-workspace/local/tests/fixtures.sql').read_text(encoding='utf8'))
candidate=Path(v2).read_text(encoding='utf8');checksum=hashlib.sha256(candidate.encode()).hexdigest()
sql("SET bogunon.desk16_plan='REVIEW-CLOSED';SET bogunon.desk16_checksum='"+checksum+"';"+candidate,'postgres')
closed=sql("SELECT count(*)=54 AND bool_and(NOT has_function_privilege('authenticated',public_signature,'EXECUTE'))FROM workspace_private.h3_rpc_manifest")
assert closed=='t'
# Explicit local-only activation, same boundary as the reviewed LOCAL DB fixture. Never operating SQL.
sql(markers+"SET bogunon.local_test='1';"+Path('school-workspace/school09d0/tests/activate-local-only.sql').read_text(encoding='utf8'),'postgres')
sql("UPDATE workspace_instructor_private.release SET state='active';UPDATE workspace_instructor_private.v2_release SET state='active';GRANT USAGE ON SCHEMA workspace_instructor_private TO authenticated;GRANT EXECUTE ON FUNCTION workspace_instructor_private.instructor_read(uuid,text),workspace_instructor_private.instructor_write(uuid,text,jsonb,bigint,uuid)TO authenticated;DO $$DECLARE p record;BEGIN FOR p IN SELECT oid::regprocedure sig FROM pg_proc WHERE proname LIKE 'ws_v2_%'OR proname IN('ws_v1_instructor_read','ws_v1_instructor_write')LOOP EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated',p.sig);END LOOP;END$$;")
sql("UPDATE workspace.schools SET name=CASE WHEN id='10000000-0000-0000-0000-000000000001' THEN '합성 늘봄학교' ELSE '합성 다음학교' END")
sql("INSERT INTO workspace.s02_directory(school_id,office_code,school_code,school_name,office_name,kind)SELECT id,office_code,school_code,name,'합성 교육청','합성학교'FROM workspace.schools WHERE id IN('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002')")
(out/'DB-BOOTSTRAP.json').write_text(json.dumps({'sourceSha':'06e612ffbcbfb1eb2e4699c717cf3c2543afa02c','nativeVersion':sql('SELECT version()'),'core54ClosedBeforeLocalActivation':True,'v2SqlSha256':checksum,'auth':'MOCK synthetic token registry','sql':'real unchanged cumulative CLOSED candidates; explicit local-only activation','host':'127.0.0.1','operatingRequests':0,'previous50TestsRepeated':False},ensure_ascii=False,indent=2),encoding='utf8')
print('Synthetic native database bootstrap PASS; original DB suite not repeated')
