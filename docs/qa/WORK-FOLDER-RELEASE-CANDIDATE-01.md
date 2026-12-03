# WORK-FOLDER-RELEASE-CANDIDATE-01

## 판정과 기준

**QA 후보 준비: CONDITIONAL — 패키징 완료, 업무 폴더 현장 QA 대기. 정식 공개 출시: BLOCKED.**

- 요청 브랜치: codex/work-folder-registration-ux
- 요청 HEAD: d24cbb6db6ca3772de0f66748429ec2f2b89998b
- 실제 패키징 제품 Source: 0d3082963fa3914cfc605220a832f189cab0fbf4
- 이전 통합 일정 제품 Source: 81898e9a86c792e7e98cc0899ffc3bd3b23a2bf9
- workflow/controller: 0d3082963fa3914cfc605220a832f189cab0fbf4
- Source 이후 보고서 커밋은 제품 파일을 바꾸지 않는다.

이번 실행본은 업무 폴더 UX와 통합 일정 기능을 포함한 **비공개 beta.16 QA 후보**다. 서명되지 않은 실행본을 정식 출시로 공개하거나 기존 설치본을 교체하는 승인이 아니다.

## Git 계보·기능 포함 확인

81898e9 → e03647e(통합 일정 보고서) → 92d667f(현장 QA/출시 게이트 기록) → d24cbb6(업무 폴더 UX).
최초 비교는 ahead 3 / behind 0이며 공통 조상은 기존 일정 제품 Source 자체다. 새 Windows 작업에서도 git merge-base --is-ancestor를 실행하여 포함 관계를 검증했다.

d24cbb6의 제품 변경은 다음에 한정된다.
- Main DesktopSurfaceController: 비어 있는 업무 폴더 클릭 시 기존 관리 도구를 여는 내부 handoff, 기존 도구 열기 공통 코드 재사용.
- Main main.mts: 첫 등록 폴더 이름 읽기 및 성공한 목록 변경 후 Palette 갱신 통지.
- palette-protocol / palette-preload: manage 결과 및 선택적인 primaryWorkFolderName. Palette의 일반 openTool은 work-folder를 제외한 기존 허용 목록 유지.
- P0App / SurfaceSettings: 설정의 업무 폴더 관리 진입 및 기존 관리 화면 연결.
- PaletteApp / DesktopPanelContext / QuickLauncherWidget: 등록 전 안내와 첫 폴더 이름 표시.
- WorkFoldersPanel: 첫 폴더 선택 안내 문구.
- 기존 UI 테스트 두 건 보완.

새 기능·DB·RPC·OAuth·업무 데이터 구조를 추가하지 않았다. 일반 폴더 등록·해제·수정·정렬 API를 재사용한다.

Git diff 보호 검사로 다음이 기존 통합 일정 Source와 같음을 확인했다.
- BOGUNON Auth service/network/vault 및 HTTP/IPC
- Google Calendar Main/Renderer
- BOGUNON Calendar 및 LocalCalendarPanel
- 공문작업실
- WorkFoldersStore / work-folders-ipc / work-folders-protocol

Main/P0App/Palette/공용 컨텍스트는 업무 폴더 UI 연결 변경만 별도 검토했다. 개인·공동 DB, DPAPI Vault, native CLI 5개, OCR, Dock geometry/스타일, 일정 저장 대상과 공문 프리필 계약은 바꾸지 않았다.

기존 현장 결과는 [BOGUNON-CALENDAR-LIVE-FINAL-02.md](BOGUNON-CALENDAR-LIVE-FINAL-02.md) 및 [BOGUNON-DESK-2.0-RELEASE-GATE-01.md](BOGUNON-DESK-2.0-RELEASE-GATE-01.md)에 그대로 보존한다. 통합 일정 양방향 PASS, Google 복원 PASS, 공문 사전입력 PASS를 반복하지 않았다. 이전 문서에 남은 공문 웹 확인·정리 등의 CONDITIONAL/NOT RUN을 임의 PASS로 올리지 않는다. 과거 Source의 실제 서버/GUI PASS를 새 Source에서 재실행한 것으로 표시하지 않는다.

## 이번 추가 수정

제품 UX 코드 자체는 d24cbb6 그대로다. 추가 변경은 다음 QA 지원 파일뿐이다.
- .github/workflows/windows-product-qa-01.yml: 기존 수동/푸시 패키징 경로에 해당 브랜치·태그·변경 경로 추가, 업무 폴더 집중 테스트와 보호 diff 검사, Authenticode 상태 기록. 신규 workflow 없음.
- electron-p0/tests/work-folders.test.ts: 합성 임시 루트를 realpath(tmpdir()) 아래에 생성. Windows 경로 정규 표기 때문에 실제 폴더 검사가 거부되던 fixture 보완. 실패 시 오류 코드를 확인할 수 있도록 assertion 메시지도 보완.

첫 Windows run은 33 PASS / 7 FAIL / 1 SKIP으로 등록 fixture가 실패했다. 제품의 경로·junction·UNC 차단을 약화하지 않고 fixture의 임시 루트만 정규화했다. 정규화 이후 결과는 아래와 같다. 특정 8.3 경로 문자열을 별도 로그 없이 단정하지 않는다.

원본 41개 케이스, assertion, skip 조건은 유지했다. 제품의 inspectLocalFolder/localFolderPath와 저장 파일 포맷은 변경하지 않았다. 경미한 이 문제는 한 번의 최소 수정으로 재검증했다.

## 집중 검증

[Windows Actions 47036542816](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47036542816) — **SUCCESS**. 제품/컨트롤러 Source 모두 `0d3082963fa3914cfc605220a832f189cab0fbf4`.

| 검증 | 이번 결과 | 범위 |
| --- | --- | --- |
| 업무 폴더 집중 테스트 3파일 | **40 PASS / 1 SKIP** | Main 파일·저장·충돌·경로 검증, UI jsdom, 기존 검색 |
| 영향받는 Palette 경계 2파일 | **6 PASS** | lifecycle·투명/클릭 영역·목적별 preload 제한 |
| Electron Main/Preload·Renderer·tests strict TypeScript | **PASS** | Windows, 실제 존재하는 tsconfig 3개 사용 |
| Electron production build | **PASS** | 기존 npm run electron:p0:build |
| ASAR runtime graph | **4 PASS / 0 FAIL** | 전 검사 및 beforePack 재검사; 동일 케이스를 8개로 합산하지 않음 |
| native CLI 5개 및 OCR | **빌드·포함·무결성 PASS** | 기존 beforePack/manifest 계약; 실제 업무 실행 전체 검증은 아님 |
| 일정·공문·Auth·저장 보호 diff | **PASS** | 기존 Source와 지정된 구현 파일 동일 |
| 신규 Windows GUI/Picker/Explorer/900×680/재실행 | **NOT RUN** | 현장 인계; jsdom·가짜 opener를 실제 GUI PASS로 승격하지 않음 |

실행 명령은 workflow에 보존했다. 업무 폴더 3파일은 electron-p0/tests/work-folders.test.ts, work-folders-ui.test.tsx, src/work-folders/workFolderService.test.ts다. Palette 2파일은 desktop-palette-lifecycle.test.ts와 desktop-palette-preload.test.ts다. 루트 전체 기존 QA, 실제 BOGUNON·Google CRUD 및 PostgreSQL 전체 회귀는 반복하지 않았다.

### 1 SKIP의 사유와 출시 영향

테스트: reports actual denied directory access without invoking the opener.
조건: process.platform === 'win32' 또는 process.getuid?.() === 0.
POSIX chmod(0)에 의한 실제 접근 거부는 Windows ACL 모델과 같지 않고, root는 권한 검사를 우회할 수 있어 기존부터 조건부 SKIP이다. 이번 실제 Windows에서는 win32 조건에 해당한다.

이 SKIP을 접근 거부 PASS로 바꾸지 않는다. 별도 실행된 테스트는 FolderError(FORBIDDEN)일 때 opener 미호출, OS open 실패 구분, 등록 ID 외 path/command 전달 거부를 확인한다. 실제 Windows ACL 거부의 독립 현장 검증은 NOT RUN이다.

이번 UX 후보 패키징 자체를 막는 실패는 아니지만, 모든 Windows 접근권한 시나리오가 검증됐다는 뜻은 아니다. 기존의 정식 출시 차단 조건도 해제되지 않는다.

## 실행본·설정·Artifact

**Windows x64 NSIS·Portable 후보 생성·ASAR 설정·암호화 검증 PASS.**
내장 Source `0d3082963fa3914cfc605220a832f189cab0fbf4`, dirty=false. 승인된 Google 제품 설정 및 BOGUNON 공개 설정 검사 PASS. 기존 CLI 5개/OCR 및 사용자 프로필 제외 규칙 유지.

| 파일 | 크기(bytes) | SHA-256 | Authenticode |
| --- | ---: | --- | --- |
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196078151 | `1E98121F93670DE4806DD29B05DC76C74E82DB32F834B8E980E7DDE8EDD7EC0B` | NotSigned |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214985074 | `5D3FAEBEBC3D99766D32A9C4C540607390917292827461A49200E75DE0D4B26E` | NotSigned |

두 파일 모두 Windows Get-AuthenticodeSignature로 **NotSigned**를 확인했다. 이것은 해결되지 않은 정식 출시 차단 조건이며, 패키징 SUCCESS와 별개다. 설치·재설치·업데이트를 수행하지 않았다.

[암호화 Artifact 15686946345](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47036542816/artifacts/15686946345)
- Artifact ZIP: 411241457 bytes
- ZIP digest: `sha256:97469d93e9613cf3327a789d76b958b977b79a13240a5bdc76ed8a80997f894f`
- 만료: **2026-12-17 13:50:01 KST** (2026-12-17T04:50:01Z)
- AES-256-GCM candidates.zip.bogc 및 ENCRYPTED-SHA256SUMS, CANDIDATES.json, AUTHENTICODE.json, 설정 검증·집중 테스트 결과 포함
- 기존 암호로 roundtrip 검증 PASS. 평문 EXE 공개 업로드 없음. 기존 Source 81898e9의 Portable 해시는 이번 업무 폴더 후보에 사용하지 않는다.
- 만료 전 승인된 비공개 저장소에 암호화 상태로 보존해야 한다. 프로필·Vault·OAuth 설정 값을 artifact에 별도로 추가하지 않는다.

변경 파일 2개는 QA workflow와 합성 테스트 fixture다. .env·개인 키·OAuth 값·사용자 토큰 추가 없음. 원래 제품 UX 구현은 d24cbb6와 동일하다.

기존 GC-09 Desktop 설정과 지문 Secrets, 공개 BOGUNON 연결 설정, AES-256-GCM 비공개 Artifact 계약을 재사용했다. 새 OAuth 클라이언트·계정·캘린더·서명 키는 만들지 않았다. OAuth 설정, 사용자 토큰, DPAPI 파일, 암호를 Git이나 보고서에 포함하지 않았다.

검사는 실제 win-unpacked/resources/app.asar와 기존 builder 선택 runtime graph를 대상으로 한다. 두 후보의 파일 해시는 각각 기록한다. 이전 Source의 Portable 해시를 새 후보에 재사용하지 않는다.

## 학교 PC 현장 QA — 변경된 업무 폴더만

아래 항목은 이번 Cloud 실행에서 **NOT RUN**이다. 테스트의 mock picker/openPath와 jsdom 렌더를 실제 Windows 폴더 선택·Explorer·실화면 PASS로 취급하지 않는다.

1. Guardian 기준으로 RAM·시스템 응답성·C:/F: 여유 공간 확인. 기존 QA 앱이 있으면 경로와 시작 시각을 확인한 뒤 앱의 정상 완전 종료를 사용한다. 강제 종료하지 않는다.
2. 기존 F: 비공개 폴더의 새 하위 디렉터리에 이 Artifact를 다운로드. Artifact ZIP digest와 내부 ENCRYPTED-SHA256SUMS를 대조하고 기존 2-pass 스트리밍 CLI로 복호화한다. 암호는 사용자 보안 프롬프트로만 입력. 과거 Artifact용 고정 해시 래퍼를 사용하지 않는다.
3. 위 Portable SHA-256 대조 후 새 Portable 한 개만 실행. 기존 Windows 사용자·QA profile·TEST_RUN·DPAPI Vault를 유지하고 복사·초기화하지 않는다. 학교 PC 빌드·NSIS 설치·Playwright 금지.
4. 폴더 등록이 0개인 승인 QA 상태에서 Dock 업무 폴더 클릭 → 기존 관리 화면 진입 확인. 기존 등록이 있다면 초기화하여 0개를 만들지 않는다. 이 경우 0개 시나리오는 NOT RUN으로 남기거나 별도로 승인된 빈 QA 프로필을 사용한다.
5. 운영 자료와 분리된 고유 이름의 합성 F: QA 폴더 한 개를 Windows 폴더 선택창에서 선택·등록한다. 실제 선택·취소와 등록 결과를 확인한다.
6. Dock 버튼이 등록한 폴더 이름으로 갱신되는지, 실제 Windows Explorer가 그 폴더를 여는지 확인한다.
7. 설정 → 업무 폴더 → 업무 폴더 관리 열기 진입 확인.
8. 900×680에서 설정·목록·등록/해제 버튼의 잘림·겹침·스크롤 접근 확인. 개인정보를 제외한 전후 화면과 Source/해시 기록.
9. 정상 완전 종료 → 동일 QA 프로필로 재실행 → 이번 합성 등록이 유지되는지 확인.
10. 이번에 만든 합성 항목만 등록 해제. 확인창 취소 시 목록 유지, 승인 시 목록에서만 제거되는지 확인한다. 실제 합성 폴더가 그대로 존재하는지 Explorer 또는 Test-Path로 확인한다. 실제 폴더·파일을 삭제하지 않는다.
11. 다시 정상 완전 종료하고 이번에 실행한 QA 프로세스 및 자식의 잔여 여부를 확인한다. 종료 요청과 실제 잔여 0개를 별도 기록한다. 다른 앱·기존 QA 증거를 정리 대상으로 삼지 않는다.

BOGUNON·Google Calendar 실서버 CRUD, OAuth 로그인·전체 공문 테스트를 다시 수행하지 않는다. 새로운 실행본의 업무 폴더 등록·탐색기·재시작 화면만 확인한다.

## 정식 출시 게이트

| 항목 | 이번 판정 |
| --- | --- |
| Windows 후보 빌드·패키징·암호화·해시 | PASS |
| 새 Source의 업무 폴더 실제 Windows GUI/Picker/Explorer/재실행 | NOT RUN — 현장 인계 |
| Windows Authenticode | 두 파일 모두 NotSigned — 승인 게시자 Valid 서명 전 공개 출시 BLOCKED |
| 서명된 업데이트 매니페스트·실제 업데이트 동의/취소/미저장 보호 | 미해결; 이번 검증 안 함 |
| 서명된 최종 NSIS 설치·제거·재설치·데이터 보존·복구 | 미해결; 이번 검증 안 함 |
| main 병합·공개 Release·운영 설치본 교체 | 수행하지 않음 |

이 후보의 패키징 PASS는 정식 배포 승인이 아니다. 서명되지 않은 실행본을 정식 출시로 공개하지 않는다.

## Git 보존

원격 브랜치 codex/work-folder-registration-ux에 일반 forward-only commit/ref로 보존한다. 제품 Source와 보고서 HEAD는 구분한다. 기존 기능 브랜치·main·integration을 덮어쓰지 않았고 강제 push/reset/clean을 사용하지 않았다. 학교 PC 사용자 데이터·폴더·프로필에 접근하거나 변경하지 않았다.
