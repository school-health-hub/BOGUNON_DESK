"""DESK19 CLOSED/ACTIVATE/CLOSE proof using synthetic PostgreSQL only."""
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import uuid

ROOT = Path(__file__).resolve().parents[3]
PACKAGE = Path(sys.argv[1]).resolve()
spec = importlib.util.spec_from_file_location('school07', ROOT/'school-workspace/school07/tests/run.py')
school = importlib.util.module_from_spec(spec)
spec.loader.exec_module(school)
school.NAME = 'desk19-'+uuid.uuid4().hex[:12]
IMAGE = 'postgres:17.6-bookworm@sha256:f3bd19c606e442c3d7bdfa8002e03fe260a1023351e0ea4598032022b68dd6e3'
def docker(*args):
    return subprocess.run(school.D+list(args), env=school.ENV, check=True, text=True, capture_output=True, timeout=100).stdout

def apply(name, phase, fingerprint='unapproved', ok=True, closed='unapproved'):
    return school.sql("SET bogunon.ws_install_mode='isolated';"
                      "SET bogunon.desk19_phase="+school.lit(phase)+";"
                      "SET bogunon.desk19_catalog_md5="+school.lit(fingerprint)+";"
                      "SET bogunon.desk19_closed_md5="+school.lit(closed)+";"
                      +(PACKAGE/name).read_text(), ok)

def rpc(user, name, payload=None, version=None, request=None, ok=True, school_id=school.A):
    return school.rpc(user, name, payload or {}, version, rid=request, s=school_id, ok=ok)

def fingerprint():
    out=school.sql((PACKAGE/'00-preflight.sql').read_text()).stdout.strip()
    return out.splitlines()[-1]

try:
    docker('run','-d','--name',school.NAME,'--network','none','--tmpfs',
           '/var/lib/postgresql/data:rw,noexec,nosuid,size=256m','-e','POSTGRES_HOST_AUTH_METHOD=trust',
           '-e','POSTGRES_DB=school01a',IMAGE,'-c','listen_addresses=','-c','log_statement=none','-c','log_min_error_statement=panic')
    for _ in range(120):
        if 'init process complete' in docker('logs',school.NAME): break
        time.sleep(.25)
    else: raise RuntimeError('isolated PostgreSQL not ready')
    for name in ['school-workspace/local/tests/auth_fixture.sql','school-workspace/school06/tests/bootstrap.sql']:
        school.sql((ROOT/name).read_text())
    for path in sorted((ROOT/'school-workspace/school06/supabase/migrations').glob('*foundation.sql')): school.apply(path)
    school.apply(ROOT/'school-workspace/school06/tests/local-auth-capabilities.sql')
    for path in sorted((ROOT/'school-workspace/school06/supabase/migrations').glob('*core.sql')): school.apply(path)
    school.apply(ROOT/'school-workspace/school06/sql/activate-new-rpcs.sql')
    school.apply(next((ROOT/'school-workspace/school07/supabase/migrations').glob('*.sql')))
    school.apply(ROOT/'school-workspace/school07/sql/activate-local.sql')
    for name in ['school-workspace/local/tests/fixtures.sql','school-workspace/integration/sql/multi-school-fixture.sql',
                 'school-workspace/school02/sql/fixtures.sql','school-workspace/school03/sql/fixtures.sql']:
        school.sql((ROOT/name).read_text())
    # These two sentinel objects simulate the operating H3 release receipts that the
    # isolated SCHOOL07 fixture does not install. They contain synthetic metadata only.
    school.sql("""CREATE ROLE service_role NOLOGIN BYPASSRLS;
        SET ROLE ws_owner;
        CREATE TABLE workspace_private.h3_rpc_manifest(public_signature text,private_signature text);
        INSERT INTO workspace_private.h3_rpc_manifest VALUES('legacy-test-public','legacy-test-private');
        CREATE TABLE workspace_private.h3_release(state text,digest text,fingerprint text);
        INSERT INTO workspace_private.h3_release VALUES('active','fixture-digest','fixture-fingerprint');
        RESET ROLE;""")
    before=fingerprint()
    teacher=rpc(3,'get_inventory_context')
    item=rpc(3,'create_inventory_item',{'name':'합성 기존 밴드','category':'소모품','specification':'소형','unit':'개','minimum_quantity':2},0)['item_id']
    old_stock=rpc(3,'list_inventory_items')
    assert apply('01-install-closed.sql','INSTALL-CLOSED',ok=False).returncode
    assert rpc(3,'get_inventory_context')==teacher
    apply('01-install-closed.sql','INSTALL-CLOSED',before)
    assert fingerprint()==before
    assert rpc(3,'get_inventory_context')==teacher
    assert rpc(3,'list_inventory_items')==old_stock
    assert rpc(3,'inventory_flow',{'op':'pending'},0,ok=False).returncode
    closed=school.sql((PACKAGE/'04-postflight.sql').read_text()).stdout.strip().splitlines()[-1]
    assert apply('02-activate.sql','ACTIVATE',before,ok=False).returncode
    print('PASS catalog drift refusal, CLOSED install and beta.23 context/list compatibility')

    apply('02-activate.sql','ACTIVATE',before,closed=closed)
    context=rpc(3,'get_inventory_context')
    assert context.pop('flow') is True and context==teacher
    assistant=rpc(4,'get_inventory_context')
    assert not assistant.get('flow') and rpc(4,'inventory_flow',{'op':'pending'},0,ok=False).returncode
    payload={'op':'initial_import','consent':True,'fingerprint':'e'*64,'rows':[
        {'name':'합성 초기 거즈','category':'소모품','specification':'소형','unit':'개','quantity':3,
         'minimum_quantity':1,'location':'','expiry_date':'2027-03-01','note':'격리 검수'}
    ]}
    assert rpc(3,'inventory_flow',payload,0)=={'imported':1}
    assert rpc(3,'inventory_flow',payload,0)=={'imported':1}
    assert rpc(4,'inventory_flow',payload,0,ok=False).returncode
    assert rpc(3,'inventory_flow',payload,0,ok=False,school_id=school.B).returncode
    plan={'op':'plan','consent':True,'purchase_id':str(uuid.uuid4()),'rows':[
        {'line_id':'purchase-line','name':'합성 기존 밴드','specification':'소형','quantity':6,'unit':'개'}
    ]}
    assert rpc(3,'inventory_flow',plan,0)=={'planned':1}
    assert rpc(3,'inventory_flow',plan,0)=={'planned':1}
    pending=rpc(3,'inventory_flow',{'op':'pending'},0)
    assert len(pending)==1
    stock=lambda:next(i['total_quantity'] for i in rpc(3,'list_inventory_items') if i['item_id']==item)
    assert stock()==0
    receipt={'op':'receive_plan','consent':True,'id':pending[0]['id'],'item_id':item,'quantity':4,
             'expiry_date':'2027-05-01','received_date':'2026-12-15'}
    rid=str(uuid.uuid4())
    assert rpc(3,'inventory_flow',receipt,0,rid)==rpc(3,'inventory_flow',receipt,0,rid)
    assert rpc(3,'inventory_flow',receipt,0,ok=False).returncode and stock()==4
    print('PASS ACTIVE teacher/assistant/school isolation, import deduplication, pending no stock, receipt once')

    apply('03-close.sql','CLOSE')
    assert fingerprint()==before
    assert rpc(3,'get_inventory_context')==teacher
    assert rpc(3,'inventory_flow',receipt,0,ok=False).returncode and stock()==4
    apply('02-activate.sql','ACTIVATE',before,closed=closed)
    assert rpc(3,'inventory_flow',{'op':'pending'},0)==[] and stock()==4
    school.sql((PACKAGE/'04-postflight.sql').read_text())
    print('PASS CLOSE restores original context and privileges, retains stock and receipts; reopening is safe')
    print('SQL SHA256',json.dumps({p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(PACKAGE.glob('*.sql'))}))
finally:
    subprocess.run(school.D+['rm','-f',school.NAME], env=school.ENV, capture_output=True)
