# WORK-FOLDER-LIVE-QA-02 — 학교 PC 로컬 Codex 실행 지시문

이 문서는 사용자에게 명령 실행을 맡기기 위한 안내서가 아니다. 학교 PC에 연결된 로컬 Codex가 아래 작업을 직접 수행하고 결과만 보고한다. Cloud 세션에서 이 에이전트를 호출하거나 실행한 것은 아니다.

## 이어받을 상태

- 브랜치 codex/work-folder-registration-ux. 제품 Source 0d3082963fa3914cfc605220a832f189cab0fbf4.
- 준비 폴더: F:\\BOGUNON_OAUTH_QA_PRIVATE\\work-folder-live-02.
- Portable: BOGUNON-DESK-2.0.0-beta.16-win-x64.exe, 승인 SHA-256 1E98121F93670DE4806DD29B05DC76C74E82DB32F834B8E980E7DDE8EDD7EC0B.
- 실제 411MB 번들 2-pass GCM 인증·복호화와 Portable 해시 비교는 사용자 제공 출력으로 완료됐다. 다운로드/복호화/빌드를 반복하지 않는다. 실행 직전 파일 무결성 확인만 수행한다.
- 기존 QA 앱 정상 종료 후 이름 기반 조회 0개까지 확인됨. 마지막 RAM 2.16GiB. 현재 시작 전 상태는 로컬 Codex가 읽기 전용 확인한다.
- 기존 QA 사용자·root·TEST_RUN·DPAPI Vault는 유지한다. work-folder-live-02는 후보 파일 디렉터리이며 기존 QA 프로필이라고 가정하지 않는다.

## 실행 방법·프로필 식별

1. 적용되는 AGENTS.md와 scripts/BUILD-STORAGE.md를 읽는다. 새 단일 수동 앱 최소 RAM0.75GiB와 실제 응답성/commit/디스크 상태를 확인한다. 자동 GUI 기준4GiB를 적용하지 않는다. 불안정·지속 RAM0.5GiB 미만이면 해당 실행만 중지한다. C: 대용량 작업 금지.
2. 로컬 기존 실행 스크립트/바로가기/QA 실행 메타데이터에서 실제 launch 계약을 읽기 전용 확인한다. 사용자에게 PowerShell을 실행시키지 않는다. 암호·토큰·Vault/사용자 데이터 내용을 로그나 채팅으로 출력하지 않는다.
3. 제품 main.mts/qa-profile.ts의 정확한 변수는 ELECTRON_P0_QA_PROFILE=1, ELECTRON_P0_QA_ROOT, ELECTRON_P0_TEST_RUN이다. runId는 기존 UUID를 그대로 사용한다. RUNNER_TEMP 또는 TEMP 기반 tmpdir와 QA root의 상하위 관계도 기존 실행과 같아야 한다.
4. QA 실제 userData는 root/test-runs/runId/user-data, appData는 root/app-data, sessionData는 userData/chromium이다. 실제 기존 프로필과 일치함을 확인한다. QA root 정규 경로/reparse 여부와 기본 운영 프로필 중첩 거부도 검증한다. APPDATA만 바꾸거나 새 TEST_RUN을 생성해서 복원 성공을 주장하지 않는다.
5. 기존 launch 계약을 확정하지 못하면 실행하지 말고 그 항목만 LOCAL QA REQUIRED 사유로 남긴다. 프로필 전체 탐색/복사/초기화, Vault 복호화, 임의 토큰 조회는 금지한다.
6. 실행 중 앱이 있다면 경로·시작시각·부모/자식 관계로 본 QA 앱임을 식별하고 저장 상태 보호 후 정상 완전 종료한다. 다른 사용자 앱 강제 종료 금지.
7. 확인된 기존 launch 환경으로 승인 Portable 한 개만 실행한다. 환경 변경은 자식 프로세스에만 적용하고 시스템/사용자 영구 환경설정은 변경하지 않는다. 정상 시작과 실제 민감 저장 경로 격리를 확인한다. NSIS 설치·빌드·Playwright 금지.

## 실제 GUI — 로컬 Codex가 직접 수행

- 기존 등록이0개라면 Dock 업무 폴더 → 관리창. 기존 목록을 삭제해 0개를 만들지 않는다. 기존 목록이 있으면 이 사례만 미실행으로 남긴다.
- 기존 자료가 없는 고유 합성 F: 폴더 한 개만 준비해 실제 Windows picker로 선택·등록한다. 기존 항목은 수정하지 않는다.
- 목록 반영과 Dock 이름, Dock에서 실제 Windows Explorer의 정확한 합성 폴더 열림을 확인한다.
- 설정 → 업무 폴더 → 관리 진입, 900×680 버튼/목록/모달 잘림·겹침·스크롤을 확인한다.
- 정상 종료 후 동일 사용자/root/TEST_RUN으로 재실행하여 이번 합성 항목 보존을 확인한다.
- 이번 합성 항목만 등록 해제한다. 확인창 취소 시 유지, 승인 시 목록 제거, 실제 디스크 폴더는 보존됨을 확인한다. 폴더·파일 삭제 금지.
- 정상 완전 종료 후 경로·시작시각·소유 프로세스 트리로 잔여0개를 별도 확인한다.
- 실제 GUI 접근 도구가 없으면 수행한 것으로 기록하지 않는다. 사용자에게 명령을 나열하지 말고 LOCAL QA REQUIRED로 남긴다.
- BOGUNON/Google CRUD·로그인·공문 전체 검증을 반복하지 않는다. 사용자가 직접 해야 하는 것은 필요한 계정 로그인/보안 암호 입력/최종 육안 확인뿐이다.

## 서명 확인 — 읽기 전용

승인 게시자 기준/기존 키 담당자가 확인된 범위에서만 코드서명 EKU 인증서의 유효기간·개인키 존재·사용권한을 점검한다. 인증서 존재는 승인된 인증서라는 뜻이 아니다. 개인키/PFX/암호/DPAPI 서명키를 내보내거나 열람·업로드하지 않는다. 키나 인증서를 새로 만들지 않고 인증서 신뢰/루트/권한을 변경하지 않는다. 승인이 없으면 실제 서명·구매·설치·업데이트 시험은 BLOCKED로 남긴다. 기존 업데이트 Ed25519 키는 Authenticode를 대체하지 않는다.

## 결과 보존

WORK-FOLDER-LIVE-QA-02.md에 실제 수행 결과와 비식별 화면 증거를 연결한다. 계정명·개인 경로·토큰·Vault·DB·원문을 공개 증거에 포함하지 않는다. 원격 HEAD를 확인해 기존 변경을 보호하고 같은 기능 브랜치에 일반 commit/push한다. 제품 수정, main/integration 병합, 공개 Release, 설치본 교체는 수행하지 않는다.

보고 구분은 CLOUD DONE / LOCAL QA REQUIRED / BLOCKED만 사용한다. 실제 수행 성공/실패와 증거는 해당 구분 안에 명시하고 미실행을 성공으로 승격하지 않는다.
