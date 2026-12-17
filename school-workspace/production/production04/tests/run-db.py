"""Owned PG17.6, network none. Real cumulative SQL, no Hosted requests."""
from pathlib import Path
import subprocess,os,time,uuid,json,hashlib
ROOT=Path.cwd();OUT=ROOT/'school-workspace/production/production04/evidence';OUT.mkdir(exist_ok=True)
D=['docker','--host=unix:///var/run/docker.sock'];NAME='desk15-04-'+uuid.uuid4().hex[:8]
ENV={k:v for k,v in os.environ.items()if k not in('DOCKER_HOST','DOCKER_CONTEXT','DOCKER_TLS','DOCKER_TLS_VERIFY','DOCKER_CERT_PATH')}
results=[]
def docker(args,**kw):return subprocess.run(D+args,env=ENV,text=True,capture_output=True,timeout=90,**kw)
def sql(q,ok=True,role='fixture_root',database='postgres'):
 p=docker(['exec','-i',NAME,'psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U',role,'-d',database],input=q)
 if ok:assert p.returncode==0,p.stderr[-2500:]
 return p

def scalar(q):return sql(q).stdout.strip().splitlines()[-1]
def case(name,fn):
 try:fn();results.append({'name':name,'status':'PASS','type':'LOCAL DB'});print('PASS',name,flush=True)
 except Exception as e:results.append({'name':name,'status':'FAIL','error':str(e)});raise
 finally:(OUT/'db-results.json').write_text(json.dumps(results,indent=2)+'\n')
def check(v):assert v
A='10000000-0000-0000-0000-000000000001';B=A[:-1]+'2'
def lit(v):return 'NULL'if v is None else"'"+str(v).replace("'","''")+"'"
def rpc(user,name,args,ok=True,school=A):
 claims={'sub':f'00000000-0000-0000-0000-{user:012}','session_id':f'30000000-0000-0000-0000-{user:012}','exp':2000000000,'is_anonymous':False}
 encoded=[lit(school)+'::uuid']+[lit(json.dumps(v))+'::jsonb'if isinstance(v,(dict,list))else str(v)if isinstance(v,(int,float))else lit(v)for v in args]
 p=sql('BEGIN;SET LOCAL ROLE authenticated;SET LOCAL "request.jwt.claims"='+lit(json.dumps(claims))+';SELECT public.'+name+'('+','.join(encoded)+');COMMIT;',ok,role='school_client')
 return json.loads(p.stdout.strip().splitlines()[-1])if ok else p

def write(kind,payload,version,r=None,school=A,user=3,ok=True):return rpc(user,'ws_v2_instructor_write',[kind,payload,version,r or str(uuid.uuid4())],ok,school)
def read(user=3,school=A,period=None):return rpc(user,'ws_v2_instructor_read',['2026-05',period],school=school)
def fail(fn):p=fn();assert p.returncode!=0,p.stdout
try:
 p=docker(['run','-d','--name',NAME,'--network','none','--tmpfs','/var/lib/postgresql/data:rw,noexec,nosuid,size=256m','-e','POSTGRES_HOST_AUTH_METHOD=trust','postgres:17.6-bookworm@sha256:f3bd19c606e442c3d7bdfa8002e03fe260a1023351e0ea4598032022b68dd6e3','-c',"listen_addresses=",'-c','log_statement=none','-c','log_min_error_statement=panic']);assert p.returncode==0,p.stderr
 for _ in range(120):
  if 'init process complete' in docker(['logs',NAME]).stdout and docker(['exec',NAME,'pg_isready','-U','postgres']).returncode==0:break
  time.sleep(.25)
 for path in ['school-workspace/local/tests/auth_fixture.sql','school-workspace/school06/tests/bootstrap.sql']:
  sql(Path(path).read_text().replace("'school01a'","'postgres'"),role='postgres')
 sql('CREATE ROLE fixture_setup LOGIN SUPERUSER',role='postgres');sql('ALTER ROLE postgres RENAME TO fixture_root',role='fixture_setup')
 sql("CREATE ROLE postgres LOGIN NOSUPERUSER BYPASSRLS CREATEROLE NOINHERIT;GRANT CREATE ON DATABASE postgres TO postgres;GRANT USAGE,CREATE ON SCHEMA public TO postgres WITH GRANT OPTION;GRANT USAGE ON SCHEMA auth TO postgres;GRANT REFERENCES(id)ON auth.users TO postgres;GRANT SELECT(id,user_id,created_at,not_after)ON auth.sessions TO postgres;GRANT EXECUTE ON FUNCTION auth.uid(),auth.jwt()TO postgres;CREATE ROLE supabase_admin NOLOGIN NOBYPASSRLS;ALTER SCHEMA auth OWNER TO supabase_admin;GRANT USAGE ON SCHEMA auth TO supabase_auth_admin;CREATE ROLE service_role NOLOGIN NOBYPASSRLS;")
 sql('CREATE SCHEMA extensions AUTHORIZATION postgres;GRANT USAGE ON SCHEMA extensions TO PUBLIC')
 markers="SET bogunon.workspace_target='xxownwxxajzrviuvvfiu';SET bogunon.workspace_plan='SCHOOL-09D-0:CLOSED';"
 case('final non-super metadata preflight is executable',lambda:(sql(markers+Path('school-workspace/school09d0/sql/00-hosted-preflight-select.sql').read_text(),role='postgres'),sql(Path('school-workspace/production/production04/sql/00-preflight-select.sql').read_text(),role='postgres')))
 sql(markers+Path('school-workspace/school09d0/sql/01-install-closed-candidate.sql').read_text(),role='postgres')
 sql("SET bogunon.h1_plan='REVIEW-CLOSED';"+Path('school-workspace/hosted-h1/sql/01-instructor-addon-closed.sql').read_text(),role='postgres')
 sql(Path('school-workspace/local/tests/fixtures.sql').read_text())
 personal=scalar("SELECT md5(jsonb_agg(t)::text)FROM(SELECT *FROM public.tasks UNION ALL SELECT *FROM public.events)t")
 legacy={'id':'50000000-0000-0000-0000-000000000001','name':'합성 이전 강사','subject':'학교보건지원','weeklyHours':15,'hourlyRate':25000,'monthlyInsurance':23290,'monthlyHourLimit':60,'weeklyHourLimit':15,'totalBudget':12104000,'operationStartDate':'2026-04-01','operationEndDate':'2027-03-31'}
 # Seed only fixture JSON while CLOSED; real accounts are never involved.
 legacylog={'id':'70000000-0000-0000-0000-000000000001','instructorId':legacy['id'],'date':'2026-04-01','startTime':'09:00','endTime':'10:00','note':'합성 이전 기록'}
 sql('INSERT INTO workspace_instructor.instructor_schedules(school_id,settings,logs,version)VALUES('+lit(B)+','+lit(json.dumps(legacy))+"::jsonb,"+lit(json.dumps([legacylog]))+"::jsonb,1)")
 candidate=Path('school-workspace/production/production04/sql/02-instructor-v2-closed.sql').read_text()
 def install(s=candidate,ok=True):return sql("SET bogunon.desk16_plan='REVIEW-CLOSED';SET bogunon.desk16_checksum="+lit(hashlib.sha256(candidate.encode()).hexdigest())+";"+s,ok,role='postgres')
 case('mid-install failure rolls back all new objects',lambda:(fail(lambda:install(candidate.replace('CREATE TABLE workspace_instructor.work_logs_v2','SELECT 1/0;CREATE TABLE workspace_instructor.work_logs_v2'),False)),check(scalar("SELECT to_regclass('workspace_instructor.budget_periods')IS NULL")=='t')))
 case('cumulative non-super CLOSED install including legacy projection',lambda:install())
 sql("SET bogunon.admin_mfa_plan='REVIEW-CLOSED';"+Path('school-workspace/admin-mfa/closed-candidate.sql').read_text(),role='postgres')
 sql("SET bogunon.bff_target='xxownwxxajzrviuvvfiu';SET bogunon.bff_plan='REVIEW-CLOSED';"+Path('school-workspace/production/serverless-sql/bff-closed-candidate.sql').read_text(),role='postgres')
 case('final CLOSED postflight is executable',lambda:sql(Path('school-workspace/production/production04/sql/05-postflight-select.sql').read_text(),role='postgres'))
 case('migration keeps JSON and does not auto-confirm history',lambda:check(scalar("SELECT(SELECT count(*)FROM workspace_instructor.instructor_schedules)=1 AND(SELECT count(*)FROM workspace_instructor.instructors_v2)=1 AND(SELECT count(*)FROM workspace_instructor.monthly_settlements)=0")=='t'))
 case('migration replay fails without data loss',lambda:(fail(lambda:install(ok=False)),check(scalar('SELECT count(*)FROM workspace_instructor.instructors_v2')=='1')))
 case('CLOSED public execution is denied',lambda:fail(lambda:rpc(3,'ws_v2_instructor_read',['2026-05',None],False)))
 case('all core54 plus new RPCs default CLOSED',lambda:check(scalar("SELECT count(*)=54 AND bool_and(NOT has_function_privilege('authenticated',public_signature,'EXECUTE'))FROM workspace_private.h3_rpc_manifest")=='t'and scalar("SELECT bool_and(NOT has_function_privilege('authenticated',p.oid,'EXECUTE')AND NOT has_function_privilege('anon',p.oid,'EXECUTE'))FROM pg_proc p WHERE proname LIKE 'ws_v2_%'")=='t'))
 # local-only activation. Never part of the deployment sequence.
 sql(markers+"SET bogunon.local_test='1';"+Path('school-workspace/school09d0/tests/activate-local-only.sql').read_text(),role='postgres')
 sql("UPDATE workspace_instructor_private.release SET state='active';UPDATE workspace_instructor_private.v2_release SET state='active'")
 sql("GRANT USAGE ON SCHEMA workspace_instructor_private TO authenticated;GRANT EXECUTE ON FUNCTION workspace_instructor_private.instructor_read(uuid,text),workspace_instructor_private.instructor_write(uuid,text,jsonb,bigint,uuid)TO authenticated;DO $$DECLARE p record;BEGIN FOR p IN SELECT oid::regprocedure sig FROM pg_proc WHERE proname LIKE 'ws_v2_%'OR proname IN('ws_v1_instructor_read','ws_v1_instructor_write')LOOP EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated',p.sig);END LOOP;END$$;")
 # Function-chain helper grants refined by production activation allowlist later; test needs only v2_open/validator.
 settings={k:v for k,v in legacy.items()if k!='id'}
 first=write('settings',{**settings,'id':None,'budgetPeriodId':None},0);iid=first['instructorId'];period=first['budgetPeriodId'];ver=1
 case('legacy work logs retain IDs values and teacher-only notes',lambda:check(all(rpc(6,'ws_v2_instructor_read',['2026-04',None],school=B)['logs'][0][key]==value for key,value in {**legacylog,'startTime':'09:00:00','endTime':'10:00:00'}.items())))
 case('first empty school registers budget and instructor through real RPC',lambda:check(read()['instructor']['id']==iid))
 case('teacher settings edits use same v2 read source',lambda:check(write('settings',{**settings,'id':iid,'budgetPeriodId':period,'name':'합성 변경 강사'},1)['version']==2));ver=2
 log={'instructorId':iid,'date':'2026-05-01','startTime':'09:00','endTime':'10:00','note':'운영 메모'}
 case('work log create appears in v2 read',lambda:check(write('save',log,2)['version']==3));ver=3
 case('saved row visible to teacher',lambda:check(len(read()['logs'])==1))
 logid=read()['logs'][0]['id']
 case('work log correction updates same source',lambda:check(write('save',{**log,'id':logid,'endTime':'11:00'},3)['version']==4));ver=4
 case('import uses v2 and preserves existing work logs',lambda:check(write('import',[{**log,'date':'2026-05-02'}],4)['version']==5));ver=5
 case('log delete uses same source',lambda:check(write('delete',{'id':logid},5)['version']==6));ver=6
 case('legacy JSON write compatibility cannot fork authoritative data',lambda:check(rpc(3,'ws_v1_instructor_write',['save',{**log,'date':'2026-05-03'},6,str(uuid.uuid4())])['version']==7));ver=7
 case('same-school assistant starts unlinked and receives no schedules or identity',lambda:check(read(4)['schedule']==[]and read(4)['name']==''and read(4)['settlements']is None))
 case('teacher links school member code and epoch to instructor',lambda:check(write('link',{'instructorId':iid,'memberCode':'M-SYNTH-4'},7)['version']==8));ver=8
 case('linked assistant receives own time fields only',lambda:check(len(read(4)['schedule'])==2 and not any('note'in x or 'instructorId'in x for x in read(4)['schedule'])))
 case('assistant cannot write or fetch financial revisions',lambda:(fail(lambda:write('save',log,8,user=4,ok=False)),fail(lambda:rpc(4,'ws_v2_settlement_history',[iid],False))))
 case('cross-school read and write denied',lambda:(fail(lambda:rpc(3,'ws_v2_instructor_read',['2026-05',None],False,school=B)),fail(lambda:write('link',{'instructorId':legacy['id'],'memberCode':'M-SYNTH-4'},8,ok=False))))
 case('pending and expired members denied',lambda:(fail(lambda:rpc(5,'ws_v2_instructor_read',['2026-05',None],False)),fail(lambda:rpc(8,'ws_v2_instructor_read',['2026-05',None],False))))
 case('assistant may not select financial budget identifiers',lambda:fail(lambda:rpc(4,'ws_v2_instructor_read',['2026-05',period],False)))
 rid=str(uuid.uuid4());v=write('save',{**log,'date':'2026-05-04'},8,rid);ver=9
 case('receipt replay and changed payload/version guards',lambda:(check(write('save',{**log,'date':'2026-05-04'},8,rid)==v),fail(lambda:write('save',{**log,'date':'2026-05-05'},8,rid,ok=False)),fail(lambda:write('save',{**log,'date':'2026-05-05'},8,ok=False))))
 # Payment fixture matches shared web April+May values; no automatically confirmed records.
 for month,hours,wages in [('2026-04',50.5,1262500),('2026-05',49,1225000)]:
  payload={'instructorId':iid,'budgetPeriodId':period,'month':month,'hours':hours,'hourlyRate':25000,'wages':wages,'insurance':23290,'wagesPaidOn':month+'-28','insurancePaidOn':month+'-28','note':''}
  rpc(3,'ws_v2_settlement_save',[payload,ver,str(uuid.uuid4())]);ver+=1
 case('actual persisted payments equal 2534080, balance9569920, rate20.9',lambda:check(scalar("SELECT sum(wages+employer_insurance)=2534080 AND 12104000-sum(wages+employer_insurance)=9569920 AND round(sum(wages+employer_insurance)/12104000*100,1)=20.9 FROM workspace_instructor.monthly_settlements WHERE school_id='"+A+"'")=='t'))
 correction={**payload,'insurancePaidOn':None};rpc(3,'ws_v2_settlement_save',[correction,ver,str(uuid.uuid4())]);ver+=1
 case('partial component payment and immutable correction history',lambda:check(read()['settlements'][-1]['insurancePaidOn']is None and len(rpc(3,'ws_v2_settlement_history',[iid]))==1 and scalar("SELECT sum(CASE WHEN wages_paid_on IS NOT NULL THEN wages ELSE 0 END+CASE WHEN insurance_paid_on IS NOT NULL THEN employer_insurance ELSE 0 END)=2510790 FROM workspace_instructor.monthly_settlements WHERE school_id='"+A+"'")=='t'))
 rpc(3,'ws_v2_settlement_save',[payload,ver,str(uuid.uuid4())]);ver+=1
 case('full payment restored only by explicit ledger correction',lambda:check(read()['settlements'][-1]['insurancePaidOn']=='2026-05-28'))
 replacement={k:v for k,v in settings.items()if k!='totalBudget'};replacement.update(name='합성 후임 강사',operationStartDate='2026-06-01',operationEndDate='2027-03-31')
 replace=rpc(3,'ws_v2_instructor_replace',[iid,'2026-05-31',replacement,ver,str(uuid.uuid4())]);ver+=1;newid=replace['instructorId']
 case('replacement preserves previous instructor and ledger',lambda:check(len(read()['instructors'])==2 and len(read()['settlements'])==2))
 # assistant account is NOT automatically linked to successor
 write('save',{'instructorId':newid,'date':'2026-06-01','startTime':'09:00','endTime':'10:00','note':'후임 비공개'},ver);ver+=1
 case('assistant replacement never inherits another instructor schedule',lambda:check(rpc(4,'ws_v2_instructor_read',['2026-06',None])['schedule']==[]))
 case('overlap fails atomically without version increment',lambda:(fail(lambda:write('settings',{**settings,'id':None,'budgetPeriodId':period,'operationStartDate':'2026-06-01'},ver,ok=False)),check(read()['version']==ver)))
 case('work logs outside contract denied',lambda:fail(lambda:write('save',{**log,'date':'2026-06-02'},ver,ok=False)))
 case('batch import failure rolls back earlier rows and school version',lambda:(fail(lambda:write('import',[{**log,'date':'2026-05-07'},{**log,'date':'2026-06-02'}],ver,ok=False)),check(not any(x['date']=='2026-05-07'for x in read()['logs'])and read()['version']==ver)))
 case('legacy archive unchanged and personal table rows unchanged',lambda:check(scalar("SELECT md5(jsonb_agg(t)::text)FROM(SELECT *FROM public.tasks UNION ALL SELECT *FROM public.events)t")==personal))
 # Contract corrections and explicit new budget creation must remain on normalized data.
 updated={**settings,'id':newid,'budgetPeriodId':period,'name':'합성 후임 수정','operationStartDate':'2026-06-01','operationEndDate':'2027-03-30'}
 write('settings',updated,ver);ver+=1
 write('settings',{**updated,'operationEndDate':'2027-03-31'},ver);ver+=1
 case('contract correction and extension round-trip through v2',lambda:check(any(x['id']==newid and x['operationEndDate']=='2027-03-31'for x in read()['instructors'])))
 old_correct={**settings,'id':iid,'budgetPeriodId':period,'name':'현재 이름 정정','operationEndDate':'2026-05-31'}
 write('settings',old_correct,ver);ver+=1
 case('confirmed instructor name snapshot survives later settings edits',lambda:check(read()['settlements'][0]['instructorName']=='합성 변경 강사'))
 # Sequential contracts in the same calendar month are allowed; overlap is still rejected.
 successor=rpc(3,'ws_v2_instructor_replace',[newid,'2026-06-15',{**replacement,'name':'합성 6월 후반','operationStartDate':'2026-06-16'},ver,str(uuid.uuid4())]);ver+=1
 case('same month sequential instructors remain separate',lambda:check(scalar("SELECT count(*)FROM workspace_instructor.instructors_v2 WHERE school_id='"+A+"' AND contract_start<='2026-06-30'AND contract_end>='2026-06-01'")=='2'))
 newbudget=write('settings',{**settings,'id':None,'budgetPeriodId':None,'operationStartDate':'2027-04-01','operationEndDate':'2028-03-31'},ver);ver+=1
 case('independent second budget preserves prior records',lambda:check(len(read(period=period)['settlements'])==2 and read(period=newbudget['budgetPeriodId'])['budgetPeriod']['id']==newbudget['budgetPeriodId']))
 # Current server membership and epoch, not stale JWT role, controls access.
 sql("UPDATE workspace.school_memberships SET status='suspended'WHERE id='20000000-0000-0000-0000-000000000004'")
 case('suspended assistant denied immediately',lambda:fail(lambda:rpc(4,'ws_v2_instructor_read',['2026-05',None],False)))
 sql("UPDATE workspace.school_memberships SET status='active'WHERE id='20000000-0000-0000-0000-000000000004';BEGIN;INSERT INTO workspace.membership_terms(school_id,membership_id,epoch)VALUES('"+A+"','20000000-0000-0000-0000-000000000004',2);UPDATE workspace.school_memberships SET epoch=2 WHERE id='20000000-0000-0000-0000-000000000004';COMMIT;")
 case('new membership epoch cannot inherit previous instructor binding',lambda:check(read(4)['schedule']==[]))
 sql("UPDATE workspace.school_memberships SET status='revoked'WHERE id='20000000-0000-0000-0000-000000000004'")
 case('revoked assistant denied with old token',lambda:fail(lambda:rpc(4,'ws_v2_instructor_read',['2026-05',None],False)))
 case('audit and receipts committed together for successful commands',lambda:check(scalar("SELECT NOT EXISTS(SELECT 1 FROM workspace.command_receipts r WHERE r.command IN('instructor_write_v2','instructor_replace_v2','settlement_save_v2')AND NOT EXISTS(SELECT 1 FROM workspace.audit_entries a WHERE a.request_id=r.request_id AND a.actor_id=r.actor_id))")=='t'))
 # Runtime boundary: raw private/table access and superuser-owned function bypass not accepted.
 case('all new tables FORCE RLS and RPC definers NOBYPASS runtime',lambda:check(scalar("SELECT bool_and(relrowsecurity AND relforcerowsecurity)FROM pg_class WHERE relnamespace='workspace_instructor'::regnamespace AND relkind='r'")=='t'and scalar("SELECT bool_and(proowner='ws_runtime'::regrole)FROM pg_proc WHERE proname LIKE 'ws_v2_%'")=='t'))
 case('anonymous and raw authenticated table access denied',lambda:(fail(lambda:sql('SET ROLE anon;SELECT public.ws_v2_instructor_read('+lit(A)+",'2026-05',NULL)",False)),fail(lambda:sql('SET ROLE authenticated;SELECT *FROM workspace_instructor.monthly_settlements',False))))
 case('server rejects forged extra fields and negative financial values',lambda:(fail(lambda:write('settings',{**settings,'sql':'not_allowed'},ver,ok=False)),fail(lambda:rpc(3,'ws_v2_settlement_save',[{**payload,'wages':-1},ver,str(uuid.uuid4())],False))))
 sql("SET bogunon.desk16_plan='EMERGENCY-CLOSE';"+Path('school-workspace/production/production04/sql/03-emergency-close-v2.sql').read_text(),role='postgres')
 case('emergency gate denies all new RPCs without deleting data',lambda:(fail(lambda:rpc(3,'ws_v2_instructor_read',['2026-05',None],False)),check(scalar('SELECT count(*)FROM workspace_instructor.monthly_settlements')=='2')))
 sql("SET bogunon.desk16_plan='APPROVED-ACTIVATION';"+Path('school-workspace/production/production04/sql/04-activation-review-only.sql').read_text(),role='postgres')
 case('exact v2 activation list works with private schema USAGE revoked',lambda:(sql('REVOKE USAGE ON SCHEMA workspace_instructor_private FROM authenticated'),check(read(period=period)['school']==A)))
 (OUT/'object-inventory.json').write_text(scalar("SELECT jsonb_build_object('tables',(SELECT jsonb_agg(jsonb_build_object('name',relname,'rls',relrowsecurity,'force',relforcerowsecurity,'owner',pg_get_userbyid(relowner)))FROM pg_class WHERE relnamespace='workspace_instructor'::regnamespace AND relkind='r'),'functions',(SELECT jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),'definer',prosecdef,'path',proconfig))FROM pg_proc WHERE proname LIKE 'ws_v2_%'))")+'\n')
 # Backup/restore only this owned synthetic DB, with full schema/ACL/sequence/data.
 # text capture cannot carry binary; use SQL-format dump for deterministic utf8 rehearsal
 dump=docker(['exec',NAME,'pg_dump','-U','fixture_root','-d','postgres']);assert dump.returncode==0,dump.stderr
 sql('CREATE DATABASE restored',role='fixture_root');restored=sql(dump.stdout,database='restored')
 catalog_sql='SELECT jsonb_agg(x ORDER BY x::text)::text FROM(SELECT jsonb_build_object(\'table\',relname,\'rls\',relrowsecurity,\'force\',relforcerowsecurity,\'acl\',(SELECT jsonb_agg(jsonb_build_object(\'role\',CASE WHEN a.grantee=0 THEN \'PUBLIC\' ELSE pg_get_userbyid(a.grantee)END,\'privilege\',a.privilege_type,\'grantable\',a.is_grantable)ORDER BY a.grantee,a.privilege_type)FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind=\'S\' THEN \'s\'::"char" ELSE \'r\'::"char" END,relowner)))a))x FROM pg_class WHERE relnamespace=\'workspace_instructor\'::regnamespace AND relkind IN(\'r\',\'S\') UNION ALL SELECT jsonb_build_object(\'constraint\',conname,\'def\',pg_get_constraintdef(oid))FROM pg_constraint WHERE connamespace=\'workspace_instructor\'::regnamespace)q'
 before_catalog=json.loads(scalar(catalog_sql));restored_catalog=json.loads(sql(catalog_sql,database='restored').stdout.strip())
 (OUT/'restore-catalog-before.json').write_text(json.dumps(before_catalog,indent=2)+'\n');(OUT/'restore-catalog-after.json').write_text(json.dumps(restored_catalog,indent=2)+'\n')
 case('synthetic complete DB dump restores v2 tables constraints identity RLS grants',lambda:check(restored.returncode==0 and before_catalog==restored_catalog and sql('SELECT count(*)FROM workspace_instructor.monthly_settlements',database='restored').stdout.strip()=='2'))
 policy_sql="SELECT jsonb_agg(to_jsonb(p)ORDER BY schemaname,tablename,policyname)::text FROM pg_policies p WHERE schemaname IN('workspace_instructor','workspace_instructor_private','workspace_bff_private','workspace_admin_mfa')"
 sequence_sql="SELECT last_value::text||':'||is_called::text FROM workspace_instructor.settlement_revisions_id_seq"
 function_sql="SELECT jsonb_agg(jsonb_build_object('sig',p.oid::regprocedure::text,'owner',pg_get_userbyid(proowner),'def',pg_get_functiondef(p.oid))ORDER BY p.oid::regprocedure::text)::text FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN('workspace_instructor_private','workspace_bff_private','workspace_admin_mfa')OR p.proname LIKE 'ws_v2_%'"
 for label,q in [('policies',policy_sql),('functions',function_sql)]:
  before=scalar(q);after=sql(q,database='restored').stdout.strip();(OUT/('restore-'+label+'-before.json')).write_text(before+'\n');(OUT/('restore-'+label+'-after.json')).write_text(after+'\n');print('RESTORE_CHECK',label,before==after,flush=True)
 print('RESTORE_CHECK sequence',scalar(sequence_sql),sql(sequence_sql,database='restored').stdout.strip(),flush=True)
 case('dump restores policies functions owners and identity counter',lambda:check(scalar(policy_sql)==sql(policy_sql,database='restored').stdout.strip()and scalar(sequence_sql)==sql(sequence_sql,database='restored').stdout.strip()and scalar(function_sql)==sql(function_sql,database='restored').stdout.strip()))
 def data_restore_matches():
  for table in ['budget_periods','instructors_v2','work_logs_v2','monthly_settlements','settlement_revisions','instructor_accounts','instructor_schedules']:
   q="SELECT md5(coalesce(jsonb_agg(to_jsonb(t)ORDER BY to_jsonb(t)::text)::text,'[]'))FROM workspace_instructor."+table+' t'
   if scalar(q)!=sql(q,database='restored').stdout.strip():return False
  return True
 case('all normalized records and legacy archive survive dump restore',lambda:check(data_restore_matches()))
 (OUT/'restore-summary.json').write_text(json.dumps({'dump_sha256':hashlib.sha256(dump.stdout.encode()).hexdigest(),'scope':'owned synthetic DB only; not managed Hosted restore','managed_restore':'NOT VERIFIED'},indent=2)+'\n')
 print('TOTAL',len(results),'PASS',flush=True)
finally:
 if os.environ.get('DESK15_KEEP_FIXTURE')=='1':print('OWNED_FIXTURE',NAME,flush=True)
 else:docker(['rm','-f',NAME])
