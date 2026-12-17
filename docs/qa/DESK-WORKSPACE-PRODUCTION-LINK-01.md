# SCHOOL WORKSPACE — Production 연결 후보 및 Windows 패키징

## 현재 판정 — 2026-12-11 KST

**CLOUD DONE:** 지정 Source의 Windows x64 Portable·NSIS 후보 생성, 실제 내장 ASAR/리소스 검증, 암호화 Artifact 보존 완료.
**LOCAL QA REQUIRED:** 다운로드·무결성/2-pass 복호화·기존 격리 QA 프로필의 실제 Portable 실행과 승인 계정 확인.
**BLOCKED:** Cloud 패키징 차단 없음. 실제 Windows GUI·실계정 연계는 NOT RUN이며 공개 출시 승인이 아니다.

학교 PC의 RAM 부족 때문에 로컬 패키징을 HOLD한 상태를 유지한다. **학교 PC 빌드·npm install·재패키징은 필요하지 않다.**

## 제품과 실행 근거

| 항목 | 값 |
| --- | --- |
| 최종 제품 Source | `330087589eabf020bb702a660353cc54ef61c9ce` |
| 제품 버전/아키텍처 | 2.0.0-beta.16 / Windows x64 |
| 후보 브랜치 | `candidate/desk-workspace-production-link-01` |
| 패키징 controller | `bcef4ce70e416583e2b41e573bd9db84ac5e9ace` |
| Windows Actions | [48670298624 — SUCCESS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48670298624) |
| 러너 | GitHub-hosted Windows2025 / Node24 |
| 제품 checkout | 고정 Source / dirty=false |
| Desktop Workspace Gate | enabled=true |
| API 고정 origin | https://bogunon.vercel.app |
| redirect / credential | redirect:error / credentials:omit 유지 |
| MY FINANCE | INCLUDED |
| Google Calendar | EXCLUDED, 제품 OAuth JSON 없음 |
| Authenticode | 두 후보 모두 NotSigned; QA 후보이며 공개 배포 아님 |

제품 Source와 controller는 다르다. controller 이후 문서 HEAD도 제품 Source로 표기하지 않는다.
제품 기능은 수정하지 않았다. 변경된 파일은 기존 `.github/workflows/desktop-starter-preset-qa.yml`과 `scripts/qa/workspace-package-inspect.mjs`, 보고서/evidence뿐이다.

## 파일 SHA-256

| 파일 | bytes | SHA-256 |
| --- | ---: | --- |
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196,176,701 | `1AEE3494368CE1B17BD71AB338F1142038F9A5DE43C2F9BFDC8C8BAA043AAA05` |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 215,186,846 | `4FA34638661C8215F3580BB98737946C27A1FAC47B0B838006F35EF3669610D6` |

## 암호화 Artifact

[DESK-workspace-encrypted-48670298624](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48670298624/artifacts/16467473857)

- Artifact ID: `16467473857`
- 다운로드 Artifact ZIP: 411,419,650 bytes
- 다운로드 Artifact ZIP SHA-256: `71d749626ac9f9d5e6e77cfb8759d3c5fa4d5e2bb01b570cfbb2b6ff1193fe7a`
- 만료: **2026-12-25 08:20:30 KST** (2026-12-24T23:20:30Z)
- 내부 `candidates.zip.bogc` SHA-256: `D0A9B586FEE3A755E4826E396BF65891920ABDC388D13ECE6D03BEF4152AC688`
- 인증 복호화 후 후보 ZIP SHA-256: `DC85A0E66D3BDBD4925A23815DD6D86F0CBF06CA13FF38B85420B419B0005E33`

기존 `BOGC01` / AES-256-GCM / scrypt / AAD 형식을 그대로 재사용했다. 기존 Repository Secret으로 seal 및 인증 복호화 roundtrip PASS. 암호·OAuth 값·토큰은 출력하거나 보존하지 않았다.
Artifact에는 암호문, CANDIDATES.json, SHA256SUMS.txt, ENCRYPTED-SHA256SUMS.txt 및 비민감 검증 요약만 포함한다. 평문 EXE·ZIP·프로필 DB·Vault·PFX 없음.
이 실행에서 생성한 비공개 임시 디렉터리 정리 step도 SUCCESS다. 기존 Artifact·학교 PC 파일은 삭제하지 않았다.

## 수행한 Cloud 검증

| 범위 | 결과 |
| --- | --- |
| 고정 Source·clean checkout·diff 검사 | PASS |
| 기존 잠금 파일의 SheetJS0.20.3 및 원본 integrity | PASS |
| 기존 FINAL04 검증된 native CLI5 재사용 | PASS |
| Electron Main/Preload/Renderer/tests 타입 검사 및 Production build | PASS |
| 한 번의 NSIS+Portable 패키징 | PASS |
| 두 EXE에서 실제 embedded payload/ASAR 추출 | PASS |
| 두 embedded ASAR Source 일치·dirty=false·Gate=true·canonical origin | PASS |
| Main redirect:error·credentials:omit 포함 | PASS |
| 두 embedded ASAR와 staged ASAR의 SHA-256 동일 | PASS |
| 두 payload native CLI5와 승인된 입력 해시 동일 | PASS |
| 기존 OCR 무결성, Finance·BOGUNON 계정/일정 모듈, 업데이트 config 보존 검사 | PASS |
| 공개 BOGUNON Auth 설정 공급 | PASS — 값 비출력, 실제 로그인 증거 아님 |
| Google Calendar 제외 및 제품 OAuth JSON 미포함 | PASS |
| AES-256-GCM 인증 roundtrip·암호화 Artifact 업로드 | PASS |
| 새 EXE GUI 실행·실계정 로그인·운영 공동 업무 API | NOT RUN |
| 새 NSIS 실제 설치·업데이트·삭제·재설치 | NOT RUN |

기존 beta16 FINAL04 npm 캐시와 승인 암호화 Artifact16036970724의 native 파일을 재사용했다.
native Source와 빌드 입력이 승인 기준 `a4166ede8be4e88d396350774891778ab0877c59`와 동일함을 runner에서 git diff로 검증하고, 기존 Portable을 2-pass 인증 및 해시 검증한 후 추출했다. Rust 전체 빌드·기존 전체 GUI/DB/설치 QA는 반복하지 않았다.
기존 도메인/API 집중26 PASS는 동일 제품 Source의 [Actions48659711099](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48659711099) 결과로 재사용했다. 이번 패키징은 1회 성공이다.

## 도메인 결정 보존

WEB Production은 `08818a9dbdda6878d2a738278981fa0d0e7ed530`, deployment `dpl_2NknFRDRNbq2u2qKmiWPC5y9hHqw`, READY/syd1을 그대로 사용한다.
WEB의 고정 Origin·로그인 callback·host별 세션 영향 때문에 기존 `app.bogunon.com → bogunon.vercel.app`307을 유지하고 DESK 고정 API 목적지만 canonical로 맞춘 Source다.
기존26 검사에서 실제 canonical POST 두 경로는 redirect 없이401 UNAUTHENTICATED, 기존 app 도메인은307을 확인했다. 이 비인증 확인을 실제 Auth/업무 조회 PASS로 해석하지 않는다.
[도메인 수정·최초 Windows 인계 기록](https://github.com/school-health-hub/BOGUNON_DESK/blob/6d2386ce99fa2552d75d3a3813127ce8cf985670/docs/qa/DESK-WORKSPACE-PRODUCTION-LINK-01.md)을 보존한다. 그 문서의 로컬 빌드 지시는 이번 Cloud 패키징 완료로 대체한다.

## 학교 PC 로컬 Codex 실행 지시 — 빌드 없이 진행

사용자에게 PowerShell 명령을 나열하지 말고 로컬 Codex가 직접 수행한다.

1. 기존 `F:\BOGUNON_OAUTH_QA_PRIVATE`의 승인된 ACL·경로·여유 공간을 읽기 전용 확인하고 이번 run 전용 새 하위 폴더를 만든다. 이전 파일을 덮어쓰지 않는다. 기존 운영 설치본·일반판 Finance·QA 데이터·DPAPI Vault를 읽거나 초기화하지 않는다.
2. 기존 gh 인증으로 위 Artifact를 다운로드하고 **다운로드 ZIP의 이번 승인 SHA-256**을 먼저 대조한다. 과거 Artifact의 고정 해시 래퍼를 사용하지 않는다. 내부 ciphertext도 위 해시와 대조한다. 실패하면 실행하지 않는다.
3. 이미 검증된 `scripts/qa/google-oauth-stream-decrypt-01.mjs`의 2-pass 스트리밍 CLI를 재사용한다. 도구는 이 제품 Source에서 읽기 전용 확보할 수 있으며 로컬 설치/빌드는 하지 않는다. 기존 복호화 암호는 사용자 보안 프롬프트에서만 받는다. GitHub Secret 값을 읽어 내거나 채팅/로그/환경 파일에 저장하지 않는다.
4. 두 번의 GCM 인증, committed=true, inputUnchanged=true를 확인한 뒤 최종 ZIP SHA-256을 위 값과 대조한다. 그 전에는 압축 해제·EXE 실행을 하지 않는다. 추출한 Portable과 NSIS의 크기·SHA-256도 표와 대조한다. 이전 도구·기존 Artifact·기존 QA 프로필은 보존한다.
5. 복호화 프로세스가 종료된 후 RAM·시스템 응답성·기존 QA 프로세스를 읽기 전용 확인한다. 현재 AGENTS.md/BUILD-STORAGE의 Guardian V3를 적용한다. 새 desktop 실행 최소0.75GiB와 실제 commit/paging/응답성을 확인하되 full packaging4GiB 기준을 수동 실행에 잘못 적용하지 않는다. 지속0.5GiB 미만·심각한 불안정 시 해당 작업 HOLD. 실행 중인 QA 앱은 경로/시작시각으로 식별한 후 정상 종료만 한다.
6. 기존 승인된 QA Windows 사용자·QA root·TEST_RUN·appData/userData/sessionData·TEMP/TMP 격리를 그대로 유지하고 **새 Portable 한 개만** 실행한다. 운영 프로필로 실행하거나 NSIS를 학교 PC에 설치하지 않는다.
7. 기존 BOGUNON 계정 복원 및 우리 보건실의 사용자/학교/역할/기간·조회 화면을 확인한다. 로그인/MFA가 필요하면 사용자만 직접 수행한다. 계정 관리/초대/관리자 인수인계는 기존 WEB 이동을 사용한다. 실제 운영 자료를 임의 변경하지 않으며 쓰기 검증은 승인된 테스트 학교와 합성 자료에 한정한다.
8. 기존 개인 업무·Finance·메모·일정과 Dock의 기본 접근, 학교 전환/로그아웃·네트워크 실패 표시를 변경 영향 범위에서만 확인한다. Google Calendar QA·전체 설치 QA·Playwright·제품 빌드는 반복하지 않는다.
9. 정상 종료 및 이번 QA 프로세스 잔여 여부를 확인한다. 개인정보·토큰을 가린 결과만 Source 및 실행본 해시와 연결해 보존한다. 미실행은 NOT RUN이다.

사용자의 직접 작업은 보안 암호 입력·로그인/MFA·최종 화면 확인에 한정한다.

## 보호 및 원격 보존

- 기존 beta16 release: `76afabfd0d0b8a671cbdd27f592f27eec3d1eb40`
- 기존 OAuth 심사: `a0e9486e8b702abf74826e42821aadf6c91c3a54`
- DESK main: `b44c6c64995738af13a969352b4ccdac87af16e9`

새 패키지는 별도 후보·Artifact다. beta16 출시 후보, Google OAuth 심사·설정, main, 기존 Draft/latest/업데이트 피드, 운영 DB, 공개 Release를 변경하지 않았다.
완료 보고와 기계 판독 가능한 패키징 manifest는 이 후보 브랜치에 정상 push한다. 문서 후속 commit으로 제품 Source나 파일 해시가 바뀌지 않는다.
