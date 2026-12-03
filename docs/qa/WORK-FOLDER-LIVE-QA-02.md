# WORK-FOLDER-LIVE-QA-02

## 결과: CLOUD DONE / LOCAL QA REQUIRED / BLOCKED

2026-12-03 KST. 이번 변경은 보고서와 로컬 Codex 인계뿐이다. 제품·workflow·인증·업무 데이터는 변경하지 않는다. 기존 PASS 빌드/자동 테스트/실서버 CRUD를 반복하지 않았다.

## CLOUD DONE

- 원격 시작 HEAD: `8eb3e20a89a4579bf5dc868603c1fd3a32a2fdb6`, 브랜치 `codex/work-folder-registration-ux`.
- 제품 Source: `0d3082963fa3914cfc605220a832f189cab0fbf4`. 보고서 커밋은 이 Source를 새 제품 Source로 바꾸지 않는다.
- [Actions 47036542816](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47036542816)의 completed/success와 head_sha를 GitHub API에서 재확인했다. 기존 [후보 보고서](WORK-FOLDER-RELEASE-CANDIDATE-01.md)의 40 PASS/1 SKIP, Palette 6 PASS, ASAR 4 PASS, 타입·빌드·CLI5/OCR 패키징 결과를 역사적 동일 Source 근거로 재사용했다. POSIX 접근 거부 SKIP은 실제 Windows ACL PASS가 아니다.
- 제품 코드의 QA 경로 결정, 업데이트 서명·게시자 검사, builder의 제거 시 appData 유지 설정을 읽기 전용으로 검토했다.
- 학교 PC 실조작은 이 Cloud 세션에서 불가능하다. Cloud 상태는 starting/capabilities 없음이며 학교 PC 제어 연결이 제공되지 않았다. GitHub 연결로 원격 보고서 보존은 가능하다. 새 Windows runner로 기존 PC의 DPAPI 프로필 복원 검증을 대신하지 않는다.
- 추가 Actions·재빌드·재패키징·Google/BOGUNON CRUD는 실행하지 않았다. 사용자에게 터미널 명령 실행을 반복 요청하는 방식을 중단하고 [로컬 Codex 실행 지시문](WORK-FOLDER-LIVE-QA-02-LOCAL-CODEX.md)으로 남겼다.

## 이미 확보한 현장 증거 — 사용자 제공 PowerShell 출력

아래는 Cloud가 직접 실행한 결과가 아니라 이 대화에서 사용자가 제공한 실제 Windows 출력이다. 별도 스크린샷·독립 원시 로그 artifact는 아직 없다.

| 검사 | 확보한 결과 |
| --- | --- |
| 초기 RAM / 디스크 | RAM 1.49GiB, C:54.31GiB, F:105.6GiB |
| 기존 QA 프로세스 | 최초 7개가 비공개 QA root 아래였음. 정상 종료 안내 후 재조회에서 BOGUNON 이름 프로세스 출력 0개. 새 후보의 최종 종료 검증으로 승계하지 않음 |
| 실행 도구 | node.exe, gh.exe 존재 |
| 비공개 root ACL | 디렉터리=true, reparse=false, 상속차단=true, 허용 목록 외 Allow=0. 디스크 전체 암호화 증거와는 다름 |
| 다운로드 | Artifact ZIP 411241457bytes. 고정 ZIP 해시 불일치 차단 구문 후 내부 목록 조회까지 진행. 원시 실제 해시 문자열은 대화에 없음 |
| 기존 CLI 버전 검사 | 불일치로 안전 중단. 기존 파일은 변경 안 함. 파일 차이인지 Windows node -e 인수 처리인지 미확정 |
| 검증 CLI 재확보 | 고정 Git blob `00496d2163ef88a673a30a729d731b4029924358`의 원본 바이트 재다운로드 후 PowerShell Git-blob 검증 PASS 출력 |
| 실제 대용량 복호화 | status PASS, authenticatedPasses=2, committed=true, inputUnchanged=true, plaintextBytes=411110908 |
| 복호화 메모리 | nodePeakRssBytes=81711104, 약77.9MiB; 시스템 전체 메모리 피크와 다름 |
| Portable 추출·승인 해시 | PortableHash PASS 출력. 196078151bytes 예상 항목 검사 및 승인 SHA-256 비교 코드 사용 |
| 복호화 후 RAM | 2.16GiB. 새 앱 실제 시작 시 현재 응답성·Guardian 기준 재평가 필요 |
| 기존 실행 프로필 | 미확정. 현재 셸의 잘못된 이름 BOGUNON_QA_ROOT/TEST_RUN 부재는 올바른 제품 변수 부재 증거가 아님. 이후 올바른 변수 조회 값도 제공되지 않음 |

Artifact: [15686946345](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47036542816/artifacts/15686946345).
ZIP 승인 SHA-256: `97469D93E9613CF3327A789D76B958B977B79A13240A5BDC76ED8A80997F894F`.
Portable 승인 SHA-256: `1E98121F93670DE4806DD29B05DC76C74E82DB32F834B8E980E7DDE8EDD7EC0B`.
NSIS 기존 SHA-256: `5D3FAEBEBC3D99766D32A9C4C540607390917292827461A49200E75DE0D4B26E`. NSIS를 설치하지 않았다.
기존 Artifact 만료: 2026-12-17 13:50:01 KST. 암호화 ZIP은 학교 PC 비공개 root에 다운로드됐다는 사용자 증거가 있으며 별도 장기보관처 복제는 실행하지 않았다.

## LOCAL QA REQUIRED

[로컬 Codex 지시문](WORK-FOLDER-LIVE-QA-02-LOCAL-CODEX.md)에 따라 로컬 에이전트가 직접 실행한다. 사용자는 로그인·비밀 입력·최종 육안 확인만 담당한다.

| 현장 항목 | 현재 |
| --- | --- |
| 기존 QA root/TEST_RUN/Windows 사용자 식별 및 실제 저장 경로 확인 | LOCAL QA REQUIRED |
| 등록 0개일 때 Dock → 관리창 | LOCAL QA REQUIRED; 기존 목록 초기화 금지 |
| 실제 Windows picker 등록, 목록·Dock 이름 | LOCAL QA REQUIRED |
| Dock → 실제 Explorer 열기 | LOCAL QA REQUIRED |
| 설정 → 업무 폴더 관리 | LOCAL QA REQUIRED |
| 900×680 잘림·겹침·접근성 | LOCAL QA REQUIRED |
| 같은 프로필 정상 재실행 후 등록 보존 | LOCAL QA REQUIRED |
| 이번 합성 항목 등록 해제 및 실제 폴더 보존 | LOCAL QA REQUIRED |
| 새 후보 정상 종료 후 소유 프로세스 잔여 0 | LOCAL QA REQUIRED |
| 승인 코드서명 인증서·기존 서명키의 존재/사용 권한 | LOCAL QA REQUIRED; 비밀값 열람·복호화·게시 금지 |

## BLOCKED — 정식 출시 서명·업데이트 게이트

두 후보의 기존 CI Authenticode 결과는 NotSigned. 승인된 인증서가 없다고 단정하지 않는다. 학교 PC/승인 키 저장소 접근과 게시자 승인 근거가 없어 존재·유효성·사용 권한이 아직 확인되지 않았다. 자체서명이나 신뢰 루트 추가로 대체하지 않는다.

기존 업데이트 계약:
- `update-signature.ts`는 Windows Valid 서명과 정확한 게시자 Subject 일치를 검사한다.
- `production-electron-update.json`에는 Ed25519 공개키가 있으나 publisherSubject는 없다. 현재 schema2는 유효한 매니페스트를 전제로 publisherSubject가 없으면 Authenticode 검사가 필수가 아니다. 이는 사용자의 정식 출시 요구와 맞출 별도 승인·검증 항목이며 이번 작업에서 변경하지 않았다.
- Ed25519 키 입력은 기존 BOGUNON_UPDATE_SIGN_KEY 또는 Windows CurrentUser DPAPI 키 저장소 계약이다. 키 내용·존재·사용 권한을 조회/복호화하지 않았다. 다른 Windows 사용자/runner로 DPAPI 파일을 복사해서 재사용하지 않는다.
- 승인 게시자로 Authenticode 서명·타임스탬프를 먼저 수행한 뒤 최종 바이트의 해시·크기를 계산하고 Ed25519 매니페스트에 서명해야 한다. 지금 unsigned 해시를 signed 파일에 재사용하지 않는다.
- native EXE 서명은 무결성 manifest 해시에도 영향을 준다. 서명 순서와 manifest 생성을 함께 맞추며 beforePack 검사를 우회하지 않는다.
- builder의 deleteAppDataOnUninstall=false는 설정 의도이며 실제 서명된 제거·재설치 데이터 보존 PASS 증거가 아니다.

승인된 기존 코드서명 인증서 재사용을 우선한다. 없을 때 공인 CA의 토큰/HSM 또는 관리형 서명 서비스를 비교하되 구매·구독·역할 부여는 별도 승인이다. 비용은 업체/지역/계정에 따라 확인하며 무료라고 가정하지 않는다. Azure Artifact Signing은 조직/개인 자격과 지역 지원을 구분해야 하고, 한국 조직 지원을 한국 개인 자격 지원으로 해석하지 않는다.

참고 공식 문서:
- [SignTool](https://learn.microsoft.com/en-us/windows/win32/seccrypto/using-signtool-to-sign-a-file)
- [현재 잠금 버전 계열 electron-builder v26 Windows signing](https://www.electron.build/v26/docs/features/code-signing/code-signing-win/)
- [Artifact Signing](https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart)
- [가격 확인](https://azure.microsoft.com/en-us/pricing/details/artifact-signing/)

후속 서명 검증은 승인된 격리 Windows 사용자/VM에서만 수행한다. 합성 메모·업무 폴더·geometry·Task/Event·Inventory·암호화 Finance와 합성 vault 상태의 기준 해시/건수/revision을 기록하고, 승인된 signed NSIS 설치 → private signed feed 업데이트 → 취소/미저장 보호 → 정상 종료 → 제거(데이터 유지) → 동일 사용자 재설치 → 데이터 비교·복구를 검증한다. 설치 전 실제 appData/userData/sessionData/TEMP 격리를 확인한다. 운영 피드·학교 설치본·실제 토큰은 사용하지 않는다. 현재 해당 실행 전체는 BLOCKED이며 실행하지 않았다.

## Git 보존·검사

이 보고서와 로컬 Codex 지시문만 동일 기능 브랜치에 forward-only 보존한다. main/integration/Release/운영 DB/기존 설치본은 변경하지 않는다. 보고서 작성 시 개인정보·토큰·암호·OAuth 설정값·프로필 DB·DPAPI 파일은 첨부하지 않는다. 원격 업데이트 후 동일 문서와 변경 파일 범위를 GitHub에서 다시 확인한다. 로컬 checkout을 사용하지 않아 학교 PC worktree clean을 주장하지 않는다.
