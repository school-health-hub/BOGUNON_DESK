# GOOGLE-CALENDAR-CREATE-FIX-01

2026-12-03 KST. 최종 결과는 Actions와 현장 결과를 구분한다.

## 기준과 범위

- 브랜치: `codex/google-oauth-product-final-01`.
- 시작 HEAD: `80bd65b8351f3a7460d91238a445365c40ae0318`.
- 기존 현장 OAuth/QA Calendar 조회 PASS의 제품 Source: `1d2069bd7d5379e16b2c6305d06d95e5f049dae2`.
- 새 제품 Source: `dde0e10c1b708101ecd0d5281dcef9017dde1745`.
- 기존 Source→시작 HEAD는 33커밋 ahead/0 behind이며 제품 파일 변경 없이 QA 문서·지원 경로 24개만 변경됐다. 새 제품 변경은 아래 Renderer 4파일이다.

## 원인과 수정

### Google 생성 진입점

기존 Main/Preload의 insert/patch/delete API와 LocalCalendarPanel의 insert 분기는 이미 있었다. 그러나 새 일정은 로컬 폼을 기본으로 열고 Google 대상은 조건부 select에 섞여 있어 현장에서 Google 생성 경로를 찾지 못했다. 기존 GoogleEventEditor는 기존 이벤트의 etag·반복 범위·삭제를 전제로 하므로 새 일정과 억지로 합치지 않았다.

일정 추가 → DESK 로컬 일정 / Google Calendar 일정 두 버튼으로 저장 대상을 명시한다. 기본 로컬 생성은 그대로다. Google 선택 시 owner/writer 캘린더 목록만 제공하고 빈 선택을 기본으로 하며, 연결·최신 조회·현재 accountId·대상 권한을 모두 확인한다. 읽기 전용·오프라인·권한/조회 실패는 Google 저장을 막으며 로컬로 자동 대체하지 않는다.

기존 insert IPC를 재사용한다. 초안 UUID를 request_id로 유지해 중복 클릭을 잠그고 실패 재시도에도 같은 ID를 쓴다. Main의 기존 중복 POST→GET 재조회·payload 일치 검사도 그대로다. 종일 종료는 다음 날 exclusive, 시간 일정은 KST offset으로 보낸다. 반환 source/account/calendar/event ID를 확인한 뒤에만 성공을 표시하고 반환된 Google 객체를 상세 화면에 유지한다. 공통 data-change 이벤트가 월간 위젯·날짜 패널 재조회를 유발한다. 계정 변경 후의 응답은 이전 계정의 성공으로 표시하지 않는다.

기존 GoogleEventEditor의 수정·삭제 API/ETag/확인창은 유지한다. 완료 후 부모의 dirty/busy 상태를 명시적으로 비워 수정→재선택→삭제가 계속 가능하도록 한다.

### OAuth 상태 표시

기존 Settings는 Runtime이 있으면 connect 반환 상태를 직접 반영하지 않았고 Runtime은 초기/세션 이벤트/online 외 브라우저 복귀·진행 중 주기 재동기화가 없었다. Main cancel은 로그인 시도만 중단하고 이미 저장된 세션을 읽어 connected/cancelled를 반환할 수 있으므로 취소 호출 뒤 연결됨이 보이는 현상과 부합한다. 과거 현장 이벤트 타임라인이 없으므로 당시의 정확한 경합 순서를 확정한 것은 아니다.

Settings가 Main 반환 결과를 반영하고 로그인 중 1초 간격 status 조회 및 브라우저 focus로 완료를 확인한다. 완료가 확인되면 pending을 비우고 ticket으로 늦은 이전 응답을 무효화한다. Runtime도 연결 중 재조회/focus를 지원하고, Settings는 다른 화면에서 바뀐 Runtime 상태도 반영한다. connected/cancelled는 연결 취소 오류로 표시하지 않는다. 연결 취소는 시도 취소, 연결 해제는 기존 세션 제거로 구분한다. timer/listener/미완료 응답은 unmount 시 정리한다.

PKCE/state/nonce·DPAPI Vault·OAuth 클라이언트 설정·Main/Preload/IPC·저장 스키마·Google Cloud 설정은 무변경이다.

## 변경 파일

- `electron-p0/renderer/local-calendar/LocalCalendarPanel.tsx`
- `electron-p0/renderer/local-calendar/calendar.css`: 저장 대상 버튼을 sticky 저장 버튼과 분리한 최소 CSS.
- `electron-p0/renderer/google-calendar/GoogleCalendarSettings.tsx`
- `electron-p0/renderer/google-calendar/GoogleCalendarRuntime.tsx`
- `electron-p0/tests/google-calendar-create-fix.test.tsx`
- `electron-p0/tests/google-calendar-status-fix.test.tsx`
- `.github/workflows/windows-product-qa-01.yml`: 기존 private 패키징 경로 재사용. create-fix 전용 메시지/파일 범위에서 새 고정 source를 선택하고 집중 테스트 통과 후에만 빌드한다. 기존 source의 패키징 경로는 유지한다.

## Windows 검증 결과

최종 [Actions 47000336634](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47000336634) **SUCCESS**. Windows Server 2022 x64 / Node 24. 고정 checkout Source와 controller 모두 dde0e10c1b708101ecd0d5281dcef9017dde1745.

| 구분 | 결과 | 실제 범위 |
| --- | --- | --- |
| Windows runner 집중 회귀 | **35 PASS / 0 FAIL**, 6파일 | jsdom 합성 Renderer 및 Main fetch fixture. 실제 Google 호출 아님 |
| 로컬 일정 UI | 7 PASS | 생성·수정·삭제·복원, 실패·중복·revision·기존 Task 보호 |
| 새 Google 생성 경로 | 8 PASS | 명시적 쓰기 가능 대상, 생성 DTO/KST·ID·출처·재조회, 실패/동일 UUID 재시도/중복 클릭, 계정 변경, 기존 patch/delete 재진입·ETag·확인 |
| 새 연결 상태 | 5 PASS | managed Runtime/focus, polling, 늦은 응답 차단, connected/cancelled, 실패, 외부 세션 변경 반영 |
| 기존 Google 화면 | 6+4 PASS | 날짜별·월간 표시, 연결·취소·재연결·계정 변경 |
| 기존 Google mutation | 5 PASS | 권한·ETag·반복 삭제·동일 requestId 재조회. fetch fixture |
| Electron 타입·프로덕션 빌드 | PASS | build.mjs의 Main/Renderer/tests tsc와 account/instructor/main Vite build |
| native CLI 5개 | Windows release build 및 beforePack PASS | record-helper / chatgpt-auth / purchase-excel / official-document / my-finance. 소스 무변경, 전체 기능 재시험 아님 |
| OCR | 패키징 runtime integrity PASS | 코드/모델 무변경. GUI OCR 실행 시험 아님 |
| NSIS·Portable 생성 | PASS | publish never. 설치/실제 GUI 실행 아님 |
| 실제 ASAR | PASS | 정확한 Source, dirty=false, beta.16, 승인 product OAuth 설정 일치, QA OAuth 파일 제외 |
| 암호화 | PASS | 기존 BOGC01 AES-256-GCM 및 복호화 roundtrip; 평문 EXE 업로드 없음 |
| 새 Source 실제 Windows GUI·Google CRUD | **NOT RUN** | 이 CI에서 Electron/Google 브라우저 인증을 실행하지 않음 |
| 학교 기존 계정 복원·새 후보 실행 | **NOT RUN** | Cloud에서 학교 QA 프로필에 접근하지 않음 |

전체 자동/GUI QA, 기존 Google Cloud 설정·계정·Calendar 생성·기존 로그인 검증을 반복하지 않았다. 패키징 beforePack의 필수 자원 감사는 수행했다. 루트 Tauri 전체 typecheck/build와 lint는 실행하지 않았고 PASS로 표시하지 않는다. React 지침으로 ticket·세션 동기화·timer/listener 정리·명시적 저장 대상과 disabled/aria-pressed를 검토했다.

### 재검증 이력

- [46999309552](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46999309552): 32 PASS / 2 FAIL + 미처리 오류 1. 새 managed 테스트의 WidgetSession fixture 누락 및 수정→삭제 재진입 실패. 패키징 중단.
- 테스트 fixture와 비동기 editor 대기를 보완했다. 테스트-only commit 27f9ae8f5f46ff98a1fb75c3b04edff3fed08081은 당시 path filter에 해당하지 않아 실행되지 않았다. 기존 workflow에 관련 product/test 경로를 추가했다. 빈 commit 없음.
- [46999850666](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46999850666): 34 PASS / 1 FAIL. 연결 상태 5건 PASS. Google 수정 완료 뒤 부모 dirty/busy가 남아 재선택→삭제가 막히는 회귀를 재현했다. assertion을 유지하고 완료 시 부모 상태를 비우도록 수정했다.
- 최종 47000336634: **35/35 PASS**. 동일한 수정→재선택→삭제 assertion도 PASS. Windows 집중 실행 3회, 실제 제품 패키징 1회.

## 새 후보와 Artifact

기존 Portable에는 수정 코드가 없어 새 실행본이 필요하다. 기존 ASAR를 사후 수정하지 않고 새 Source에서 생성했다.

| 후보 | 파일명 | bytes | SHA-256 |
| --- | --- | ---: | --- |
| Portable | BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196,067,337 | FFB49E3B2C40EE9B7CB3A1A856E05344813ABE42E9BA7B49926096C38CE6A4A3 |
| NSIS | BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214,969,692 | 7034DF21CB2DF7653643D3841C7F3757B253107E37FB0033C82AD918585FFB99 |

- [암호화 Artifact 15669298673](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47000336634/artifacts/15669298673). 이름 google-oauth-product-private-47000336634.
- 다운로드 ZIP: **411,214,552 bytes**, SHA-256 **1f91c8163fd98f19afa454f4d3dc6bf5186b9f07c1cbf81978fcaca1920c11b9**.
- 만료: **2026-12-17 09:22:31 KST**. 만료 전 승인 F: 비공개 폴더로 다운로드. 공개 재업로드 금지.
- 내용: candidates.zip.bogc, ENCRYPTED-SHA256SUMS.txt, CANDIDATES.json, SHA256SUMS.txt, PRODUCT-CONFIG-RESULT.json, FOCUSED-TESTS.json. EXE는 암호화 번들 안에만 있다.
- 기존 Repository Secrets를 CI private 임시 경로에서 사용했다. Client ID/secret/지문/passphrase/token을 Git·문서에 포함하지 않았다. 최종 job 로그의 실제 Google client ID/secret/access·refresh token/private-key 패턴 검색 **0건**. 모든 비밀정보 검출의 완전한 보증은 아니다.
- Private config/ZIP 정리 step PASS. 나머지 패키징 디렉터리는 일회용 runner에만 있고 평문 업로드하지 않는다. 새 GUI를 실행하지 않아 GUI 종료/잔여 프로세스 0개는 주장하지 않는다.

## 현장 인계 — 기존 QA 프로필 보호

1. 실행 경로·시작 시각으로 현재 QA 앱을 식별하고 앱 종료 명령으로 정상 종료한다. 트레이 숨김과 구분하며 PID만 보고 종료하지 않는다. **기존 패키지를 같은 기존 QA root/TEST_RUN/Windows 사용자로 재실행해 계정 복원을 먼저 확인**하고 다시 정상 종료한다. Cloud에서는 NOT RUN. 프로필/Vault를 열거나 복사·삭제·초기화하지 않는다.
2. 새 Artifact를 F:\BOGUNON_OAUTH_QA_PRIVATE 아래 신규 폴더에 보존하고 위 다운로드 ZIP 해시를 대조한다. 기존 ACL·RAM/응답성·F: 여유공간을 읽기 확인한다. 기존 보호 ACL 불일치/불안정 시 중단한다. 기존 Invoke-GoogleOAuthStreamDecrypt.ps1은 **옛 Artifact/EXE 해시에 고정되어 있어 새 번들에 그대로 실행하지 않는다**. 아래 기존 검증된 2-pass 스트리밍 CLI를 재사용한다.
3. 새 Portable 해시 확인 후 기존 QA 환경 변수와 **같은 root/TEST_RUN**으로 단일 후보를 수동 실행한다. 매번 새 GUID 프로필을 만들지 않는다. [기존 런타임 보고서 7.3절](GOOGLE-OAUTH-RUNTIME-QA-01.md)의 격리 환경 계약을 유지한다. 운영 설치본/NSIS 설치·학교 PC 빌드·Playwright는 실행하지 않는다.

### 새 번들의 수동 복호화

기존 스트리밍 CLI는 새 Source에서도 무변경이다. 아래는 현장 미실행 절차다. 기존 Windows 대용량 2-pass CLI 검증을 재사용하지만 새 번들의 현장 스트리밍 실행 PASS로 표시하지 않는다.

먼저 기존 F: root의 non-reparse 경로·보호 ACL(상속 차단, 현재 사용자/SYSTEM/Administrators 외 Allow 없음)을 읽기 확인한다. Guardian 경량 기준 0.75GiB와 실제 응답성, 다운로드/압축 해제/Portable 임시 추출 공간을 확인한다. 지속 0.5GiB 미만·응답 불안정이면 시작하지 않는다. ACL을 자동 수정하지 않는다. 전용 PowerShell에서 transcript 없이 실행하며 암호는 기존 Artifact 암호이고 Google 비밀번호가 아니다.

~~~powershell
# $artifactZip: 승인 F: private root 안의 새 Artifact 다운로드 ZIP
# $tool: 새 Source의 scripts\qa\google-oauth-stream-decrypt-01.mjs 전체 경로
if((Get-FileHash -LiteralPath $artifactZip).Hash -ine '1f91c8163fd98f19afa454f4d3dc6bf5186b9f07c1cbf81978fcaca1920c11b9'){throw 'Artifact checksum mismatch'}
$work=Join-Path 'F:\BOGUNON_OAUTH_QA_PRIVATE' ('create-fix-'+[guid]::NewGuid())
New-Item -ItemType Directory -Path $work | Out-Null
Expand-Archive -LiteralPath $artifactZip -DestinationPath "$work\envelope"
$sum=Get-Content -LiteralPath "$work\envelope\ENCRYPTED-SHA256SUMS.txt" -Raw
if($sum -notmatch '^([a-fA-F0-9]{64})  candidates\.zip\.bogc\s*$'){throw 'Invalid checksum manifest'}
$expected=$Matches[1]
$cipher="$work\envelope\candidates.zip.bogc"
$zip="$work\authenticated-candidates.zip"
if((Get-FileHash -LiteralPath $cipher).Hash -ine $expected){throw 'Ciphertext checksum mismatch'}
$secure=Read-Host 'Existing artifact passphrase' -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$previousEncoding=$OutputEncoding
try {
  $OutputEncoding=[Text.UTF8Encoding]::new($false)
  $pass=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  $lines=$pass | & node --max-old-space-size=96 $tool $cipher $zip "--expected-sha256=$expected" --password-stdin
  if($LASTEXITCODE -ne 0){throw 'Authentication failed; do not extract or run'}
  $result=($lines -join [Environment]::NewLine)|ConvertFrom-Json
} finally {
  $pass=$null
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  $OutputEncoding=$previousEncoding
  if($secure -is [IDisposable]){$secure.Dispose()}
}
if($result.authenticatedPasses -ne 2 -or -not $result.committed){throw 'Both GCM authentications required'}
if((Get-FileHash -LiteralPath $zip).Hash -ine $result.plaintextSha256){throw 'ZIP checksum mismatch'}
Expand-Archive -LiteralPath $zip -DestinationPath "$work\verified"
$approved=@{
 'BOGUNON-DESK-2.0.0-beta.16-win-x64.exe'='FFB49E3B2C40EE9B7CB3A1A856E05344813ABE42E9BA7B49926096C38CE6A4A3'
 'BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe'='7034DF21CB2DF7653643D3841C7F3757B253107E37FB0033C82AD918585FFB99'
}
foreach($name in $approved.Keys){
 if((Get-FileHash -LiteralPath (Join-Path "$work\verified" $name)).Hash -cne $approved[$name]){throw 'EXE checksum mismatch; do not run'}
}
# Node 종료 후 RAM/ACL을 다시 확인. 앱을 자동 실행하지 않는다.
~~~

큰 메모리를 사용하는 기존 decrypt 명령은 사용하지 않는다. 새 Artifact는 옛 보존 ZIP과 달리 직접 envelope 형태다. 위 outer ZIP hash를 확인한 후에만 checksum manifest를 신뢰한다. 인증 실패/불확실한 출력은 실행·재배포하지 않고 기존 증거·파일은 보존한다.

### 실제 Google 확인 순서

| 단계 | 동작 | 현재 결과 |
| --- | --- | --- |
| 계정 복원 | 새 후보를 기존 QA 환경으로 실행, 연결됨/기존 QA 캘린더 확인 | NOT RUN |
| 상태 표시 | 재인증이 필요한 경우에만 사용자가 기존 QA 계정으로 브라우저 인증/MFA/동의. 취소 없이 연결됨/진행 종료 확인 | NOT RUN |
| 생성 | 월간 위젯 날짜 → 일정 추가 → **Google Calendar 일정** → **기존 QA 전용 캘린더** 명시 선택 → 고유 합성 제목·날짜·시각 → Google 일정 생성 | NOT RUN |
| 동기화 | 월간·날짜 패널과 기존 테스트 Calendar 웹에서 방금 만든 일정만 확인 | NOT RUN |
| 수정 | 방금 만든 일정의 제목·시각 수정 → Google 일정 저장 → 재조회 | NOT RUN |
| 삭제 | 그 합성 일정만 Google 일정 삭제 → 확인 → 앱/웹 재조회 | NOT RUN |
| 복원 | 정상 종료 → 같은 환경/프로필로 재실행 → 계정/QA Calendar 복원 | NOT RUN |
| 오프라인/온라인 | 승인된 환경에서만 캐시 조회·복귀 동기화. 학교 네트워크 전역 설정 변경은 하지 않음 | NOT RUN |

로컬 선택 일정은 Google로 자동 복제되지 않는다. Google 실패 시 로컬 대체 저장/성공 표시가 없어야 한다. 다른 Calendar/기존 일정/Google Cloud 설정을 변경하지 않는다. 증거에는 합성 제목과 상태만 남기고 이메일·토큰·Vault·Calendar ID 원문은 제출하지 않는다.

## 판정과 원격 보존

**CONDITIONAL** — 생성 UI·연결 상태 수정, Windows 집중 회귀, 타입/빌드, 승인 OAuth 설정을 포함한 NSIS/Portable 패키징은 PASS. 새 패키지의 실제 Google 로그인·CRUD·재실행 동기화와 Windows 실화면은 현장 인증/접근이 필요해 NOT RUN이다. 이전 현장 OAuth/Calendar 조회 PASS는 옛 Source의 역사적 증거다.

기존 브랜치에 fast-forward ref 갱신으로 보존했다. 보고서 commit은 검증 제품 Source와 구분하며 제품 파일을 추가 변경하지 않는다. 원격 HEAD/readback으로 보고서 보존을 확인한다. 로컬 executor가 없어 로컬 working-tree clean/upstream 0/0은 주장하지 않는다. main/integration 병합·공개 Release·운영 설치본/학교 데이터 변경은 없다.
