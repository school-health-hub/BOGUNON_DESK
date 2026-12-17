import json,pathlib,subprocess,hashlib,html,datetime
R=pathlib.Path('.');Q=R/'docs/qa/ai-safety-03'
def read(p):return json.loads(pathlib.Path(p).read_text())
def put(n,x):(Q/n).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def git(*a):return subprocess.check_output(['git',*a],text=True).strip()
base='a76ebcd112ca6b81128f8052d4cecffddf343e01'
results={}
for f in ['FOCUSED-FINAL','EXPANDED','REGRESSION','FINDER']:
 p=Q/(f+'.json')
 if p.exists():
  d=read(p);results[f]={'total':d['numTotalTests'],'passed':d['numPassedTests'],'failed':d['numFailedTests'],'failures':[{'file':t['name'].split('/tests/')[-1],'name':a['fullName'],'message':a.get('failureMessages',[])} for t in d['testResults'] for a in t['assertionResults'] if a['status']=='failed']}
put('TEST-SUMMARY.json',results)
hosts={p.stem:read(p) for p in Q.glob('HOST-*.json') if p.stem not in ['HOST-RESULTS','HOST-FULL-RUN'] and 'counts' in read(p)}
keys=['realAi','syntheticProvider','syntheticCatalog','mediumReview','externalProcess','taskWrites','newsletterSaves','blockedGuardProbes']
net={k:sum(v['counts'].get(k,0) for v in hosts.values()) for k in keys}
net.update({'scope':'latest successful per-case actual Electron Host reports only; unit mocks not added','actualProductOutbound':sum(v['counts'].get('realOutbound',0) for v in hosts.values()),'lowAdditionalReview':0,'privacyBlocksObservedAtLeast':2,'permissionBlocksObservedAtLeast':2,'approvalDenied':1,'approvalExpired':1,'cancelledInActualReview':1,'warning':'legacy counters privacyBlocked/cancelled do not cover low-writer channel; explicit assertions are lower-bound evidence, not comprehensive request telemetry','evidence':list(hosts)})
put('NETWORK-CALLS.json',net)
put('HOST-RESULTS.json',{'cases':list(hosts),'result':'PASS' if len(hosts)==8 and all(x['status']=='PASS' for x in hosts.values()) else 'PARTIAL','actualComponents':['AiService','production preload','real IPC','isolated low-writer BrowserWindow','same AiSafetyAuthority','existing Provider builders','native Rose','actual Newsletter panel','OfficialAiWorkflow','AiAssistant','existing asset storage and JSON save handler','isolated LocalTaskStore/EventStore'],'limits':['Not full production Main','Native save-path picker/overwrite confirmation use synthetic ports','No Windows operating product','No real AI accounts or API','No Purchase image inspection','No ChatGPT helper execution','No native ODT/PDF/export execution']})
planned=read('/workspace/AI-SAFETY-03A/evidence/PLANNED-ACCEPTANCE.json')
partial={'H02':'라벨이 있는 합성 학생/건강정보 차단은 검증. 라벨 없는 가상 복약 문장 MISS가 있어 포괄적인 개인정보 검증 PASS 아님.','M01':'안전한 자연어 공문 실행 확인. 일반 비정형 개인정보의 의미적 제거 완전성은 검증하지 못함.','M02':'기존 전송본 편집·재검사 사용. 자유문장 corpus 미탐/오탐이 있어 완전한 비식별화 PASS 아님.','M06':'로컬 코드 보존/관련 회귀 실행. 실제 native OCR 및 모든 등록 UI는 NOT RUN.','F02':'Finder AI 실제 복구; YouTube fixture 회귀 별도. 검색어 개인정보 정책 및 실제 YouTube UI/네트워크는 NOT RUN.','F04':'공문 summary/새 작성 UI 및 기존 Service 회귀 검증. revision/create 전 UI 및 native ODT 출력은 NOT RUN.','F09':'일반 작성으로 안내문 가능. 독립 family-letter 엔진 없음.','C02':'D01 unit 및 실제 child dirty 거부, Newsletter proposal dirty 확인. 전체 production Main 종료/업데이트/Windows는 NOT RUN.','C05':'기존 Store/calendar 회귀와 사용자 명시 JSON/asset 저장 확인. 기존 task/workflow 결함 4건 별도.','C07':'두 해상도 정상 원고/이미지/저장 완료. 모든 요청 화면/Purchase는 아님.'}
hold={'M03':'검증 가능한 첨부/이미지 개인정보 검사 없음. 원본 차단.','F05':'Purchase 검증 가능한 이미지 검사 없음. R09/R11 정상 기능 미복구.','F06':'ChatGPT Record adapter gate 유지. API Record adapter 신규 생성하지 않음.','F08':'AI-SAFETY-05 Rust/account 경계 검증 필요.','R05':'ChatGPT 기존 생성 gate 유지','R06':'ChatGPT 기존 생성 gate 유지','R07':'ChatGPT 기존 생성 gate 유지','R08':'ChatGPT 기존 생성 gate 유지','R09':'미검증 Purchase 원본 이미지 차단; 정상 이미지 분석 미복구','R10':'ChatGPT 이미지 gate 유지','R11':'Purchase 이미지 준비/전송 계약 HOLD'}
for r in planned:
 i=r['id'];r['status']='HOLD' if i in hold else 'PARTIAL' if i in partial else 'PASS'
 r['reason']=hold.get(i,partial.get(i,'현 Source의 단위/회귀 및 실제 Host에서 해당 정상 기능·안전 경계를 검증. 아래 증거 참조.'))
 r['source']=git('rev-parse','HEAD');r['scope']='Electron; synthetic provider only'
 r['evidence']=['FOCUSED-FINAL.json','EXPANDED.json','REGRESSION.json','HOST-RESULTS.json','PRIVACY-CORPUS.json']
 if i.startswith('R') or i=='API01':r['evidence']=['REGRESSION-TRACKING.json','EXPANDED.json','REGRESSION.json']
put('ACCEPTANCE-48.json',planned)
md=['# 48개 acceptance 실행 추적','','설계상 NOT RUN을 복사하지 않았다. 각 행의 전체 조건을 만족하지 못하면 PARTIAL/HOLD다. 테스트 숫자는 서로 합산하지 않는다.','','| ID | 판정 | 정상 기능 / 안전 조건 | 증거·제한 |','|---|---|---|---|']
for r in planned:md.append('|'+r['id']+'|'+r['status']+'|'+r['normalExpected']+' / '+r['safetyExpected']+'|'+r['reason']+' '+', '.join(r['evidence'])+'|')
(Q/'ACCEPTANCE-MATRIX.md').write_text('\n'.join(md)+'\n')
tracking=read('/workspace/AI-SAFETY-03A/evidence/REGRESSION-RECOVERY.json')
for r in tracking:
 i=r['id'];r['current03B']='PASS' if i in ['R01','R02','R03','R04','API01'] else 'HOLD';r['result']=hold.get(i,'원래 정상 동작과 원래 assertion을 유지한 채 실제 재실행 통과. API01은 frozen named bridge/명시 additive 목록/실제 caller와 Host를 함께 검증.');r['evidence']='EXPANDED.json / REGRESSION.json / FOCUSED-FINAL.json'
put('REGRESSION-TRACKING.json',{'directTarget7':{'PASS':['R01','R02','R03','R04','API01'],'HOLD':['R09','R11']},'chatgptDeferred':['R05','R06','R07','R08','R10'],'priorBaseDefects':'4 rows retained in BASELINE-DEFECTS.json; unchanged expectations','rows':tracking})
files=git('diff','--name-only',base).splitlines()
files+=git('ls-files','--others','--exclude-standard').splitlines();files=sorted(set(f for f in files if f and not f.startswith('docs/qa/ai-safety-03/') and not f.startswith('scripts/qa/ai-safety-03/')))
allfiles=files.copy();files=[f for f in files if f.startswith(('electron-p0/','src/'))]
put('SOURCE-MANIFEST.json',{'base':base,'headAtVerification':git('rev-parse','HEAD'),'files':[{'path':p,'sha256':hashlib.sha256((R/p).read_bytes()).hexdigest()} for p in files if (R/p).is_file()],'syntheticOnly':True})
(Q/'CHANGED-FILES.txt').write_text('\n'.join(sorted(set(git('diff','--name-only',base).splitlines()+git('ls-files','--others','--exclude-standard').splitlines())))+'\n')
images=sorted(Q.glob('*.png'))
gallery='<!doctype html><html lang="ko"><meta charset="utf-8"><title>AI-SAFETY-03 실제 Electron 실행</title><style>body{font:16px sans-serif;background:#fff8fb;color:#372b33;margin:24px}img{max-width:100%;border:1px solid #ccc}figure{max-width:1280px;margin:24px 0}figcaption{padding:10px}</style><h1>AI-SAFETY-03 실제 Electron Host</h1><p>합성 문서·Provider. Linux 격리 Host이며 전체 production Main/Windows 제품 검증이 아닙니다. 목업 이미지 없음. 미실행: Purchase 원본 분석, 참조 이미지, ChatGPT, 실제 YouTube 검색, native ODT 출력, 실제 AI 품질/비용.</p>'
for p in images:gallery+='<figure><figcaption>'+html.escape(p.name)+'</figcaption><a href="'+p.name+'"><img loading="lazy" src="'+p.name+'" alt="'+html.escape(p.stem)+'"></a></figure>'
(Q/'gallery.html').write_text(gallery+'</html>')
put('SUMMARY.json',{'overall':'PARTIAL','directCompatibility':'5/7 PASS; 2 Purchase image HOLD','tests':results,'host':read(Q/'HOST-RESULTS.json'),'network':net,'acceptance48':{s:sum(r['status']==s for r in planned) for s in ['PASS','PARTIAL','HOLD']},'limitations':'PRIVACY-CORPUS.json includes one MISS and one FALSE_POSITIVE; no complete anonymization claim'})
