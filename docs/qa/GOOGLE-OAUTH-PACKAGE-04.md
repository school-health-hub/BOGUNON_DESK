# GOOGLE-OAUTH-PACKAGE-04

검사일: 2026-12-02 (Asia/Seoul)

## 최종 판정

**패키징 PASS. 제품 OAuth 설정이 포함된 새 NSIS·Portable 후보를 생성하고 암호화 artifact 보존을 완료했다.**

새 실행본에서의 실제 Google OAuth·Calendar CRUD·재실행 복원·오프라인 검증은 **NOT RUN**이다. 이번 결과는 공개 Release/운영 설치/실서비스 승인과 별개다.

## 기준 및 실행

- 저장소/브랜치: school-health-hub/BOGUNON_DESK / codex/google-oauth-product-final-01.
- 시작 원격 HEAD: c13ae36e4ae04a4172ccb0a3bf3a2c08c55bafbb.
- 고정 제품 Source SHA: **1d2069bd7d5379e16b2c6305d06d95e5f049dae2**.
- 실행 QA controller SHA: **31266030f0f1d00c00460cf29bffc05c2fff8606**.
- [Windows Actions run46790952665 / attempt2](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46790952665/attempts/2).
- 실제 Windows package job: 143169809721.
- 기존 실패 google-oauth-package job만 GitHub rerun API로 재개했다. 실행을 위한 빈 commit·workflow 변경·새 브랜치를 만들지 않았다.
- 기존 자동/GUI QA·Google Cloud 설정·실제 Google 인증 초기 작업은 반복하지 않았다.
- Cloud 컨테이너는 사용할 수 없었으나 패키징은 별도 GitHub Windows2022 러너에서 수행했다. 학교 PC 빌드는 하지 않았다.

## Secret 및 제품 설정 검증

| 검사 | 결과 |
| --- | --- |
| 기존 Desktop JSON 형식 및 허용 필드 | PASS |
| 기존 GC-09 Client ID의 UTF-8 SHA-256과 참조 지문 일치 | PASS |
| 제품 OAuth 설정 파서 | PASS |
| 비공개 임시 파일 변환 | PASS |
| 산출물 암호화 암호 입력 조건 | PASS |

2026-12-02 11:33:35 KST에 실제 Windows 로그의 `Approved Desktop format, GC-09 identity binding and product parser: PASS (values withheld)`를 확인했다.

원문 JSON·Client ID·clientSecret·Client ID 참조 지문·암호를 로그/보고서/Git에 기록하지 않았다.
승인 설정은 RUNNER_TEMP/google-product-46790952665/private/google-calendar-product-oauth.json으로 변환했고 BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG에는 경로만 공급했다.
기존 다운로드 JSON을 제품의 정확한 네 필드(version/channel/clientId/clientSecret)로 변환했다.
과거 실패 run의 CLIENT_FINGERPRINT_MISMATCH 증거를 삭제하거나 PASS로 고쳐쓰지 않는다. 이번 attempt2에서 재검증한 결과를 별도로 기록한다.

## Windows 제품 패키징

| 단계 | 결과 |
| --- | --- |
| Windows runner 용량 검사 | PASS |
| 고정 Source checkout 및 clean 검사 | PASS |
| 기존 lockfile 설치 | PASS |
| native CLI5개 빌드 | PASS |
| Electron 타입/Renderer production build 및 OCR 자원 준비 | PASS (기존 build 명령) |
| NSIS·Portable 패키징 | PASS |
| 실제 공통 ASAR에 제품 설정1개 포함 | PASS |
| ASAR 설정과 승인된 비공개 입력 일치 | PASS |
| QA용 OAuth 설정 제외 | PASS |
| ASAR Source SHA 일치 및 dirty=false, beta.16 | PASS |
| AES-256-GCM 암호화·메모리 복호화 일치 | PASS |
| 암호화 artifact 업로드 | PASS |

전체 workflow attempt2와 package job 모두 SUCCESS. 실제 제품 빌드/패키징은 이번 재개에서 1회 수행했다. 과거 입력 단계 실패는 빌드 횟수에 포함하지 않는다. 실패한 package job만 재실행했고, 별도 전체 테스트·GUI job은 실행하지 않았다. 기존 4 PASS 경계 테스트는 동일 지원 코드의 이전 증거를 재사용한다.

실제 검사한 ASAR는 electron-builder가 생성한 win-unpacked/resources/app.asar다.
ASAR의 제품 OAuth 설정이 승인 입력과 일치하고 QA용 google-calendar-oauth.json은 제외되는지 확인한다.
NSIS/Portable은 이 공통 payload에서 생성하며, 기존 설치본 ASAR를 사후 수정하지 않는다.
두 EXE 내부 payload를 다시 추출하는 독립 검사와 새 EXE의 실제 설치/GUI/Google OAuth는 이번 패키징 검사와 구분한다.

## 새 후보 파일

| 후보 | 파일명 | 바이트 | SHA-256 |
| --- | --- | ---: | --- |
| Portable | `BOGUNON-DESK-2.0.0-beta.16-win-x64.exe` | 196,067,068 | `7E619C76350BC2E6345AE5406E1303EFFA389C9184F09B99C9C58F32566CF025` |
| NSIS | `BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe` | 214,972,617 | `DFF5C8BCBAC2D8AA593D2EC8FB084613E000656C1C4A013C5A81C17916E50DCA` |

과거 후보 해시를 재사용하지 않았다. 제품 Source SHA가 같아도 설정이 추가되어 새 패키지 바이트와 SHA-256은 별도로 기록한다.

## 암호화 보존

[암호화 후보 artifact15565121432](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46790952665/artifacts/15565121432)

- 이름: `google-oauth-product-private-46790952665`.
- ZIP 크기: 411,215,353 bytes.
- **artifact ZIP** SHA-256: `13f32077510ec98f2b52b26976589163e1d76eb8af784fdd2d29a057817efb52`.
- 생성: 2026-12-02 11:53:36 KST.
- 만료: **2026-12-16 11:53:23 KST**. 장기 보관하려면 만료 전에 암호문을 승인된 보관처로 내려받아야 한다.
- 실제 업로드 5개 파일: `candidates.zip.bogc`, `PRODUCT-CONFIG-RESULT.json`, `CANDIDATES.json`, `SHA256SUMS.txt`, `ENCRYPTED-SHA256SUMS.txt`.
- `.bogc` 암호문 자체 해시는 내부 `ENCRYPTED-SHA256SUMS.txt`에 있고, 위 ZIP digest 및 각 EXE 해시와는 서로 다른 대상이다.
- 2026-12-02 11:53:22 KST에 실제 후보 ZIP의 AES-256-GCM 암호화 및 메모리 복호화 roundtrip PASS 확인.

공개 저장소 Actions artifact를 비공개 평문 보관처라고 가정하지 않는다.
원문 설정·평문 EXE/ZIP·Google 토큰·DPAPI Vault는 artifact에 올리지 않는다.
기존 AES-256-GCM 방식으로 두 EXE의 ZIP을 암호화하고 동일 암호로 메모리 복호화 roundtrip을 확인한 뒤 암호문과 비식별 요약만 export한다.
포맷/복호화 도구는 기존 scripts/qa/google-oauth-product-final-01.mjs를 사용한다. 암호는 사용자의 별도 보관값을 사용하며 파일/로그에 포함하지 않는다.

## 보안 및 보호

완료 job 로그에서 실제 Google client ID 형식, Google client-secret/token 형식, private-key PEM 패턴이 검출되지 않았다. 실제 값을 조회해 비교하거나 값을 보고서에 넣지 않았다. 이 패턴 검사는 모든 종류의 비밀정보 탐지를 보증하는 것은 아니다.

업로드 경로는 export 디렉터리로 한정했고, 로그의 업로드 파일 수5개와 workflow allowlist를 대조했다. 비공개 입력 디렉터리와 평문 패키지 디렉터리는 업로드 대상이 아니다.

실제 Google Auth/API 호출·Calendar 데이터 변경·계정 생성·Google Cloud 설정 변경은 수행하지 않았다.

제품 Main/Preload/Renderer·GC-09 월간 위젯·소형 패널·Dock·업데이트 UX·Vault·PKCE/state/nonce·저장 구조를 변경하지 않았다.
Google Cloud 프로젝트·Desktop client·QA 계정·전용 Calendar를 새로 만들거나 기존 설정을 변경하지 않았다.
실제 사용자 Calendar 요청·수정, main/integration 병합, 공개 Release, 운영 설치본 교체 없음.
Windows Authenticode 및 Ed25519 업데이트/배포 검증은 별도이며 이번 OAuth 패키징 성공으로 PASS 승격하지 않는다.

## 기존 QA Google Calendar를 새 후보에서 검증할 후속 순서

1. 암호화 artifact와 체크섬을 보존하고, 사용자 승인된 별도 Windows QA 환경에서 비공개 새 폴더로 복호화한다. 암호는 비노출 입력으로 공급하고 ZIP/EXE 해시를 보고서와 대조한다.
2. 기존 Portable을 덮어쓰지 않고 새 후보를 사용한다. NSIS는 기존 운영 설치본이 없는 격리 VM/QA 환경에서만 설치한다.
3. QA 전용 appData/userData/sessionData/TEMP가 기존 실사용 프로필과 분리됐는지 확인한 뒤 실행한다. 학교 PC RAM이 부족하면 GUI 실행을 강행하지 않는다.
4. 기존 QA Google 계정과 기존 전용 Calendar를 그대로 사용한다. 사용자가 Google 공식 브라우저에서 직접 인증/MFA/동의하며 비밀번호·토큰·DPAPI 파일을 업로드하지 않는다.
5. 새 실행본에서 목록/기존 Calendar 조회 → 합성 일정 생성/수정/삭제 → 정상 종료·재실행 복원 → 오프라인 캐시 조회 → 온라인 복귀 후 동기화를 확인한다.
6. GC-09의 실제 OAuth 성공은 역사 증거로 재사용하되, 새 실행본에서 수행하지 않은 항목은 **NOT RUN**으로 유지한다. 공개 사용자/운영 배포 준비 완료라고 선언하지 않는다.

## 원격 보존

실행 중 원격 브랜치는 시작 HEAD c13ae36e4ae04a4172ccb0a3bf3a2c08c55bafbb를 유지했다. 이번 후속 변경은 이 보고서 한 파일이며 정상 fast-forward commit으로 보존한다. 보고서 commit은 Actions 입력/빌드 controller commit과 구분한다.

Cloud 로컬 executor는 실패 상태여서 로컬 작업 트리/upstream 0/0을 확인했다고 주장하지 않는다. GitHub 원격 HEAD와 제출 commit 일치 및 보고서 readback을 별도로 확인한다.
