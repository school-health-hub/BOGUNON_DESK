# RELEASE-GATE-01 — beta.16 외부 연동·설치 안전성

검사일: 2026-12-02 (Asia/Seoul). 최종 판정: **CONDITIONAL / 공개 배포 승인 보류**.
제품 코드는 변경하지 않았다. 기존 자동 테스트·GUI 전체·패키징을 반복하지 않았다.

## 기준과 실행 환경

- QA 브랜치: `codex/windows-product-qa-01`
- 시작 HEAD: `dc13cd880f47869b93682c9c7f455f37c36f98f8`
- 제품 Source SHA: `1d2069bd7d5379e16b2c6305d06d95e5f049dae2`, beta.16 x64.
- Windows 설치/실행 controller: `24a9dd1885a1f938c3f6102835c6d9ae27c4caf2`.
- 실제 Windows Server 2022 GitHub-hosted runner. 원래 검증된 NSIS/Portable artifact를 다운로드하여 해시 검증 후 재사용.
- [설치·실행 run 46784898567](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46784898567): SUCCESS.
- 제품 빌드와 기존 cloud-gui job은 SKIPPED. 기존 Linux Cloud executor는 실패 상태이므로 파일 작업 대신 GitHub Git API를 사용했다. 로컬 학교 PC에 접속한 것이 아니다.

## A. 기존 GUI 증거 보존 — PASS (90일, 영구 보관 아님)

원본 artifact 15557654825 (run46782531333, 13PNG) 및 15557253000 (run46782907248, 4PNG)의 ZIP digest와 각 PNG SHA256SUMS를 확인했다.
17장은 두 run의 desktop 화면 두 장을 포함하며 17개 독립 기능을 의미하지 않는다.
원래 RESULT.json 두 개, SHA256SUMS 두 개와 PNG 17장만 allowlist로 복사하고 파일별 해시·크기를 새 PRESERVATION-MANIFEST.json에 기록했다.
프로필·DB·인증 파일·패키지·임의 로그는 복사하지 않았다. 텍스트 증거의 JWT/Google token/private-key 패턴도 검사했다. 이 패턴 검사는 모든 개인정보를 탐지한다는 보증이 아니다. 원본은 합성 QA 자료다.

[최종 보존 artifact 15558908156](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46784898567/artifacts/15558908156)

- 22 files: PNG17 + RESULT2 + SHA256SUMS2 + 보존 manifest1.
- 2,947,277 bytes; ZIP SHA-256: `6b9f14e10a258e5beff38e827b66a902efbacd46fbb80e15547804e82d662587`.
- 만료: **2027-03-02 10:09:17 KST**. 그 전에 승인된 장기 보관처로 내려받아야 한다.
- 최초 보존 사본15557534653도 유지했다(2,947,274bytes, ZIP SHA-256 `eea116bf23de68624ed5f8a6e53583083d630809adc24d3d90536494aa97dc29`). manifest의 보존 시각 때문에 ZIP 해시는 최종 사본과 다르다.
- 원래 GUI run46782531333은 업데이트 fixture 오류로 전체 결론 FAILURE였다. 온보딩/Palette/Dock/합성 Calendar PASS와 update-card 실패를 분리하고, run46782907248의 update-card PASS를 재사용했다. 원래 실패를 전체 PASS로 바꾸지 않았다.

## B. Google OAuth 실제 연동 — NOT RUN

실제 패키지 ASAR에는 `google-calendar-product-oauth.json`이 없다. 기존 빌드는 이 파일이 없어야 한다는 검사를 통과한 실행본이다.
현재 연결된 환경에 승인된 QA Google 계정·Calendar 접근 권한·release-owned Desktop OAuth 설정은 제공되지 않았다. 기존 사용자 프로필이나 비밀 저장소를 찾아 읽지 않았다. Google Cloud 콘솔의 게시 상태·테스트 사용자·scope 승인 상태는 NOT VERIFIED다.

현재 코드 계약:

- 빌드 시 `BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG`는 untracked 설정 파일의 **경로**다.
- 정확한 필드: `version:1`, `channel:"product"`, `clientId`, `clientSecret`. QA client와 제품 client는 별개.
- 검증된 필드만 ASAR 루트 `google-calendar-product-oauth.json`에 포함된다.
- 이미 만들어진 이 Portable/NSIS에 런타임 환경변수만 넣어 제품 설정을 공급하는 계약은 없다. 준비된 승인 설정을 포함하는 별도 패키징이 필요하다. 이번에는 재빌드하지 않았다.
- Desktop 앱에 배포되는 OAuth client 설정은 추출 가능하다. 서버 secret 또는 사용자 토큰을 넣는 경로가 아니다. 사용자 access/refresh token은 별도 암호화 vault 대상이다.
- Google Desktop 직접 OAuth이며 Supabase Google callback과 혼동하지 않는다.
- callback: **`http://127.0.0.1:<동적 포트>/`**. loopback만 bind하며 Host·GET·경로·state를 검사하고, PKCE S256·nonce·ID-token RS256/issuer/audience/expiry를 검증한다.
- 리스너 만료180초, 취소/완료 시 close/closeAllConnections, state 재사용 차단(정적 코드 확인).
- scopes: openid, email, calendar.calendarlist.readonly, calendar.events. Google 공개 배포/검증 필요 조건은 프로젝트 소유자가 확인해야 한다.
- 로그인·토큰 복원·조회·추가·수정·삭제·오프라인 복귀는 모두 **실서비스 NOT RUN**. 기존 Calendar 합성 GUI PASS로 대체하지 않는다.

사용자 준비: 기존 제품용 Desktop OAuth 설정을 승인된 비공개 경로로 공급하고, 허용된 QA Google 계정과 전용 테스트 Calendar의 읽기·쓰기·삭제 권한을 지정한다. 비밀값을 채팅/GitHub에 게시하지 않는다.

## C. 실제 업데이트 안전성 — PARTIAL

- 기존 NSIS 정확한 파일 해시: PASS.
- Windows 제품 `verifyWindowsUpdateSignature` 함수로 승인되지 않은 publisher 거부: PASS(negative 경로).
- 메모리상 한 byte 변조 시 SHA가 달라짐: PASS. 변조 파일은 저장·실행하지 않았다. 이는 실제 updater가 변조 다운로드를 거부한 E2E 증거는 아니다.
- 원래 설치/실행 JSON의 Authenticode `status:""` 필드는 판정 불가다. 프로세스 exit0만으로 실제 서명 조회 PASS라고 결론내리지 않으며 아래 별도 Windows 진단으로 보완한다.
- 별도 [서명 진단 run46785228496](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46785228496): SUCCESS. controller `d22934f4d45ed33251714f5b84cbfb818229d589`.
- 실제 Windows Authenticode 결과: **NotSigned**, signer 없음. 서명된 제품이라고 표시할 수 없다. 승인되지 않은 publisher 거부 negative 경로 PASS와 양성 publisher 인증 PASS는 다르다.
- [서명 증거 artifact15559193157](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46785228496/artifacts/15559193157): 642bytes, SHA-256 `0c3f17c68ffd46ad3258be680ecf087dc36dee70d0927e8ecd5f5c0a472fb59f`, 만료2027-03-02 10:11:41 KST.
- 이 진단은 설치/GUI를 재실행하지 않았다. Authenticode 양성 경로 및 SmartScreen 게시자 신뢰는 NOT RUN.
- `config/production-electron-update.json`은 beta GitHub release catalog + Ed25519 공개키를 사용한다.
- 공개 catalog READ-ONLY 확인 시 최신은 beta.15였고 beta.16 release/서명 manifest는 없다. 운영 피드/자산은 변경하지 않았다.
- schema2 서명 manifest 신뢰와 Windows Authenticode는 별개다. 현재 코드에서 schema2는 publisherSubject가 없으면 Authenticode를 필수 요구하지 않는다. 따라서 unsigned 상태만으로 서명 manifest 위반이나 임의 코드 실행을 확정하지 않는다.
- 실제 beta.16 manifest 서명 검증 → 다운로드 → 사용자 설치 동의/취소 → 미저장 작업 보호 → 설치 handoff는 **NOT RUN**.
- 기존 update-card 다운로드42%/취소 PASS는 Main in-memory fixture UI 결과이며 실제 파일/서명/설치가 아니다.
- 설치된 앱 실행 시에도 명시적 `PORTABLE_EXECUTABLE_FILE` eligibility guard로 updater를 비활성화해 운영 피드 자동 요청을 막았다. 이번 실행을 일반 NSIS updater 기본 동작 검증으로 표시하지 않는다.
- 실제 updater 검증에는 기존 release 소유자가 승인한 키로 서명한 candidate manifest/파일을 운영과 분리해 공급해야 한다. 새로운 공개 Release, 키 발급, 운영 피드 변경은 하지 않았다.

## D. NSIS 설치·실행·정상 종료 — PASS (격리 runner)

- 파일: `BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe`, 214,973,015 bytes.
- SHA-256: `7FE84F31DB4F94439B3A4CA6E76CB9B820AE6AA3163DD3B8B56BD6E89793CA7A`.
- 원본 Portable SHA: `8348A3162D764397165ED45C1AA3D985BF87D02336C21D1B4CCF71EBA0494C92`.
- 기존 BOGUNON 설치 registry entry가 없는 새 runner임을 먼저 확인했다. cleanup 옵션으로 기존 설치를 제거하지 않았다.
- NSIS `/S /D=<QA root>/installed`로 신규 설치, exit0.
- 설치 위치: `D:\\a\\_temp\\cloud-gui-46784898567-1\\installed`.
- 설치된 ASAR의 Source SHA 일치, dirty=false, Portable ASAR와 byte/hash 동일.
- 실제 설치된 EXE에서 온보딩 창을 렌더링하고 PNG 확보. 전체 기존 GUI 테스트는 반복하지 않았다.
- appData: QA root/installed-profile/app-data.
- userData: QA root/installed-profile/test-runs/38adf9ac-d0ef-4442-8f28-b0a0006fc1a9/user-data.
- sessionData: 위 userData/chromium. TEMP/TMP: QA root/temp.
- 모든 실제 경로가 QA root 내부임을 실행 중 검사했다.
- 정상 app.close: PASS; 설치 디렉터리 소속 잔여 프로세스 **0**.
- 운영 프로필·학교 PC·기존 EXE는 접근/변경하지 않았다. NSIS 대화형 동의창/SmartScreen/기존 설치본 upgrade/uninstall은 NOT RUN.

[결과·설치된 앱 PNG artifact15557139563](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46784898567/artifacts/15557139563)

- 145,334 bytes; ZIP SHA-256: `018373648bc37d7f4c9343b04eca18fc66a19760a871dc65de886fbfaf2e8ce3`.
- RELEASE-GATE-RESULT.json, RELEASE-GATE-SHA256SUMS.txt, nsis-installed-isolated-onboarding.png.
- 만료2027-03-02 10:09:17 KST.

## E. 학교 PC 현장 — NOT RUN

PID39536의 실행 경로·시작 시각·현재 존재 여부를 클라우드에서 확인할 수 없다.
Windows runner의 동일 숫자 PID는 해당 학교 PC 프로세스가 아니다. 종료 요청·강제 종료를 하지 않았다.
현장 접근 시 QA Portable임을 재식별한 뒤 정상 종료만 요청하고, RAM 부족이면 추가 GUI 실행을 하지 않는다.

## QA 지원 변경 및 보존

- 수정 파일: 기존 workflow, 신규 scripts/qa/release-gate-01.mjs, 이 보고서.
- 첫 run46784543469는 QA workflow의 문자열 placeholder 치환이 환경변수 이름까지 바꾼 오류로 설치 경로 확인에 실패했다. 제가 만든 QA 제어 오류이며 제품 결함이 아니다.
- 해당 치환을 수정하고 신규 설치 위치 식별을 제한된 runner 경로에서만 허용해 재검증했다. 실제 두 번째 run의 설치 위치는 지정한 QA root 내부다.
- 설치/실행 JSON의 빈 Authenticode 상태는 별도 진단으로 보완했다. 실패 run과 원래 JSON을 삭제하거나 PASS로 고쳐쓰지 않았다.
- 제품 코드·Main/Preload/IPC·DB·인증 정책·사용자 데이터·운영 설정 무변경.
- main/integration 변경·공개 Release·배포·Portable 교체 없음.
- GitHub checkout의 제품 무변경 diff 및 clean 검사는 PASS. 실패한 로컬 executor의 working tree/upstream/divergence는 확인할 수 없으므로 로컬0/0이라고 주장하지 않는다. 원격 QA 브랜치만 정상 fast-forward 업데이트했다.

## 다음 승인/외부 조건

1. 기존 Google 제품 Desktop OAuth 설정·게시/허용 사용자 상태 확인과 승인된 전용 QA 계정/Calendar 준비. 그 후 필요한 설정 포함 빌드와 실로그인·CRUD·복원·오프라인 시험.
2. 기존 release 키 소유자가 제공하는 승인된 서명 manifest/업데이트 candidate로 격리 실제 updater 동의·취소·미저장 작업 보호·handoff 검증. 공개 Release/운영 피드 변경은 별도 승인.
3. 학교 PC에서 PID39536을 재식별해 정상 종료. 현재 RAM 상황에서 추가 GUI QA는 금지 유지.

**beta.16 전체 외부 연동/배포 가능 판정은 아직 보류한다.** NSIS 격리 설치·실행은 통과했으나 실제 Google 연동과 실제 업데이트 설치 안전성은 완료되지 않았다.
