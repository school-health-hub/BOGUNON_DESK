# GOOGLE-OAUTH-RUNTIME-QA-01

검사일: 2026-12-02 (Asia/Seoul)
**최종 판정: CONDITIONAL. 복호화·두 후보 무결성·실제 내장 ASAR·격리 Windows 런타임 시작은 PASS. 사용자 직접 Google 인증 및 Calendar 실연동은 NOT RUN.**

## 1. 기준과 실제 실행

- Repository/branch: school-health-hub/BOGUNON_DESK / codex/google-oauth-product-final-01.
- 시작 보고서 HEAD: ed67fbdafb49518b09386fa3a9ed2111b4c5675c.
- 제품 Source SHA: **1d2069bd7d5379e16b2c6305d06d95e5f049dae2**.
- 이번 QA controller: **7f52885224c8e042f03ed01435c7e7814a4e29a0**.
- [Windows runtime QA run46799667683](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46799667683): **SUCCESS**.
- 실제 Windows2022 runner, job143182562555.
- 기존 windows-product-qa-01.yml의 전용 runtime 경로를 사용했다. 제품 build/package·기존 자동/GUI QA job은 전부 SKIPPED.
- 제품 소스 수정·재빌드·재패키징·Google Cloud 설정 변경 없음.
- 기존 복호화 도구 scripts/qa/google-oauth-product-final-01.mjs를 그대로 사용했다. 암호는 승인된 기존 Actions secret에서 복호화 step에만 공급했다. 모델/채팅에는 전달하지 않았다.

## 2. 원본 암호화 Artifact와 보존 — PASS

[원본 artifact15565121432](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46790952665/artifacts/15565121432)

- 실제 존재/미만료 확인.
- 크기411,215,353 bytes.
- 원본 artifact ZIP SHA-256: **13f32077510ec98f2b52b26976589163e1d76eb8af784fdd2d29a057817efb52**.
- 원본 만료: **2026-12-16 11:53:23 KST**.
- Windows에서 실제 다운로드한 ZIP의 해시를 위 값과 대조한 후 보존/복호화했다.

[90일 암호문 보존 사본15565247801](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46799667683/artifacts/15565247801)

- 이름 google-oauth-runtime-preserved-46799667683.
- 크기411,216,078 bytes.
- 새 보존 artifact ZIP SHA-256: **3e164c2e64b1e61f49e32fd249383e1c10d8555acaf8d23be7a44e430fa4d24f**.
- 만료: **2027-03-02 12:03:08 KST**.
- 내용: original-encrypted-artifact.zip과 PRESERVATION.json. 내부 원본 ZIP은 원래13f320... 해시와 byte 그대로다. 새 외부 ZIP 해시와 혼동하지 않는다.
- 평문 EXE/설정/프로필/토큰/Vault를 넣지 않았다. 암호문만 기존 승인된 Actions 보존 경로로 복사했다.
- 이는 **영구 장기 보관소가 아닌 90일 임시 연장**이다. 별도의 승인된 영구 보관 위치는 제공되지 않았다. 사용자는 만료 전에 암호문과 체크섬을 기존 비공개 장기 보관처에 저장하고, 암호는 분리 보관해야 한다. Drive 등 다른 저장소에 임의 업로드하지 않았다.

## 3. 실제 복호화와 두 EXE 재검증 — PASS

원본 ZIP → candidates.zip.bogc의 ENCRYPTED-SHA256SUMS 확인 → 기존 AES-256-GCM 도구로 인증된 복호화 → 새 비공개 후보 디렉터리 추출 순서로 수행했다.
암호가 틀리거나 인증 tag/파일 해시가 다르면 실행을 차단하는 기존 계약을 유지했다.
복호화한 ZIP에는 정확히 두 후보가 있었고 기존 기록과 크기·SHA-256이 각각 일치했다.

| 후보 | 바이트 | SHA-256 |
| --- | ---: | --- |
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196,067,068 | 7E619C76350BC2E6345AE5406E1303EFFA389C9184F09B99C9C58F32566CF025 |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214,972,617 | DFF5C8BCBAC2D8AA593D2EC8FB084613E000656C1C4A013C5A81C17916E50DCA |

이번에는 재생성된 win-unpacked 파일이 아니라 **두 실제 EXE 각각에서 내장 payload와 app.asar를 직접 추출**했다.

- Portable/NSIS 모두 제품 OAuth 설정1개 포함: PASS.
- QA용 google-calendar-oauth.json 제외: PASS.
- 제품 설정 schema version1 / channel product / clientId / clientSecret: PASS, 값 비노출.
- 각 실제 ASAR의 Source SHA 일치 및 dirty=false: PASS.
- 두 실제 내장 ASAR byte/hash 동일: PASS.
- ASAR SHA-256: **cd77739d8a35e845279212a9ae8aa7c14bf2b4eb8cc41eb0eaaf848fe2650c21**.
- 이전 패키지의 제품 설정 없음은 RELEASE-GATE-01의 과거 검사 근거를 재사용했다. 옛 패키지를 다시 실행하거나 이전 PASS 검사를 반복하지 않았다.
- NSIS 설치는 반복하지 않았다. NSIS의 실행/설치 GUI를 이번 PASS로 표시하지 않는다.

## 4. 실제 Windows 격리 런타임 — PASS (인증 전 시작 범위)

새 Portable payload의 **원본 packaged Electron EXE**를 실제 Windows에서 실행했다.
Portable 외부 self-extractor wrapper 자체는 실행하지 않았으므로 wrapper 실행은 NOT RUN이다.
Playwright Electron은 창 제어에만 사용했고 Google IPC·Auth·응답·서비스를 Mock/교체하지 않았다.

원본 Preload의 window.electronGoogleCalendar.status()를 실제 Main에 호출한 결과:

- phase: **disconnected**
- reason: **null**
- hasAccount: **false**

따라서 제품 설정이 없는 unavailable/config 상태가 아니라, **제품 설정과 보안 저장소를 읽을 수 있는 미로그인 상태**임을 확인했다.
이는 Google 서버가 실제 계정 인증을 완료했다는 뜻이 아니다. 로그인 connect/refresh/Calendar read/write는 호출하지 않았다.

실행 중 확인한 경로:

- QA root: D:\a\_temp\google-runtime-46799667683
- appData: QA root/profile/app-data
- userData: QA root/profile/test-runs/22f69069-e39c-4214-9e9f-e7e261331bef/user-data
- sessionData: 위 userData/chromium
- TEMP/TMP: QA root/temp

네 실제 경로가 모두 전용 QA root 내부인 것을 Main app.getPath로 검증한 후 시작 화면을 캡처했다.
기존 사용자 프로필/Finance/인증 저장소를 열지 않았다. 자식 환경은 allowlist로 만들고 복호화 암호·GitHub token을 앱에 전달하지 않았다.
Portable eligibility guard로 자동 운영 업데이트를 비활성화했다.
정상 app.close: **PASS**. 해당 QA payload 경로 소속 잔여 프로세스: **0**. 다른 프로세스를 종료하지 않았다.

## 5. 증거

[Windows runtime evidence15566295703](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46799667683/artifacts/15566295703)

- 145,600 bytes.
- ZIP SHA-256: **d2e1b38a359aec0bb365d8ab025ae0fd0a45b83ad623464fde7d088a0cef6362**.
- 만료:2027-03-02 12:03:08 KST.
- CANDIDATE-VERIFY.json, RUNTIME-RESULT.json, RUNTIME-SHA256SUMS.txt, new-package-isolated-start.png.
- 실제 payload/격리 시작 경계11개 PASS. 기존 GUI 전체/외부 서비스 검사 숫자로 합산하지 않는다.
- 완료 로그의 Google client ID/secret/token/private-key 패턴 검사에서는 값 노출이 발견되지 않았다. 이 패턴 검사는 모든 비밀정보 탐지를 보증하는 것이 아니다.
- 업로드는 암호문 보존 폴더와 비식별 evidence 폴더로 한정했다. private 복호화 디렉터리는 업로드하지 않았다. 평문/프로필은 ephemeral runner에만 있었다.

## 6. 실제 인증 환경 및 미완료 원인

| 항목 | 상태 | 이유 |
| --- | --- | --- |
| 실제 Windows 실행 환경 | PASS | GitHub-hosted Windows runner에서 실제 Electron 실행 |
| 새 패키지 제품 설정 사용 가능 | PASS | 실제 IPC status disconnected/reason=null |
| 사람이 직접 조작할 Google 브라우저 연결 | 사용 불가 | 현재 도구에 이 runner의 사용자 대화형 브라우저/원격 데스크톱 전달 채널 없음 |
| 실제 Google 로그인/MFA/동의 | NOT RUN | 사용자가 직접 수행해야 하며 계정/토큰 주입 우회 금지 |
| 기존 전용 Calendar/QA 일정 조회 | NOT RUN | 미로그인 |
| 합성 일정1건 생성/수정/삭제 | NOT RUN | 미로그인 |
| 종료·재실행 후 인증 세션 복원 | NOT RUN | 이번 격리 프로필에 인증 세션 없음 |
| 오프라인 캐시/온라인 복귀 | NOT RUN | 실제 Calendar 캐시 없음 |
| 학교 PC PID39536 재식별/정상 종료 | NOT RUN | 학교 PC 연결 도구 없음 |

현재 발견된 제품 결함은 없다. 이 결과는 결함이 없다는 전체 보증이 아니며, 미시도 인증 실패 원인을 추측하지 않는다.
남은 것은 추가 Google Cloud 설정 승인이 아니라 **사용자의 실제 브라우저 조작이 가능한 승인 Windows 환경**이다.
기존 승인 범위는 유지되지만, Google 비밀번호/MFA/token/Vault를 자동화에 넘겨 대체하지 않는다.
Cloud 실행 환경 상태는 starting/비밀 바인딩 없음으로 보고됐고 실제 Windows 사용자 인증 채널은 제공되지 않았다. 컨테이너 재시작을 임의 요구하지 않았다.

## 7. 현장에서 사용자가 직접 할 정확한 순서

### 7.1 기존 QA 프로세스·자원 확인 (1회)

학교 PC에서 실행할 때만 현재 PID를 읽기 전용으로 확인한다.

~~~powershell
Get-CimInstance Win32_Process -Filter 'ProcessId=39536' |
  Select-Object ProcessId, Name, ExecutablePath, CreationDate
~~~

경로·시작 시각을 기존 QA 기록과 대조해 **동일 QA Portable**이라고 확인된 경우에만 앱의 정상 종료 명령을 사용한다.
PID가 없거나 다른 프로그램/새 실행이면 건드리지 않는다. 창 닫기가 트레이 숨김으로 끝났다면 종료 성공으로 간주하지 않는다.
확인할 수 없거나 정상 종료되지 않으면 해당 상태만 남기고 강제 종료하지 않는다. runner의 같은 숫자 PID를 학교 프로세스로 취급하지 않는다.

Guardian의 새 desktop 앱 기준은 available RAM0.75GiB, 새 Playwright 자동화는1.5GiB다. 기존 정상 실행 앱의 수동 QA와 구분한다.
최근0.477~0.586GiB 상태에서는 새 앱을 실행하지 않는다. 지속0.5GiB 미만/응답 불안정이면 해당 작업을 중단한다.
측정만 반복하지 않고, 여유 있는 기존 승인 Windows PC를 사용한다. 이 암호화 번들 복호화 도구는 파일 전체를 메모리에서 처리하므로 메모리 부족 학교 PC에서 복호화를 강행하지 않는다.
학교 PC의 OS 설정·다른 프로그램을 바꾸지 않는다.

### 7.2 내려받기·복호화·해시 대조

1. 원본 artifact 또는 위 보존 사본을 기존 승인 비공개 F: 위치에 다운로드한다. 보존 사본이면 외부 ZIP을 풀어 original-encrypted-artifact.zip을 얻고 그 파일의 SHA-256이13f320...과 일치하는지 확인한다.
2. 원본 artifact ZIP을 풀어 candidates.zip.bogc와 체크섬을 얻는다. 기존 source/QA checkout의 복호화 도구를 사용한다. 새 패키징/npm 설치는 하지 않는다.
3. 기존 암호를 사용자 암호 관리자에서 직접 입력하고 같은 이름의 기존 파일을 덮어쓰지 않는 새 private ZIP으로 복호화한다. 암호를 명령줄/history에 쓰지 않는다.

아래는 기존 Node가 있는 승인 PC에서의 비노출 입력 예시다. 경로 변수는 승인된 비공개 위치를 사용한다.

~~~powershell
$secure = Read-Host '기존 artifact 암호' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $env:BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE =
    [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  node scripts/qa/google-oauth-product-final-01.mjs decrypt $encryptedFile $newPrivateZip
  if ($LASTEXITCODE -ne 0) { throw '복호화 실패: 실행하지 마세요.' }
} finally {
  Remove-Item Env:BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
}
~~~

4. 새 ZIP을 별도 private 디렉터리에 풀고 Get-FileHash -Algorithm SHA256로 위 EXE 해시를 대조한다. 일치하지 않으면 실행하지 않는다.
5. 기존 설치본 교체를 피하기 위해 **새 Portable 한 개**를 우선 사용한다. NSIS는 기존 설치본이 없는 별도 격리 Windows 환경에서만 설치한다.

### 7.3 단일 QA 프로필로 실행

전용 PowerShell 창에서만 환경을 설정하며 시스템 환경변수는 수정하지 않는다.
승인 F: QA root/파일 경로를 사용한다. $qa와 $runId는 최초 한 번 정하고 기록하며, 재실행 복원 검증에서 **같은 값**을 유지한다.
매 실행마다 새 GUID를 만들면 다른 userData가 되어 세션 복원 검증이 성립하지 않는다.

~~~powershell
$runId = ([guid]::NewGuid()).ToString() # 최초 한 번 생성, 재실행 시 기록한 값 재사용
# $qa: 승인된 F: 신규 QA root / $portable: 해시 확인한 신규 Portable 전체 경로
New-Item -ItemType Directory -Force -Path "$qa\profile","$qa\appdata","$qa\localappdata","$qa\temp" | Out-Null
$env:RUNNER_TEMP = $qa
$env:ELECTRON_P0_QA_PROFILE = '1'
$env:ELECTRON_P0_QA_ROOT = "$qa\profile"
$env:ELECTRON_P0_TEST_RUN = $runId
$env:APPDATA = "$qa\appdata"
$env:LOCALAPPDATA = "$qa\localappdata"
$env:TEMP = "$qa\temp"
$env:TMP = "$qa\temp"
Start-Process -FilePath $portable
~~~

F: QA 영역에 test-runs/<runId>/user-data가 생성됐는지 **경로만** 확인한다. 토큰/Vault 파일을 열거나 복사하지 않는다.
프로필 오류·기본 실사용 프로필 혼용이 의심되면 Google 인증 전에 중단한다. 기존 데이터 자동 이전은 하지 않는다.

### 7.4 실제 기존 계정/Calendar 검증

| 순서 | 사용자 직접 동작 | 확인 기준 |
| --- | --- | --- |
| 1 | 앱 설정의 Google Calendar → Google 계정 연결 | 설정 미준비 오류 없이 기본 브라우저 Google 인증 화면 |
| 2 | 기존 GC-09 QA 계정으로 직접 로그인/MFA/권한 동의 | 앱에서 연결됨 표시. 비밀번호/코드/token을 Codex에 전달하지 않음 |
| 3 | 기존 QA 전용 Calendar만 선택하고 기존 QA 일정 조회 | Calendar 목록과 월간 위젯/날짜별 소형 패널의 기존 일정 일치 |
| 4 | 지정 QA Calendar에 반복·참석자 없는 합성 일정1건 생성 | 제목에 GOOGLE-OAUTH-RUNTIME-QA-01 + 고유 구분자, 저장 후 앱/기존 Calendar 웹에서 확인 |
| 5 | 방금 만든 합성 일정 제목/시각 수정 → Google 일정 저장 | 다시 조회해 서버 반영 확인. 다른 Calendar로 이동하지 않음 |
| 6 | 그 합성 일정만 Google 일정 삭제 → 확인 | 앱/웹 재조회에서 삭제 확인. 원래 있던 QA 일정은 삭제하지 않음 |
| 7 | 앱 종료 명령으로 정상 종료 | 창 숨김과 구분, 해당 QA 실행 프로세스 잔여 여부 확인 |
| 8 | 같은 $qa/$runId/환경에서 재실행 | 기존 계정 복원. Calendar 조회가 되는지 확인 |
| 9 | 승인된 환경에서 외부 API 연결을 잠시 끊고 재조회 | 캐시의 읽기 전용/오프라인 안내, 저장 성공 오표시 없음. 학교 PC 네트워크/방화벽 전역 설정을 임의 변경하지 않음 |
| 10 | 온라인 복귀 후 새로고침 | 기존 QA Calendar 서버 조회·캐시 갱신, 다른 Calendar 변경 없음 |

오프라인 전환이 학교 업무나 시스템 설정을 건드려야만 가능하면 그 항목만 NOT RUN 유지한다.
화면 증거에는 계정 이메일·일정 개인정보를 가리고 상태/합성 제목만 남긴다. Vault/토큰/프로필 DB를 제출하지 않는다.
보고는 로그인·조회·생성·수정·삭제·복원·offline/online 각각 PASS/FAIL/NOT RUN으로 분리한다.

## 8. Git 및 완료 범위

- 새 QA 지원 파일: scripts/qa/google-oauth-runtime-qa-01.mjs.
- 기존 workflow에 runtime-only 실행 경로와 90일 암호문 보존 경로 추가.
- 이 보고서: docs/qa/GOOGLE-OAUTH-RUNTIME-QA-01.md.
- Main/Preload/제품·업무 데이터·저장 구조·OAuth 정책은 수정하지 않았다. 이번 코드 변경은 QA 지원 범위다.
- 기존 패키징/자동/GUI PASS를 재실행하지 않았고, 새 후보의 복호화·실제 payload·실제 설정 시작 경계만 검증했다.
- main/integration 병합·공개 Release·운영 설치본 교체·Google 일정 변경 없음.
- 최종 보고서 commit은 실행 controller SHA와 별개다. 원격 HEAD 일치와 보고서 readback을 확인해 보존한다. 로컬 executor가 없으므로 로컬 working tree/upstream 0/0은 주장하지 않는다.
