# Electron 전용 통합 자동 검수 환경 — beta.18

기준일: 2026-12-13 (KST). 판정: **검수 환경 구축 CONDITIONAL / 제품 출시 HOLD**.

동결 제품 Source는 `954eb97338592e19b6d301166fe7d3fb05a1fe5c`이다. 이번 작업은 QA 코드·workflow·합성 증거만 추가했다. 제품 기능·디자인·OAuth·업데이트 공개키·배포 설정은 변경하지 않았다. 시작 HEAD: `e3c5087148c7239ecdf81270f4bfaec07fd609ec`.

## 기존 환경 조사와 재사용

기존 `electron-p0/playwright.config.ts`·`e2e/ux-final-integration.e2e.ts`, `main/qa-profile.ts`, inventory QA protocol/service/transport, Finance 진단 workflow 및 `scripts/qa/my-finance-qa-cdp.mjs` 경로를 조사했다. 기존 Renderer·합성 IPC 검사는 전체 Electron 수명주기/실제 파일 출력의 대체 증거로 쓰지 않는다. 운영 프로세스 CDP 부착 방식 대신 공식 Electron 개발 launch를 사용하며, 실제 업무 Host 컴포넌트와 잠금 Playwright/Electron 의존성을 재사용한다.

## 실제 구성

- Windows Server 2025 GitHub-hosted 일회성 runner, 일반 프레임의 stock npm Electron, Playwright 공식 Electron 개발 테스트 API.
- 운영 Portable/NSIS는 실행하지 않았다. 기존 승인 암호화 Artifact 16656585936을 2-pass 인증 후 읽기 전용으로 풀어 실제 Main factory·Preload·native helper를 재사용했다. 기존 실행 파일 이름을 바꾸지 않았다.
- Portable SHA-256 `474C83502D526E591E25D7F22DC22BA5DF7224801D2AA2D97E1E55ADDC04B042`, ASAR `fe0e9589fda73ec9377b5f139d0a70ec7dd09aef27592cf3524e00e5e8d79099`, build-meta source/dirty=false 검사.
- runtime에서 운영 Main entry·운영 Renderer·OAuth/계정/업데이트 설정을 제거하고, Main handler factory만 새 개발용 entry에 연결한다. 운영 부팅·프로토콜·tray·자동 업데이트를 실행하지 않는다.
- 실제 React 컴포넌트와 Provider, 실제 production Preload bytes를 사용한다. SUDARI만 기존 Palette Preload binding fragment를 추가한다.
- `RUNNER_TEMP/desk-electron-devhost/profiles/<UUID>`에서 사용자·세션·임시·업무 파일을 격리한다. 자식 Electron에 CI/QA Secret을 전달하지 않는다.
- Main/Renderer 외부 네트워크, 새 창, 권한 요청, 외부 navigation을 차단한다. contextIsolation/sandbox/webSecurity 유지, Node integration 해제, 실제 sender 검증. Main 테스트 제어는 Playwright Main evaluate에만 있고 Renderer에 테스트 IPC를 추가하지 않는다.
- AI provider, 클립보드, 파일 선택·저장 승인 port는 합성이다. Finance·XLSX·NEWSLETTER PNG/PDF 저장 및 재열기는 실제 Windows 파일/엔진을 사용한다. OCR은 합성 recognizer port이며 실제 OCR 엔진 검증이 아니다.
- QA 제어 코드는 `scripts/qa`에만 있으며 제품 entry·package 목록·appId·버전·저장 계약을 변경하지 않았다.

## 실행 결과와 재사용

[1차 실제 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49074759632): 부팅/보안 1 PASS, 기능 5 PASS / 5 FAIL.
[검수 코드 보완 후 집중 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49075435355): 부팅 1 PASS, 영향 항목 4 PASS / 1 FAIL.

초기 실패 네 건은 제품 결함으로 분류하지 않는다: controlled 체크박스 비동기 저장 대기, NEWSLETTER 승인 완료 전 list 호출, 공문 AI section/select 접근성 이름 충돌, 물품 저장 확인 모달 조작 누락. QA 코드만 보완하여 네 항목 PASS를 확인했다. 초기 Host 부팅 실패도 누락된 공개 capability JSON 및 Host top-level await 부팅 문제였으며 Host에서만 수정했다.

이미 PASS한 일정/메모/Finance/XLSX는 변경 영향이 없어 반복하지 않았다. 기존 beta.18 통합 회귀·디자인 검증도 재실행하지 않았다. 사용자 제공 로컬 합성 IPC 24 PASS는 별도 출처로 보존하며 이번 실제 Electron 실행 수치에 합산하지 않는다.

| 기능 | 자동 검수 결과 | 실제 수행 범위 | 미수행 범위 |
|---|---|---|---|
| Host/Preload/IPC 보안 | PASS | 실제 Electron 부팅, sandbox·Node 미노출, 잘못된 sender·입력 거부, 외부 fetch 차단 | 전체 운영 Main 부팅 |
| 일정 | PASS | 실제 IPC 생성·수정·삭제·revision 충돌 거부·재실행 복원 | Google/BOGUNON 서버 CRUD |
| 할 일 | PASS + FAIL | UI 저장·완료·수정·재실행 복원 PASS; 미저장 종료 승인 보호 FAIL | 실제 NSIS 업데이트 종료 |
| 메모 | PASS | 실제 IPC 저장·잘못된 version 거부·재실행 복원 | 네이티브 전체 창 lifecycle |
| NEWSLETTER | PASS | UI PNG 등록·미승인 출력 차단·승인·교체·비교·복원, PNG 원본 bytes 일치, 실제 PDF 1p 재열기, 승인 상태 재실행 복원 | native 파일 dialog, 실제 인쇄, 8p 전체 관리·Scene 편집 end-to-end |
| Purchase Helper | PASS(제한) | 실제 native XLSX 생성·재열기·합성 품목/금액 확인·저장 취소 | 실제 문서 가져오기 dialog·전체 편집 lifecycle |
| 물품관리 | PASS(제한) | 실제 UI 등록 확인·파일 저장·재실행 조회 | 입출고·수정·삭제 전체 CRUD |
| Finance | PASS(제한) | 실제 Windows native 암호화 엔진·빈 합성 dataset 생성/재실행 | 금융 거래·백업 복원 전체·운영 Finance 자료 |
| 공문 AI | PASS(합성 오류 계약) | 실제 UI→Preload→IPC→AiService→응답 parser, 401/429/malformed 구분 추적, 전송 승인 전 provider 미호출, 입력 유지·종료 보호 | 실제 ChatGPT/OpenAI/Gemini 호출, 현장 실패 원인 |
| Desktop widgets/SUDARI | 부분 검증 | 실제 위젯 스타일·원형 완료 버튼 스타일·할 일 UI 저장 후 달력/업무 projection PASS, SUDARI render 및 격리 settings 연결 | 투명 OS 창·click-through·Dock/작업표시줄·DPI·다중 모니터·절전·실제 메뉴 전체 |
| Finder/업무 폴더 | PASS(render 한정) | 실제 컴포넌트·Main 초기 읽기, 900 크기 root 가로 넘침 검사 | 외부 검색·Explorer shell·native dialog·전체 CRUD |
| 설정 | 부분 검증 | SurfaceSettings/AI 실제 컴포넌트 render | 일부 설정 slot은 Host 안내 placeholder, 전체 운영 설정 PASS 아님 |
| 생활기록부 | PASS(render 한정) / 기능 BLOCKED | 실제 RecordHelperHost render | 전용 Main IPC 미등록; 기능 실행 검증 아님 |
| 계정/학교/Google 연동 | BLOCKED / NOT RUN | 실제 계정 연결을 의도적으로 구성하지 않음 | 운영 인증·DPAPI 계정 복원·공동 API |
| 그 외 업무 기능 | NOT RUN | 지원 범위 확장 가능한 Host 구조 | 미등록 capability를 성공으로 간주하지 않음 |

초기 `module-widgets-900.png`는 Host에 Palette 전용 CSS/DOM 조합이 빠져 날짜가 세로로 풀어진 검수 환경 실패 증거다. 이를 제품 위젯 품질 PASS로 사용하지 않는다. QA에서 실제 Palette CSS와 WidgetFrame을 재사용하도록 보완하고 별도 캡처를 남긴다. 실제 사용자의 위젯 배치/크기는 수정하지 않는다. 모달을 강제 관통하지 않고 저장 후 실제 닫기 버튼을 사용하여 Host 메뉴로 복귀한다.

기본 1280×800 요청은 이 runner의 Windows 작업영역에 의해 실제 1024×720 외곽 / 1008×681 콘텐츠로 제한됐다. 과거 `08-widgets-1280.png`의 파일명은 요청값이며 1280 실측 증거가 아니다. 최종 캡처는 `initial`로 명명하고 실측 bounds를 함께 남긴다. 실제 1280×800 환경은 NOT RUN이다.

900×680은 BrowserWindow **외곽** 크기다. 해당 runner의 실제 콘텐츠 영역은 884×641이었다. OS DPI·실제 Windows 작업영역 검증과 구분한다. DOM 가로 넘침 없음은 화면 가독성·모달 포커스·전체 업무 PASS가 아니다. 캡처는 실제 개발 Electron의 Renderer 캡처이며 OS 합성 화면 캡처가 아니다.

## Host 자체 결함의 구분

초기 Host 타입 검사 결과 파일에는 exitCode=2가 남아 있었다. 생활기록부 Host의 필수 `onOpenAiSettings` callback을 빠뜨렸고, PowerShell 결과 파일 작성 뒤 종료 코드 판정이 잘못되어 Actions step이 녹색으로 보였다. 결과 파일을 직접 검토하여 발견했고 QA callback과 종료 코드 고정 변수를 보완했다. 이 이전 타입 결과를 PASS로 재사용하지 않는다. [타입 전용 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49076531494)에서 필수 callback/종료 코드 gate를 검증하고 runtime 준비·Renderer 빌드·GUI를 건너뛰었다. 이후 위젯 CSS 조합 보완에 해당하는 위젯 한 사례만 재검사하며 다른 GUI PASS는 재실행하지 않았다.

## 발견 결함과 수정 필요 범위

### D01 — 미저장 할 일의 종료 승인 보호 누락 후보: FAIL

재현: 새 격리 profile → tasks → 제목만 입력(저장 안 함) → 실제 Preload의 `p0:quit:request/resolve` 흐름 → approved=true. 기대 false. 검수 코드의 기대값을 성공하도록 바꾸지 않았다.

실제 `LocalTasksPanel.tsx`의 TaskEditor는 form을 state로 보관하지만 UpdateWorkGuard 등록이 없다. 제품 `P0App.tsx:112`는 registry가 비었고 NEWSLETTER가 로드되지 않았으면 종료를 승인한다. 개발 Host가 같은 registry 계약으로 재현했으나 **전체 운영 Main/NSIS 업데이트에서 입력 손실까지 실행한 것은 아니다**.

별도 제품 수정 승인 시 대상: `electron-p0/renderer/local-tasks/LocalTasksPanel.tsx`, `src/components/workspace/UpdateWorkGuard.ts`의 기존 hook 재사용, 필요 시 `P0App.tsx` 종료 연결 회귀. 저장/명시적 취소/변경 없음 상태를 구분하고 저장 포맷을 바꾸지 않는다. 이번에는 제품 수정하지 않았다.

### D02 — 공문 AI 오류 구분 부족: 확인, 현장 원인 미확정

실제 IPC에서 합성 401·429·malformed는 각각 인증·한도·응답 실패로 관측되지만 반환 code는 INTERNAL_ERROR이며 `OfficialAiWorkflow.tsx`는 이를 공통 안내로 축약한다. 같은 catch에 이미지 분석 JSON/원문 근거 검증도 포함된다.

[이미지 경로 실제 Electron 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49075978245)에서 nativeImage 선택·드래그 가림·적용본 미리보기·합성 OCR을 통과했다. 외부 전송 승인 전 provider 미호출, 승인 후 Main generate ok=true이지만 합성 일반 텍스트 응답이 image JSON 검증에 실패하여 동일 안내가 나타남을 재현했다. 입력 유지와 종료 차단도 PASS다. 실제 이미지 파일 선택 대화상자·OCR 엔진·AI 공급자는 실행하지 않았다. 초기 OCR 기대값에서 실제 `[이미지 1]` 접두어를 누락한 것은 검수 코드 오류로 수정했다.

실제 현장 요청의 로그·응답·IPC 근거가 없으므로 특정 공급자·DPAPI·계정 문제로 확정하지 않는다. 안전한 request ID/channel/ok/code/classification만 기록하며 문서/키/prompt 원문을 기록하지 않는다. 사용자 제공 로컬 보고서의 실제 흐름 FAIL·원인 미확정·GUI BLOCKED 상태를 덮어쓰지 않는다.

별도 승인 시 대상: `OfficialAiWorkflow.tsx`, 필요 시 `ai-service.ts` 오류 계약과 imageAnalysis parser 단계 진단. 사용자에게 반복 로그인을 요구하지 않았다. 로컬 “할 일:” 요약 누락은 기존 추출 규칙에 따른 결과라는 조사 근거를 보존하며 신규 Electron 결함으로 오분류하지 않는다.

## 재사용 방법과 운영 경계

`.github/workflows/electron-devhost.yml`은 integration 브랜치의 Host/workflow 변경에서만 실행한다. 작업별 grep으로 영향 사례만 선택한다. 전체 회귀를 수행한 것으로 표시하지 않으며 기존 실패 기대 테스트는 삭제하지 않는다. 모든 검사를 다시 선택하면 D01 때문에 실패가 유지되는 것이 정상이다.

이번에 추가/변경한 파일은 `scripts/qa/electron-host/{prepare.ps1,main.mjs,renderer.tsx,index.html,vite.config.ts,playwright.config.mjs,host.spec.mjs,tsconfig.json}`, `scripts/qa/publish-electron-host.mjs`, `.github/workflows/{electron-devhost.yml,electron-host-evidence.yml}` 및 기존 통합 workflow의 QA-only skip 조건이다. `electron-p0/`, `src/`, `config/`, 제품 package/lockfile, `src-tauri/`, `tools/`는 동결 Source와 동일함을 Cloud에서 검사했다.

실행 순서는 잠금 의존성 설치 → 기존 검증 runtime 준비 → factory import preflight → Host 타입 검사/Renderer 빌드 → 단일 부팅/보안 gate → 선택 UI 시나리오 → owned process 잔여 검사 → 합성 증거 업로드다. 별도 installer 생성은 없다. CUA 차단된 실제 앱에 붙거나 프로세스를 위장하지 않는다.

증거 publisher는 기존 Artifact ZIP digest를 확인하고 PNG/JSON/TXT만 Git에 보존한다. Trace ZIP은 합성 QA Artifact에만 유지한다. 계정 profile·native binaries·원본 설치 파일·Secret은 업로드하지 않는다. QA Artifact 복호화 암호는 준비 step에만 있으며 Ed25519 복구 Secret/environment를 사용하지 않는다.

## 보호 및 후속

beta.17 `cce545a9`, SUDARI `100a20d5`, NEWSLETTER `59560772` 원격 유지 확인. 제품 Source·기존 설치 후보·서명·OAuth·사용자 자료는 보존했다. main·Release·운영 feed·DB 변경 없음.

Finance의 격리 Windows 암호화 저장 성공은 BOGUNON/Google 계정 보안 저장소 오류의 원인 확인 또는 해결 증거가 아니다. 계정 vault는 Host에서 합성 메모리 port로 대체했으며 실제 사용자 DPAPI·계정 복원은 NOT RUN이다.

다음 제품 수정은 D01/D02 증거를 기준으로 별도 승인 후 일괄 진행한다. 실제 Clipboard/파일 dialog·운영 인증·전체 production Main·설치/상위 버전 업데이트·투명 창/DPI/다중 모니터는 NOT RUN이며 실제 운영 앱 CUA 접근은 BLOCKED로 유지한다. 사용자에게 전체 기능 수동 재클릭이나 로컬 빌드를 요구하지 않는다.

## 최종 QA Source와 Artifact

최종 개발 Host 코드 Source: `aaad1cf8564c84814824198ca6a8c4e255f77312`. 제품 Source는 `954eb97338592e19b6d301166fe7d3fb05a1fe5c`로 동일하다. 보고서/갤러리 보존 커밋은 QA 코드 Source와 구분한다.

[최종 집중 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49076692233): 제품 불변·Main 구문·Host TypeScript·23개 실제 handler module import·Host Renderer 빌드·부팅/격리·위젯 projection·원형 체크 스타일·잔여 프로세스 검사 PASS. 이는 이전 D01 실패를 덮는 전체 제품 PASS가 아니다. 초기 잘못된 Host CSS 및 타입 결과는 역사 증거로 보존하고 최신 검증과 구분했다.

[최종 합성 QA Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49076692233/artifacts/16660034270) — 315865 bytes, ZIP SHA-256 `ff72aaec03432fd7b3710c5881ce615883feed3ae3c14289bb1d16f5c05589a1`, 만료 2027-01-12 15:28:50 KST. 실행본이 아니라 안전한 합성 캡처/검사 결과이며 profile/Secret/native binary를 포함하지 않는다.

| 근거 | Artifact | ZIP SHA-256 | 범위 |
|---|---|---|---|
| 02ba2b1 | [16659169415](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49074759632/artifacts/16659169415) | `c9b34f846f3894361809881146210e1dd9e7bf4c4e2ce6def682b96c86341775` | 일정/메모/Finance/XLSX/초기 모듈, 초기 실패 포함 |
| 3515639 | [16660161161](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49075435355/artifacts/16660161161) | `7fa951bbfdd76ac4e39dad0af97804a19fe1deeb59f8305f813dcaf735fd6110` | 저장/출력/AI PASS, 미저장 할 일 FAIL |
| fc81792 | [16660341846](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49075978245/artifacts/16660341846) | `f04c7241f1576bce2db5fd26156028acd9bfcaf2cf7e134b3f8955a7be7e6791` | 공문 이미지 parser 경로 PASS; 당시 위젯 검수 코드 모달 이동 실패 |
| aaad1cf | [16660034270](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49076692233/artifacts/16660034270) | `ff72aaec03432fd7b3710c5881ce615883feed3ae3c14289bb1d16f5c05589a1` | 최종 타입/스타일/위젯 집중 실행 |


## 제품 Renderer 증거 갤러리

모두 합성 자료이며 실제 개발 Electron 내부 캡처다. OS 합성·운영 계정·실제 AI 검증이 아니다. 초기 실패 캡처도 삭제하지 않았다.

| 화면/증거 | Source와 링크 |
|---|---|
| 할 일 저장·완료·수정 | [3515639 / 화면](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/02-tasks-saved.png) |
| NEWSLETTER 버전 비교 | [3515639 / 화면](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/03b-newsletter-comparison.png) · [실제 출력 검사](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/NEWSLETTER-RESULT.json) |
| 물품 등록 | [3515639 / 화면](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/04-inventory.png) |
| 공문 AI 429 / 입력 유지 | [3515639 / 화면](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/05-official-ai.png) · [안전한 IPC 추적](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/AI-IPC-TRACE.json) |
| 미저장 할 일 보호 실패 | [3515639 / 화면](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/last-e45e18ad81.png) · [실패 로그](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49075435355) |
| 공문 이미지 / Main 성공 후 검증 거부 | [fc81792 / 화면](electron-host/fc817920c7c917a6a40e81598fe657d46f1be72f/07-official-image-parser.png) · [단계별 근거](electron-host/fc817920c7c917a6a40e81598fe657d46f1be72f/AI-PARSER-PATH.json) |
| XLSX native 출력·재열기 | [02ba2b1 / 결과](electron-host/02ba2b16fd73a7b46fb8a5efce933f551ec1723d/XLSX-RESULT.json) |
| Finance 격리 엔진 | [02ba2b1 / 범위](electron-host/02ba2b16fd73a7b46fb8a5efce933f551ec1723d/FINANCE-SCOPE.json) |
| 초기 모듈 render 목록 | [02ba2b1 / 목록](electron-host/02ba2b16fd73a7b46fb8a5efce933f551ec1723d/MODULE-MATRIX.json) — root 넘침 검사만 포함, 기능/품질 전체 PASS 아님 |

[초기 전체 캡처](electron-host/02ba2b16fd73a7b46fb8a5efce933f551ec1723d/README.md) · [저장·출력·AI 집중 캡처](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/README.md) · [이미지 IPC 캡처](electron-host/fc817920c7c917a6a40e81598fe657d46f1be72f/README.md)


### 최종 실제 위젯 / 합성 업무

[최종 캡처 전체](electron-host/aaad1cf8564c84814824198ca6a8c4e255f77312/README.md) · [실측 geometry](electron-host/aaad1cf8564c84814824198ca6a8c4e255f77312/WIDGET-HOST-SCOPE.json) · [타입 검사](electron-host/aaad1cf8564c84814824198ca6a8c4e255f77312/TYPESCRIPT-RESULT.json) · [프로세스 정리](electron-host/aaad1cf8564c84814824198ca6a8c4e255f77312/PROCESS-CLEANUP.json)

초기 창 — 실제 Windows runner의 1024×720 외곽 제한, 1008×681 Renderer. 운영 Desktop Surface가 아닌 일반 QA 창이다.

![최종 실제 WidgetFrame / 초기 창](electron-host/aaad1cf8564c84814824198ca6a8c4e255f77312/08-widgets-initial.png)

900×680 외곽 / 884×641 Renderer:

![최종 실제 WidgetFrame / 작은 창](electron-host/aaad1cf8564c84814824198ca6a8c4e255f77312/08-widgets-900.png)

### 저장·출력 및 실패 근거

![NEWSLETTER 실제 이미지 버전 비교 — 합성](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/03b-newsletter-comparison.png)

![공문 AI 실패 안내 — 합성 429](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/05-official-ai.png)

![미저장 할 일 종료 보호 실패 재현](electron-host/35156393ad8a6cd3076ebcdd664a369d3faf8434/last-e45e18ad81.png)

최종 상태: **CLOUD DONE — 개발 Host 및 증거 보존 / FAIL — D01 / BLOCKED — 운영 앱 CUA·운영 계정 / NOT RUN — 실제 AI·OCR·Clipboard·native dialog·전체 설치/업데이트·OS DPI 및 다중 모니터**. 제품 수정·신규 설치본·공개 Release·운영 feed·main 병합은 HOLD.
