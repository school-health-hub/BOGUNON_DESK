"""Ephemeral synthetic PostgreSQL. No operating credentials or external DB connections."""
import importlib.util,subprocess,uuid,time,os,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
D=['docker','--host=unix:///var/run/docker.sock'];name='desk18-'+uuid.uuid4().hex[:10]
env={k:v for k,v in os.environ.items() if k not in('DOCKER_HOST','DOCKER_CONTEXT','DOCKER_TLS','DOCKER_TLS_VERIFY','DOCKER_CERT_PATH')}
def run(a,**kw):return subprocess.run(D+a,env=env,text=True,capture_output=True,check=True,timeout=90,**kw)
try:
 run(['run','-d','--name',name,'--network','none','--tmpfs','/var/lib/postgresql/data:rw,noexec,nosuid,size=256m','-e','POSTGRES_HOST_AUTH_METHOD=trust','-e','POSTGRES_DB=school01a','postgres:17.6-bookworm@sha256:f3bd19c606e442c3d7bdfa8002e03fe260a1023351e0ea4598032022b68dd6e3','-c',"listen_addresses=",'-c','log_statement=none','-c','log_min_error_statement=panic'])
 for _ in range(120):
  if 'init process complete' in run(['logs',name]).stdout:break
  time.sleep(.25)
 spec=importlib.util.spec_from_file_location('s07',ROOT/'school-workspace/school07/tests/run.py');s=importlib.util.module_from_spec(spec);spec.loader.exec_module(s);s.NAME=name
 for f in ['school-workspace/local/tests/auth_fixture.sql','school-workspace/school06/tests/bootstrap.sql']:s.sql((ROOT/f).read_text())
 for f in sorted((ROOT/'school-workspace/school06/supabase/migrations').glob('*foundation.sql')):s.apply(f)
 s.apply(ROOT/'school-workspace/school06/tests/local-auth-capabilities.sql')
 for f in sorted((ROOT/'school-workspace/school06/supabase/migrations').glob('*core.sql')):s.apply(f)
 s.apply(ROOT/'school-workspace/school06/sql/activate-new-rpcs.sql')
 s.apply(next((ROOT/'school-workspace/school07/supabase/migrations').glob('*.sql')));s.apply(ROOT/'school-workspace/school07/sql/activate-local.sql')
 for f in ['school-workspace/local/tests/fixtures.sql','school-workspace/integration/sql/multi-school-fixture.sql','school-workspace/school02/sql/fixtures.sql','school-workspace/school03/sql/fixtures.sql']:s.sql((ROOT/f).read_text())
 s.sql('CREATE ROLE service_role NOLOGIN BYPASSRLS;')
 s.apply(ROOT/'school-workspace/desk18/inventory-flow.sql')
 def flow(i,p,rid=None,ok=True,school=s.A):return s.rpc(i,'inventory_flow',p,0,rid=rid,s=school,ok=ok)
 def row(name='합성 밴드',quantity=5):return dict(name=name,category='의료소모품',specification='소형',unit='개',quantity=quantity,minimum_quantity=2,location='합성 보관함',expiry_date='2027-01-15',note='초기 실사')
 p=dict(op='initial_import',consent=True,fingerprint='a'*64,rows=[row()]);r=str(uuid.uuid4())
 assert flow(3,p,r)=={'imported':1};assert flow(3,p,r)=={'imported':1};assert flow(3,p)=={'imported':1}
 items=s.rpc(3,'list_inventory_items');assert len(items)==1 and items[0]['total_quantity']==5;item=items[0]['item_id'];print('PASS initial import and same-file/request retries')
 bad={**p,'fingerprint':'b'*64,'rows':[row('합성 새 물품'),row()]};assert flow(3,bad,ok=False).returncode;assert len(s.rpc(3,'list_inventory_items'))==1;print('PASS atomic rollback and existing stock protection')
 for i in [2,4]:assert flow(i,{**p,'fingerprint':'c'*64},ok=False).returncode
 assert flow(3,{**p,'fingerprint':'c'*64},ok=False,school=s.B).returncode;print('PASS assistant and cross-school write denial')
 plan=dict(op='plan',consent=True,purchase_id=str(uuid.uuid4()),rows=[dict(line_id='line-1',name='합성 밴드',specification='소형',quantity=10,unit='개')]);flow(3,plan);flow(3,plan);pending=flow(3,{'op':'pending'});assert len(pending)==1;assert s.rpc(3,'list_inventory_items')[0]['total_quantity']==5;print('PASS purchase retry deduplication and unchanged actual stock')
 receive=dict(op='receive_plan',consent=True,id=pending[0]['id'],item_id=item,quantity=8,expiry_date='2027-05-01',received_date='2026-12-15');rid=str(uuid.uuid4());flow(3,receive,rid);flow(3,receive,rid);assert flow(3,receive,ok=False).returncode
 assert s.rpc(3,'list_inventory_items')[0]['total_quantity']==13 and flow(3,{'op':'pending'})==[];print('PASS actual receipt quantity and double receipt protection')
 assert flow(4,plan,ok=False).returncode;print('PASS assistants receive no purchase authority')
 # Existing explicitly delegated assistant use affects the very same ledger read by the teacher.
 s.sql("INSERT INTO workspace.membership_permission_overrides VALUES('"+s.A+"','20000000-0000-0000-0000-000000000004',1,'inventory.use','allow','own')")
 lot=s.rpc(4,'list_inventory_lots',{'item_id':item})[0]
 s.rpc(4,'use_inventory',{'item_id':item,'lot_id':lot['lot_id'],'quantity':1,'reason':'공동 소모품 사용'},lot['version'])
 assert s.rpc(3,'list_inventory_items')[0]['total_quantity']==12;print('PASS delegated assistant use visible in the shared teacher ledger')
 from concurrent.futures import ThreadPoolExecutor
 plan2={**plan,'purchase_id':str(uuid.uuid4())};flow(3,plan2);id2=flow(3,{'op':'pending'})[0]['id'];receive2={**receive,'id':id2,'quantity':1}
 with ThreadPoolExecutor(max_workers=2) as pool:
  replies=list(pool.map(lambda _:flow(3,receive2,ok=False),range(2)))
 assert sum(p.returncode==0 for p in replies)==1;assert s.rpc(3,'list_inventory_items')[0]['total_quantity']==13;print('PASS concurrent double receipt changes stock exactly once')
 plan3={**plan,'purchase_id':str(uuid.uuid4())};flow(3,plan3);id3=flow(3,{'op':'pending'})[0]['id'];flow(3,{'op':'cancel_plan','consent':True,'id':id3});assert flow(3,{**receive,'id':id3},ok=False).returncode;assert flow(3,{'op':'pending'})==[];print('PASS cancellation cannot increase stock or be received')
 duplicate={**p,'fingerprint':'d'*64,'rows':[row('합성 중복행'),row('합성 중복행')]};assert flow(3,duplicate,ok=False).returncode;assert len(s.rpc(3,'list_inventory_items'))==1;print('PASS duplicate rows rejected by server with full rollback')
 print('PASS all DESK18 isolated DB cases')
finally:
 subprocess.run(D+['rm','-f',name],env=env,capture_output=True)
