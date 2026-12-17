# DESK22-WIN-LOADER-DIAG-01 결과 (독립 합성 POC)

**판정: BLOCKED — 실제 Windows entry 0/6 PASS, 6/6 FAIL (동일 0xC0000142), pre-resume isolation 및 좁은 cleanup PASS. 제품 보안·배포 판정: HOLD.**

검증 대상을 동일 조건의 단순 부팅 진단으로 좁혔다. POC04의 보호 정책을 그대로 유지하고 새 샘플 문서 처리나 전체 회귀, 메모리 스트레스는 반복하지 않는다. 공개·외부 네트워크 요청, 사용자 문서, 학교 자료, 관리자 권한 취득, UAC/AppContainer/방화벽/레지스트리 정책 변경은 하지 않는다.

## 1. 고정 근거

| 항목 | Source / 증거 |
|---|---|
| R5 동결 | `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be` |
| beta.25 후보 | `d231581a0072cc047e156544912ccbca40f967e2` |
| 통합 QA HEAD | `2db12ff331c6d87442f9d9328e1490eb517c8559` |
| POC04 보존 HEAD | `209dd1c92cb8659f1ea3539cc3eac74c38c375e4` |
| POC04 최초 실제 Windows | [49949315455](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49949315455), Source `9b8fa6aa4ad4a6e95c6f369842f1058c5369ea26`, JSON SHA-256 `b87034daf07165768d1d0f20e1803e8c2ca7077c6ea7449d79ed77fa6930c331` |
| POC04 최종 실제 Windows | [49949478371](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49949478371), Source `cb2b397f32658c7634a57931edc683b17a83f844`, JSON SHA-256 `c33eb5b1515f7049e032b2bd8404d63e527ace001edea9b99dbad426322da196` |

POC04는 Win Server 2025 x64 (build 26100), 실제 elevated/admin runner 환경이었다. 정지된 AC와 LPAC의 패키지 SID, 무권한 capability 집합, low integrity, Job membership/limits 및 AAP/정확한 패키지 SID AccessCheck 대비가 PASS. AC는 이전에는 entry까지 실행하지 않았고 LPAC만 실행했다. LPAC는 두 실행에서 모두 `0xC0000142` (3221225794)로 종료, 파일 단계 마커가 없었다. LPAC 실제 파일 격리와 network syscall 입증은 실패한 총합 결과에서 개별적으로는 NOT RUN이었다. DLL 초기화 실패라는 NTSTATUS 해석만 가능하고 failing DLL 또는 denied resource는 미확정이다. POC04 원시 FAIL과 새로운 해석을 모두 유지한다.

## 2. 새로운 단일 변수 대비

| 이진 파일 | 정책 AC entry-only | 정책 LPAC entry-only | 정확한 entry exit |
|---|---|---|---|
| POC04 원형을 재빌드한 C++ probe (/MT, 원래 라이브러리 구성, 새 early branch만 추가) | FAIL 0xC0000142 | FAIL 0xC0000142 | `0x4D20` |
| 최소 C /MT 정적 CRT, main만 실행 | FAIL 0xC0000142 | FAIL 0xC0000142 | `0x4D21` |
| 최소 C CRT-free, `/NODEFAULTLIB /ENTRY:LoaderEntry`, kernel32/ExitProcess | FAIL 0xC0000142 | FAIL 0xC0000142 | `0x4D22` |

위 entry-only 샘플은 각각 새 Job (128 MiB process, 160 MiB aggregate, active process 1, kill-on-close, no breakaway), 생성 시 Job 지정 및 정지 생성, 동일 제품 외부 전송 없는 합성 profile, package-specific RX bin, private broker fixture 및 다른 package 격리, scratch package-only RW low-MIC, capability 0, no handle inheritance, allowlisted environment 사용. LPAC는 AAP opt-out이며 AC는 대조 실험이다. AC는 결코 실제 파일 처리 또는 제품 fallback으로 사용하지 않는다. Import table은 설치된 MSVC `dumpbin /IMPORTS`로 각 이진 파일의 DLL 및 API 목록, delay-load heading, SHA-256을 확인한다. CRT-free는 kernel32 단일 직접 import 이외이면 실행을 중단한다. CRT-free의 빌드 옵션은 진단 전용이며 생산의 /GS 완화를 뜻하지 않는다.

프로세스 생성, 정지 상태 token 및 differential access, Job read-back, resume, sentinel exit, total and active Job process 각각 구별. child exit code만으로 TLS callback, 전이적 DLL 내부 초기화, DLL 정체 또는 정상 제품 운영을 단정하지 않는다.

- **원형 LPAC entry가 실제로 성공**하고 AC/LPAC 접근 대비 및 Job/token 검증이 성공할 때만, 같은 정책 아래 원형의 기존 합성 파일/자식 생성/loopback probe를 새 프로세스로 시작한다.
- 부모만 IPv4/IPv6 loopback local listener를 미리 준비하고 연결-수락 양성 대조를 마친다. child는 양쪽 loopback 모두 WSAEACCES, 부모는 연결 대기 없음이어야 해당 좁은 network 시험 PASS.
- child가 실제 유효 marker/code를 반환하지 않으면 startup 실패와 권한 접근 미검증을 분리하고 실제 접근 시험 NOT RUN. no-CRT 또는 최소 CRT exit sentinel은 파일/소켓 입증이 아니다.
- 외부 DNS, LAN, SMB, 실제 Electron 및 IeumOffice 실행은 승인·환경 증거가 없으므로 NOT RUN. 
- 각 child 8초 제한, 종료 대기 제한, 전체 native 90초 제한, C Guardian 로컬 고정 NTFS 10GiB free 및 reparse ancestor 거부. 모르는 경로의 재귀 삭제 금지.

## 3. 신규 시험 및 Gate

최초 실제 Windows [Run 49951765859](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49951765859), source `cdcc29053fbee1e9d126b30963e630e0705eb775`. Raw JSON SHA-256 `c3ee436e566534c344163890daf4ec46b25423402df871fac766020c5a7cf856`. Windows build/import statics completed, then wrapper `BLOCKED_PRECHECK` before any native child or token check. 
- MSVC compiler exit 0; original `LNK4229` ignored delay-load pragma, so actual original imports are **not delay-loaded**; no inference based on directive.
- Wrapper erroneously queried `importedApiCount` instead of recorded `importApiCount`; raw evidence verifies actual no-CRT binary import list is a single kernel32.dll / ExitProcess. Exact property typo-only correction, same strict validation, no source or policy change; first raw evidence retained.
- Build directory residual count 0. Distinguish build fixture cleanup from unexecuted profile/Job/child cleanup. 최초 Run의 child entry와 token 증거만 NOT RUN이며 아래 교정 Run에서 별도로 확인했다.
 
| binary | Bytes | direct DLL set | API count | actual delay-load heading | executable SHA-256 |
|---|---:|---|---:|---|---|
| original | 483,840 | advapi32, bcrypt, kernel32, ole32, userenv, ws2_32 | 145 | false | `2e9aaee20ed072307679fb5fc622c398d18713045f0de8c55db10102a7feb830` |
| CRT min | 108,544 | kernel32 | 70 | false | `e103ed9a01887583ff7eeb5f0e99ca83a85f013d3b743e6ea06373c013dec733` |
| no-CRT min | 2,560 | kernel32 | 1 | false | `eaaa5fa50f1d01d5e0a205636af7ec5953a55790875277fc40c13f573fc64f5d` |
 
해석: 두 최소 binary 모두 동일한 한 DLL의 PE direct import를 갖지만 CRT min API count는 크게 늘어난다. no-CRT direct import가 한 개라는 것은 OS 내부 전이적 dependency나 실제 child entry의 성공 증거가 아니다. Raw import digest 및 실제 API 목록은 JSON에 보존.

### 교정 실제 Windows Run

[49951988780](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49951988780), Source `e4e36243797ec469b24c185893b2cdd1310e8db1`, raw JSON SHA-256 `ad2069f521c91d66c6c534c5c1a544ea1d2d1cfc10ef17e61652d3ac008970cb`. first harness typo-only correction, no C/C++ policy/source changes. Windows `10.0.26100.0`, x64, fixed NTFS free 157,864,611,840 bytes; compiler exit 0, native broker exit 0 (harvested per-stage failures), workflow result failure from failing gates. Actual process token: standardUser=false, tokenValid=true, elevated=true, adminMember=true, elevationType=1, integrityRid=12288 (high). Standard-user test BLOCKED. 

| binary | Direct import / API count | Exe SHA-256 | Import report SHA-256 |
|---|---|---|---|
| Original | 6 DLL, 145 | `fd3f13b08d7eb8ffb3e483089f57ba99223dff119cba31bde1472cfd30a34e70` | `27c2604fcf2b0a7d549c9ec762d2b71aec8f5875b6fd72fa46bd90460fb9f2c0` |
| CRT min | kernel32, 70 | `50ee33f55875c21fb081665609fff88ac6726b6fefa6cff62de79ec6348f97a0` | `fb9f4c1724251db4172c71ba64416e6e6dd351eef35c3abce65cef1a582c5654` |
| no-CRT min | kernel32, 1 (ExitProcess) | `5cd87aca16459deee768d5a746495df3396ba9cb1cc63e9650f156a53ca36206` | `45c01bc38c35cd2557464a1bc37c10b434ed12a7c556d7d4e6a88ceed861af93` |

모든 AC 및 LPAC original/CRT min/no-CRT min의 정지 생성, AppContainer token, capability 0, package SID, low integrity, Job readback PASS; AC AAP access granted, LPAC AAP access denied, both exact package granted. 6개 모두 resumed→exited `3221225794 / 0xC0000142`, completed=1, totalJobProcesses=1, activeZero=1. 정확한 entry sentinel은 0/6. Job/child cleanup, ephemeral profile deletion 및 known fixture cleanup PASS, buildDirectoryResidualCount=0. Access stage는 진입하지 않았다(e.g. S04_NETWORK_CONTROL, loopback, S05_LOCAL_ACL 및 file marker 모두 NOT RUN).

**결론:** CRT 초기화, 추가 C++ library import 또는 LPAC opt-out는 이 환경의 동일한 실패 발생에 필요한 조건이 아니다. 최소 CRT-free/exact kernel32 direct import 및 표준 AC에서도 발생했다. 공통 생명주기/loader/환경 원인 범위로 좁혔으나 failing DLL 및 내부원인은 미확정; 독립적 non-AppContainer positive startup control과 actual standard-user host는 미검증이라 특정 OS 기능 결함을 단정하지 않는다. Raw S04/S05는 entry 실패 때문에 FAIL이지만 실제 file/socket behavior는 NOT RUN. 6/6 FAIL의 재실행 반복 대신 표준 사용자 운영 환경 및 새로운 원인 분리 계획으로 남긴다.

| Gate | 판정 |
|---|---|
| S01 strict Job memory | **FAIL (prior, not rerun)**. R2 96MiB cap 대비 kernel aggregate peak 103,268,352 bytes >100,663,296. Narrow successful private commit/denied allocation 결과는 유지하되 aggregate 조건 완화 없음. |
| S02 Job close / owner forced exit | prior 좁은 POC PASS, 신규 NOT RUN |
| S03 handle pin/snapshot/no-clobber/reparse | prior 좁은 POC PASS, 신규 NOT RUN |
| S04 LPAC runtime & network | **FAIL** (entry 0/6); actual child loopback/network NOT RUN |
| S05 local access isolation | raw **FAIL** (entry precondition); pre-resume contrasts PASS; actual child access NOT RUN |
| S06 cleanup | **POC_PASS_SCOPE_ONLY**; all 6 Jobs active 0, ephemeral profile & known fixture cleanup, build residual 0 |
| S07 actual standard user | **BLOCKED_NOT_STANDARD_USER**; actual elevated/admin high-integrity 12288 |
| S08 staging quota | NOT RUN |
| S09 production hardening | NOT RUN |
| S10 real Electron/engine | NOT RUN |

## 4. 근거 및 금지된 우회

- Microsoft [MS-ERREF NTSTATUS](https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-erref/596a1078-e883-4972-9bbc-49e60bebca55): 0xC0000142는 DLL 초기화 실패, 모듈 식별은 이 코드만으로 불가능.
- Microsoft [DUMPBIN /IMPORTS](https://learn.microsoft.com/en-us/cpp/build/reference/imports-dumpbin): PE 직접/지연 import 목록 및 개별 import 조사. 전이적 loader 의존성 전체를 설명하지 않는다.
- Microsoft [AppContainer isolation](https://learn.microsoft.com/en-us/windows/win32/secauthz/appcontainer-isolation): 파일/네트워크/프로세스 격리 개념; 이 문서만으로 자체 제품의 실제 성공을 증명하지 않는다.
- Microsoft [Show Loader Snaps](https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/show-loader-snaps): registry/kernel/image setting을 변경하므로 이번 범위에서 사용하지 않는다; Process Monitor elevation 및 정책 완화도 제외.
- Microsoft [Win32 Q&A](https://learn.microsoft.com/en-us/answers/tags/224/windows-development-api-win32), [질문 품질 안내](https://learn.microsoft.com/en-us/answers/support/quality-question): 별도 확인/공개 승인 후 지원 질문 초안을 재사용할 수 있으나 전송·공개·유료 요청 없음, 답변 보장 없음.

## 5. 증거 위치

- Source-only `poc/desk22-win-loader-diag-01/windows-loader-diag.cpp`, `loader-entry-min.c`, `run-windows-loader-diag.ps1`. POC04 source를 실제 조회한 뒤 정책/launch helper를 재사용, 실제 실행 경로는 새 진단으로 제한하였다.
- `WINDOWS-LOADER-DIAG-QA.json`: 결과 상태 장부, raw actual run JSON은 별도 이름으로 변조 없이 보존한다.
- 엔진 launch/제품 통합/패키징 미실행. 신규 이진 파일 미배포. 원인 미확정 및 actual standard-user/engine parity 부재로 release gate는 HOLD.
