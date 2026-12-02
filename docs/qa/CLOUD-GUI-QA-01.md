# CLOUD-GUI-QA-01 — Windows 실제 GUI 결과

2026-12-02 KST. **클라우드 GUI 범위 PASS / 전체 현장 검증 CONDITIONAL / 배포 HOLD**.

## 고정 제품과 실행 환경

- 시작 브랜치 `codex/windows-product-qa-01`, 시작 HEAD `c408742f56c510e113bb1dbe34ad9d9746e28b06`.
- 제품 Source SHA **`1d2069bd7d5379e16b2c6305d06d95e5f049dae2`**, beta.16 x64. 제품 파일 변경 없음.
- 기존 패키징 run [46771509403](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46771509403)의 artifact15554375057 재사용.
- Portable SHA-256 `8348A3162D764397165ED45C1AA3D985BF87D02336C21D1B4CCF71EBA0494C92`, 원본 ZIP digest `865142c1c38a9f0ea397b8c871d5a14f9bced48ec769eb108757f40ed8eea664` 대조 PASS. app.asar build-meta의 Source 및 dirty=false도 확인.
- Windows-2022 GitHub-hosted x64 runner, Node24.22.3, Playwright1.64.1. 기존 Portable에서 7z로 추출한 **원래 패키징 EXE/DLL/ASAR**를 실행했다. Portable wrapper 자체의 이중 클릭/압축해제 동작 시험은 아님.
- 실제 Electron45.2.1 Main/Preload/Renderer와 네이티브 창을 실행하고 Playwright Electron mouse/keyboard 입력·스크린샷을 사용했다. jsdom/브라우저에 컴포넌트를 별도 mount한 결과가 아니다. 실제 OS 데스크톱 PNG도 별도로 보존.
- 기존 workflow `.github/workflows/windows-product-qa-01.yml`에 QA-only job 추가. `[cloud-gui-only]` 실행들은 package job **SKIPPED**. 기존 빌드/타입/전체 단위/패키징/CLI 재컴파일 반복 없음. 공개 Release/main/integration 변경 없음.

## 실제 실행한 결과

| 범위 | 결과 | 실제 검증 / 한계 |
|---|---|---|
| 온보딩 | **PASS** | 환영→Desktop Palette 선택→계정 나중에 연결→완료 버튼 실제 클릭, 4단계 PNG, onboarding.json completed=true 확인 |
| Desktop Palette | **PASS** | 실제 창·바탕화면 위젯·Dock 진입/표시. native window handle 기록 |
| Dock | **PASS (검증 범위)** | Home, BOGUNON 클릭의 승인 주소 요청을 외부 shell fixture로 차단/기록, 업무 폴더 미등록 안내, 설정 실제 native 창 표시/닫기, 빠른 메모 열기·합성 입력·Escape, Home 복귀. 등록된 폴더의 실제 Explorer 실행은 **NOT RUN** |
| Google Calendar UI | **PASS — 합성 IPC** | UI에서 월간 위젯 추가, 합성 Google 일정 표시, 날짜 실제 클릭, 소형 nonmodal 일정 패널. 기존 Renderer/Preload 사용. Main의 상태/조회만 메모리 fixture로 공급; 실제 Google OAuth/JWT/API/개인 Calendar는 **NOT RUN** |
| 업데이트 카드 | **PASS — 합성 IPC** | 원래 Portable update gate unavailable 확인 후, 원본 update Renderer/Preload를 QA 전용 실제 BrowserWindow에 로드. available→받기→42% progress→취소→나중에 하기/숨김 실제 조작. 실제 네트워크 다운로드/서명 검증/installer/자동 종료 설치는 **NOT RUN** |
| 데이터 격리 | **PASS** | run ID별 D:\\a\\_temp\\cloud-gui-<run>-1 내 appData/userData/sessionData/TEMP 확인 후에만 조작. 실제 학교/사용자 데이터와 F: 원본 사용 없음. 합성 이메일은 fixture@example.test |
| 정상 종료 | **PASS** | app.close 요청 후 실제 runtime 경로를 정규화해 Win32_Process 조회. run46782531333 잔여0, 업데이트 집중 run도 cleanup 오류 없이 성공. 다른 사용자 프로세스 종료/강제 종료 없음 |

Calendar 및 업데이트의 **연결/서비스는 fixture**, 이를 표시·조작한 **Electron GUI는 실제 Windows**다. 화면 PASS를 실제 Auth/Google 통신/업데이트 다운로드 PASS로 표시하지 않는다. 실제 트레이 OS 클릭, OS DPI/혼합 모니터·현장 메모리/장치 검증도 NOT RUN.

## 실행 SHA와 증거를 분리

1. [run46782531333](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46782531333), controller **`f6fdea63f6606264cb020400c852dcc8573d1b10`**.
   - 온보딩/Palette/Dock/Calendar **PASS**. 당시 update-card는 QA VM dynamic-import 오류로 **FAIL**여서 전체 run은 RED/CONDITIONAL. 실패를 지우거나 전체 run을 성공으로 바꾸지 않는다.
   - 정상 종료/잔여 프로세스0. PNG13개.
   - [캡처·RESULT·SHA256SUMS artifact15557654825](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46782531333/artifacts/15557654825).
   - ZIP SHA-256 `9a5d2aab55fa345e3b62e24616ffb7984d852caac8a5eff330167a1b1628575c`.

2. [run46782907248](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46782907248), controller **`2761ace185e942134b060f7923ba9318364a7eb7`**, **SUCCESS**.
   - update-card만 **PASS**. 위4개 UI는 **NOT RUN / 기존 같은 제품 결과 재사용**으로 JSON에 명시. 온보딩 완료 marker는 새 격리 profile에 fixture로 준비했으며 온보딩 재검증이라고 세지 않는다.
   - Portable update gate 차단 확인, 실제 카드 진행률/취소/숨김, 정상 종료. PNG4개.
   - [업데이트 캡처·RESULT·SHA256SUMS artifact15557253000](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46782907248/artifacts/15557253000).
   - ZIP SHA-256 `0608740844e9b82b6b4f01d36197a8ce035ca7548af94db98a277b000218df0e`.

두 run의 제품 Source/Portable 바이트는 동일하며 controller 변경만 존재한다. 마지막 문서 커밋을 GUI 실행 Source로 재라벨하지 않는다. artifact는 2026-12-16경 만료 예정이므로 필요한 증거는 그 전에 내려받는다. profile/DB/토큰 파일은 업로드 범위에서 제외했다.

## 캡처 인덱스

위 artifact ZIP의 파일명 기준이며 단순 Cloud 로컬 경로만 제공하지 않는다.

| 화면 | 첫 artifact | 업데이트 artifact |
|---|---|---|
| 온보딩 | 01-onboarding-welcome.png, 02-onboarding-mode.png, 03-onboarding-account-deferred.png, 04-onboarding-complete.png | 재실행 안 함 |
| Palette/Dock | 05-desktop-palette.png, 06-dock-bogunon.png, 06b-dock-folder-unconfigured.png, 07-dock-settings.png, 08-dock-memo.png, 09-dock-home.png | 재실행 안 함 |
| 월간/날짜 패널 | 10-calendar-month.png, 11-calendar-day-panel.png | 재실행 안 함 |
| 업데이트 | 당시 QA 오류 / NOT RUN | 12-update-available.png, 13-update-progress.png, 14-update-cancelled.png |
| 실제 runner desktop | 15-windows-desktop.png | 15-windows-desktop.png |

총17 PNG (두 run의 desktop 캡처 포함). 개별 PNG hash/크기는 각 RESULT 및 SHA256SUMS에 있고 전체 archive hash는 위에 있다.

## QA 코드에서 자체 수정한 문제

제품 결함으로 판정된 사항은 없다. 다음은 추가한 QA 코드의 오류였으며 제품 보안 guard/assertion을 완화하지 않았다.

- 첫 [46780935768](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46780935768)와 대체 runtime 시도 [46781514030](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46781514030): 런처 attach timeout. Main은 QA root realpath를 요구하지만 controller가 profile 디렉터리를 미리 만들지 않았다. 디렉터리 생성 후 원래 EXE가 실행됐다. 단순 timeout만 늘리지 않았다.
- [46781992325](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46781992325): 실제 PNG13개 확보 후 종료된 Playwright 객체의 process() 재조회로 보고서 저장 중단. PID 사전 보관과 native process 경로 정규화로 수정. 이 run의 캡처를 독립 PASS 보고서 대체로 쓰지 않았다.
- update fixture: Playwright VM의 dynamic import 제한. app.getAppPath 기반 preload/loadFile을 사용해 해결하고 **해당 카드만** 재검증했다.
- 위젯 목록 닫기→편집 완료→날짜 클릭으로 실제 UI 조작 순서를 명확히 했다.

## 학교 PC 보호·미완료 현장 항목

학교 PC에 연결된 Windows 제어 도구가 없어 PID39536을 현재 실행 경로/시작시각으로 재식별하지 못했다. 따라서 **정상 종료 요청 NOT RUN**, 강제 종료 없음. 과거 PID 기록만 보고 다른 머신의 동일 PID를 종료하지 않았다. 기존 F: 증거·Portable·프로필과 학교 앱은 변경하지 않았다. 추가 로컬 Portable/빌드/패키징/RAM 반복 측정도 없다.

남은 항목은 학교 PC의 기존 QA 실행본 정상 종료 확인, 현장 OS DPI/혼합 모니터/실제 Explorer·트레이, 승인된 Google 계정 OAuth·실 Calendar 및 실제 업데이트 서명·설치다. 이번 캡처를 실계정/출시 승인으로 확대하지 않는다.

## Git 원격 보존

같은 `codex/windows-product-qa-01`에 정상 fast-forward Git ref 갱신만 사용했다. 변경 파일은 기존 Windows workflow, scripts/qa/cloud-gui-qa-01.mjs, 이 보고서3개뿐이다. CI에서 보호 제품 경로 diff=0와 clean checkout을 확인했다. 최종 보고서 커밋 뒤 원격 HEAD를 다시 확인한다. 이 채팅의 선택 Linux Cloud는 시작 대기 상태여서 로컬 worktree clean 확인으로 대신 주장하지 않았다; 저장/실행/증거 검증은 GitHub 연결과 Windows runner에서 수행했다.
