"""Own ephemeral PG17.6; owned Docker bridge and loopback host port only; no external requests. No hosted credentials."""
import subprocess,uuid,json,time,os,socket
name='desk15-bff-'+uuid.uuid4().hex[:10];network=name+'-net'
d=['docker','--host=unix:///var/run/docker.sock'];env={k:v for k,v in os.environ.items() if k not in ('DOCKER_HOST','DOCKER_CONTEXT','DOCKER_TLS','DOCKER_TLS_VERIFY','DOCKER_CERT_PATH')}
def run(args):return subprocess.run(d+args,env=env,text=True,capture_output=True,timeout=90,check=True)
try:
 sock=socket.socket();sock.bind(('127.0.0.1',0));host_port=sock.getsockname()[1];sock.close()
 run(['network','create',network]);run(['run','-d','--name',name,'--network',network,'-p',f'127.0.0.1:{host_port}:5432','--tmpfs','/var/lib/postgresql/data:rw,noexec,nosuid,size=256m','-e','POSTGRES_HOST_AUTH_METHOD=trust','postgres:17.6-bookworm@sha256:f3bd19c606e442c3d7bdfa8002e03fe260a1023351e0ea4598032022b68dd6e3','-c','log_statement=none','-c','log_min_error_statement=panic'])
 for _ in range(120):
  p=subprocess.run(d+['exec',name,'pg_isready','-U','postgres'],env=env,capture_output=True)
  if p.returncode==0 and 'init process complete' in run(['logs',name]).stdout:break
  time.sleep(.25)
 else:raise RuntimeError('postgres_start_failed')
 inspect=json.loads(run(['inspect',name]).stdout)[0];port=str(host_port)
 childenv={**env,'DESK15_BFF_PG_URL':f'postgres://postgres@127.0.0.1:{port}/postgres'}
 p=subprocess.run(['node_modules/.bin/vitest','run','school-workspace/production/tests/serverless-db.test.ts','--no-file-parallelism','--maxWorkers=1'],env=childenv)
 raise SystemExit(p.returncode)
finally:
 subprocess.run(d+['rm','-f',name],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 subprocess.run(d+['network','rm',network],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
