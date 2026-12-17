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

## LOCAL QA REQUIRED — 2026-12-03 KST 학교 PC 실행 결과

기준 원격 HEAD `602beb844d4ab8bfea174aa865dd77b5cefdc283`, 제품 Source `0d3082963fa3914cfc605220a832f189cab0fbf4`. 기존 F: Portable을 실행하기 직전 승인 SHA-256을 대조했다. 복호화·다운로드·빌드는 기존 증거를 재사용했다.

| 항목 | 실제 관찰 |
| --- | --- |
| 실행 및 격리 | 성공. 시작 가용 RAM 1.98 GiB, 재실행 1.97 GiB. C: 약 54 GiB, F: 약 105 GiB. 기존 사용자·QA root·TEST_RUN·환경을 재사용했다. 비공개 경로 ACL과 비재분석 지점, 기존 userData 및 Chromium 경로를 대조했다. appData 목적지는 기존 설정과 같으며 실행 전 별도 디렉터리는 아직 없었다. 등록 후 QA userData의 기존 스토어 파일 생성·갱신을 파일 메타데이터로 확인했다. |
| 등록 0개 → Dock → 관리 | 성공. Desktop Palette의 업무 폴더 버튼으로 관리 창이 표시됐고, 등록 0개 안내와 폴더 추가 버튼을 확인했다. 기존 항목을 제거해 빈 상태를 만들지 않았다. |
| Windows 기본 선택창 등록 | 성공. 제품이 연 로컬 업무 폴더 등록 대화상자에서 빈 합성 폴더 한 개만 선택했다. 관리 목록과 Workspace의 빠른 실행 접근성 트리에 합성 폴더 이름이 나타났다. |
| Dock → Explorer | 성공. Dock 접근성 레이블은 업무 폴더였다. 조작 후 Windows Shell의 Explorer 창에서 현재 경로가 이번 합성 폴더와 정확히 일치했다. |
| 설정 → 업무 폴더 관리 | 성공. 설정의 업무 폴더 카테고리에서 업무 폴더 관리 열기를 실행했고 같은 합성 폴더가 표시됐다. |
| 900×680 실제 Windows 창 | 제한 검증 성공. 창의 외곽 크기 900×680과 닫기, 다시 불러오기, 폴더 추가, 폴더 열기, 이름 변경, 등록 해제 6개 버튼이 접근성 트리에서 보이고 창 경계 안에 있음을 확인했다. 스크린샷 기반 픽셀 잘림·겹침과 긴 목록 스크롤은 LOCAL QA REQUIRED. |
| 같은 프로필 정상 재실행 | 성공. 첫 실행을 트레이 완전 종료로 닫고 같은 승인 바이너리와 동일 프로필로 재실행했다. 설정에서 관리 화면을 열어 합성 폴더가 보존된 것을 확인했다. |
| 등록 해제 취소·승인 | 성공. 정확한 합성 항목의 확인창에서 취소 후 항목 유지, 다시 확인 후 빈 목록 복원, 실제 합성 디렉터리 존속을 확인했다. |
| 최종 정상 종료 | 성공. 트레이 완전 종료 후 두 번의 실행에 해당하는 런처 및 앱 소유 프로세스와 비공개 QA 경로의 BOGUNON 프로세스를 재조회해 잔여 0개를 확인했다. |
| 코드 서명 | Portable의 실제 Authenticode 상태는 NotSigned. 승인 게시자·키 담당자의 확인 근거가 없어 인증서 또는 서명키 권한 확인은 BLOCKED. |

위 표는 실제 Windows UI Automation, QA 창 크기 및 접근성 경계, Windows Shell의 대상 경로 일치, 익명화한 프로세스 상태를 근거로 한다. 실제 개인 경로·프로필·원본 화면은 게시하지 않았다. 별도 픽셀 캡처를 확보하지 않았다.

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

이 보고서와 로컬 Codex 지시문만 동일 기능 브랜치에 forward-only 보존한다. main/integration/Release/운영 DB/기존 설치본은 변경하지 않는다. 보고서 작성 시 개인정보·토큰·암호·OAuth 설정값·프로필 DB·DPAPI 파일은 첨부하지 않는다. 원격 업데이트 후 동일 문서와 변경 파일 범위를 GitHub에서 다시 확인한다. 최초 Cloud 기록은 로컬 checkout을 사용하지 않았다. 학교 PC 후속 보고는 격리 checkout에서 이 QA 문서만 갱신했다.
