# BETA16-GENERAL-FINAL-03 — 사용자 현장 검수 기반 최종 UX
2026-12-07 KST. **공개 출시 HOLD: 사용자 최종 화면 확인과 공개 승인 전입니다.**

## Source와 범위
- 브랜치: release/beta16-general-no-google
- 출발 HEAD: f04eef6f2857145ae42fe1c42bebb1943e052368
- 이전 제품: 7d3a67acd998ceae0661e7ef77af7d28d9d051a9
- 최종 제품 Source: `76628e322b3faea35b2028aed43aee6b924c9b02`
- 제품 검증 Source: ba154c56aa01500a41ba8f59c660aa63e02c3008. 최종 Source와 제품 파일의 Git diff=0을 확인하여 집중 테스트를 재사용했습니다.
- 정식 integration/main, OAuth 심사 후보, Google Cloud, Secrets, Draft, latest, 업데이트 피드, MSIX 트랙은 변경하지 않았습니다.
- 작업 공간 실행은 사용할 수 없어 GitHub 연결 및 기존 Windows Actions 경로를 사용했습니다. 학교 PC에서 빌드·설치·프로필 변경을 하지 않았습니다.

## 원인과 수정
| 문제 | 원인 | 최종 수정 |
|---|---|---|
| 최초 Palette 검은 배경 | native ready-to-show만으로 데이터·글꼴 준비 이전에 창 표시 | native 준비와 renderer의 글꼴/2개 렌더 프레임 준비를 모두 만족한 뒤 표시. HTML head에 투명 배경을 선적용. 고정 대기나 GPU 전역 비활성화 없음 |
| 팝업 때 바탕화면 회색화 | 일반 모달의 화면 전체 dim 스타일 공유 | Desktop Palette에만 배경/blur 제거 및 팝업 입력 영역 유지. Workspace 모달의 포커스·Tab·Escape·취소 정책은 유지 |
| 일정 연속 등록 불편 | 저장 후 새 일정 ID를 선택하여 상세로 전환 | 실제 저장 성공 후 동일 날짜 목록으로 복귀. 추가 버튼 유지. 실패 시 입력 유지. BOGUNON 연결 안내는 접힌 간단 안내로 변경 |
| ISO/UTC 원문 표시 | 저장용 audit 값을 그대로 출력 | 화면에서만 사용자 환경의 날짜·시간으로 표시. 원본 UTC 값과 KST 일정 저장 규칙은 유지 |
| 종일 일정 겹침 경고 | 종일을 24시간 interval로 시간 일정과 함께 비교 | 종일 참여 쌍 제외, 시간 일정만 반개방 구간으로 검사, 자기 자신 제외. 인접 시각·여러 날·자정 경계 회귀 확인 |
| 할 일 추가 시 전체 창 표시 | Palette가 local-tasks 전체 도구를 호출 | 기존 Task Store/CAS를 쓰는 독립 등록 팝업. 저장 성공 후 닫고 양 창에 payload 없는 변경 알림. 전체 할 일 관리는 그대로 유지 |
| 완료한 오늘 업무 누락 | 오늘 마감 항목을 completed 상태일 때 배제 | 오늘 수행/마감 항목 집계에 완료 포함. 알려진 과거 완료일은 기존 기준 유지, 로컬 완료 시각 필드 신규 생성 없음. 미완료 우선·완료 해제·총 건수/남은 건수 분리 |
| 완료 숨김 | 사용자 선택 부재 | 기본은 완료 항목 표시. 사용자가 해당 위젯에서 숨김을 선택할 수 있으며 집계는 유지. 새 저장 설정/DB 필드 없음 |
| 메인 홈이 개발용 화면처럼 보임 | 단순 버튼 나열과 기본 카드 | Soft Rose Glass/Bento 기반 브랜드·날짜·빠른 추가/꾸미기·오늘 현황·일정/할 일·6개 업무 카드. 실제 기존 도구 경로 사용, MY FINANCE 포함. custom Workspace 배치는 강제 전환/초기화하지 않음 |
| 메모 이중 제목/카드 | SurfaceDialog 안에 Panel 제목/카드 중복 | 기존 메모 편집기와 저장 기능에 compact 표현만 추가. 한 개 제목, 노란 메모지, 통일된 저장/복사/비우기/업무 보내기. 명시적 저장 유지 |
| 위젯 확대 시 경계 이탈 | custom grid의 최소 행 높이 및 40행/자동 재배치가 workArea보다 커질 수 있음 | Palette만 workArea DIP 기반 지표/행 경계 및 bounded 조작. 다른 위젯을 밖으로 밀지 않도록 충돌 시 안내. 저장 geometry는 읽기 시 수정하지 않고 편집 저장만 반영 |
| 작은 할 일 위젯의 세로 제목/가림 | 제목과 추가 버튼 폭 경쟁, 필터 줄과 기본 컨트롤 높이 | 좁은 Palette 카드에서 제목 한 줄·접근 가능한 + 버튼·진행률/필터 높이 정리. 실제 체크·해제와 마지막 목록 접근 검증 |
| 내부 구현 중심 문구 | Electron/로컬 업무 등 용어 노출 | 할 일 관리/새로고침/새 할 일/이 PC에 저장 등으로 정리. 개인정보 주의와 온라인/로컬 구분은 유지 |

Main/Palette 모두 동일한 기존 개인 Task Store를 사용합니다. 추가한 Task load/save/changed는 기존 Main/Palette sender/frame/URL 검증을 사용하며 generic IPC나 다른 업무 API를 Palette에 노출하지 않았습니다. 권한·DB 스키마·저장 버전·Finance 암호화·Google OAuth 보안은 바꾸지 않았습니다.

## 집중 검증
- [출시 전 검증 47757551037](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47757551037): **18파일 99 PASS**.
- Electron Main/Preload/Renderer/테스트 strict TypeScript, production build, git diff --check PASS.
- lint 스크립트 없음: 성공으로 표시하지 않았습니다. Tauri 전체/루트 전체 테스트는 반복하지 않았습니다.
- Local Event 저장·CAS·손상/실패·응답 유실·중복 요청·타임존, 겹침 규칙, 연속 3건 저장, Task 등록 실패·취소·중복 submit·완료/해제/외부 변경 알림, popup 포커스 및 메모 150% 기존 Dock 지오메트리 회귀 포함.
- Windows 실제 리허설(패키징 전 실행) 7/7 PASS, 정상 종료 잔여 0. 이것을 패키지 실행 PASS로 대체하지 않았습니다.

## 최종 패키지 및 실행 결과
[최종 Windows run 47758188058](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47758188058) SUCCESS. Source 76628e322b3faea35b2028aed43aee6b924c9b02, dirty=false, ASAR·native CLI 5개·OCR·Finance 포함, Google Calendar 제외 확인.

| 파일 | bytes | SHA-256 |
|---|---:|---|
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196100058 | `936BF3BD4851F0A4F2C2141BAB890DFA15EFD09E6A51426E203C423C4AA3A5FE` |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214990628 | `637906AA23F9F508FEA47680D40C848F8A384F13007A5075F2B3E3D81022B60B` |

두 EXE 모두 Authenticode NotSigned. 암호화 전 ZIP SHA-256 F478D5BF9F08CEC89E896B694FECB29E1D00FBA143893228DB7B00E0F8819716; 암호문 SHA-256 C7D32F237F163604D120238C24C9284D30B44DF33A3AFDFC1CE2CDAE7FD290D9.

## 실제 Windows GUI
자동 시나리오 7/7 PASS, 실제 Portable 정상 종료와 잔여 프로세스 0개. 종일 3건 연속 등록, 시간 겹침/인접/취소, 같은 날짜 목록, 팝업 밖 합성 배경 유지, 독립 Task 등록·완료/해제·건수, 메모 저장/재열기, 창 간 일정 반영, geometry 저장/취소/재시작 검증.

**육안 검수는 PARTIAL입니다. 자동 PASS를 화면 전체 품질 PASS로 해석하지 않습니다.** 첫 native 캡처 02-first-visible-0.png에서 Palette 위치에 큰 흰 사각형이 있으며 다음 캡처에서는 투명 배경으로 전환됩니다. 검은색 표본 없음은 PASS지만 첫 표시 깜빡임 해결은 미완료입니다. 또한 실제 1024×720 workArea의 초기 캡처에서 월간 달력과 요약 카드 겹침 및 달력 내부 가로 스크롤이 보입니다. 새 Workspace 캡처에서 빠른 추가 버튼 대비도 최종 육안 확인이 필요합니다. 공개 전 남은 UI 결함으로 보존하며 사용자 확인만으로 해결된 것으로 바꾸지 않습니다.

## 설치·데이터 호환성
실제 beta.15 NSIS 설치 후 합성 일정·할 일·메모·Finance·위젯·appearance·Dock 7영역을 생성했습니다. 새 NSIS 인플레이스 업데이트, 재실행, 동일 버전 재설치, 제거 후 재설치에서 7영역 값 일치 PASS. 합성 snapshot SHA-256 fb83be3d62558495aeb373d6489c2ea62b22216c96f2a11579c6571c62a435c2. 단계별 잔여 프로세스 0개 및 최종 QA 앱/등록 정리 PASS. 동일 Windows 사용자와 명시적 격리 QA userData의 결과이며 임의 운영 프로필·PC 이전을 보증하지 않습니다. 서명된 자동 업데이트는 NOT RUN.

## 캡처와 증거
[실제 화면 인덱스](../release/beta16-general/SCREENSHOTS.md). 원본 PNG 5장을 Git에도 보존했습니다.

- [암호화 후보](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47758188058/artifacts/16032708110): 만료 2026-12-21 14:48:55 KST, artifact ZIP SHA-256 131972a7b49a0c80b4ef72d3c3f321ca72d0ca4c47bc1ef2ab26053646639816.
- [Windows 화면·JSON·로그](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47758188058/artifacts/16033660662): 만료 2027-01-06 14:50:53 KST, artifact ZIP SHA-256 66c61b9e5541e78b05584035efd7a9ae530ca89dd56ab753de2cd556bc7ce21d.
- [기존 증거 읽기 전용 추출 run](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47759619554): 원본 체크섬 대조 후 합성 화면만 추출. 빌드/QA 반복 없음.

Windows runner는 Windows Server 2025 x64입니다. 실제 Electron 창과 Windows desktopCapturer를 사용했으며 브라우저 Mock이 아닙니다.
측정된 화면은 1024×768, workArea 1024×720, scaleFactor=1입니다. 900×680은 이 화면 내 창 검증, 1280×800은 Electron window bounds/렌더러 캡처 검증이며 실제 물리 모니터 해상도 1280×800 시험으로 확대 해석하지 않습니다. 최대화도 캡처했습니다.
초기/팝업 투명도는 합성 단색 배경 창 위의 실제 OS 합성 화면을 표본 측정했습니다. 이 배경은 제품 디자인이나 사용자 데이터가 아닙니다.
OS DPI 125%·150%, 다중 모니터, 학교 PC GPU/드라이버 별 첫 표시, 현재 Source의 Hosted/운영 로그인·외부 서비스 실호출은 NOT RUN입니다. 이전 Source의 실연동 근거는 역사적 증거로 유지합니다.
메모 검증은 동일 팝업 저장·닫기·재열기 및 앱 재시작 복원 경로이며, 여러 창에서 동시 메모 편집하는 충돌 시나리오는 별도 미검증입니다.

## QA에서 보완한 항목
- RTL ByRole 옵션과 표시 문구 변경에 맞춰 테스트를 조정하고, 동일 텍스트가 있는 로컬/온라인 새로고침과 빈 목록을 정확한 영역에서 검사했습니다.
- Windows getBackgroundColor는 RGB를 반환하므로 alpha 문자열을 투명도 증거로 사용하지 않았습니다. 실제 OS 합성 픽셀로 검사했습니다.
- 비동기 onboarding 숨김과 편집 취소 저장이 완료된 뒤 상태를 확인하도록 controller를 보완했습니다.
- 위젯 크기 변경은 모서리 실제 드래그, 취소 및 저장·재시작으로 확인했습니다. 강제 클릭으로 통과시키지 않았습니다.
- 실패한 초기 run은 삭제하지 않고 보존했습니다. 일반 결함은 승인 범위 안에서 수정했으며 중간 후보 EXE를 만들지 않았습니다.

## 보호 상태 및 공개
MY FINANCE, BOGUNON 계정과 온라인 일정, 기존 도구, 로컬 일정·Task·Memo·settings 저장 구조 유지. Google Calendar UI/인증 시작/IPC/동기화 요청은 계속 비활성이고 제품 OAuth 파일은 포함하지 않습니다. 기존 Google 파일을 삭제·초기화하지 않습니다.
초기 증거와 비교해 main b44c6c64, OAuth 심사 후보 a0e9486e 및 Draft 468583871의 Source0d308296/태그/8개 asset을 보존했습니다. 자동 업데이트 피드를 바꾸지 않았고 이번 후보를 게시하지 않았습니다.
**기술 QA와 별개로 공개 출시는 HOLD입니다.** 사용자가 새 화면과 미서명 beta 위험을 확인하고 기존 Draft 교체/공개를 승인하기 전에는 게시하지 않습니다.

## 변경 파일
- `.github/workflows/desktop-starter-preset-qa.yml`
- `electron-p0/local-events.ts`
- `electron-p0/main/desktop-palette.ts`
- `electron-p0/main/desktop-surface-controller.ts`
- `electron-p0/main/local-tasks.ts`
- `electron-p0/main/main.mts`
- `electron-p0/preload/palette-preload.cts`
- `electron-p0/preload/preload.cts`
- `electron-p0/protocol.ts`
- `electron-p0/renderer/P0App.tsx`
- `electron-p0/renderer/QuickMemoSurface.tsx`
- `electron-p0/renderer/WorkspaceStart.tsx`
- `electron-p0/renderer/adapters/GridLayout.tsx`
- `electron-p0/renderer/adapters/PersistentMemo.tsx`
- `electron-p0/renderer/local-calendar/LocalCalendarPanel.tsx`
- `electron-p0/renderer/local-calendar/calendar.css`
- `electron-p0/renderer/local-calendar/calendarPresentation.ts`
- `electron-p0/renderer/local-tasks/LocalTaskComposer.tsx`
- `electron-p0/renderer/local-tasks/LocalTasksPanel.tsx`
- `electron-p0/renderer/local-tasks/LocalWorkspaceProvider.tsx`
- `electron-p0/renderer/local-tasks/task-composer.css`
- `electron-p0/renderer/palette/PaletteApp.tsx`
- `electron-p0/renderer/palette/index.html`
- `electron-p0/renderer/palette/main.tsx`
- `electron-p0/renderer/palette/palette-ux-layout.ts`
- `electron-p0/renderer/palette/palette.css`
- `electron-p0/renderer/quick-memo-surface.css`
- `electron-p0/renderer/workspace-start.css`
- `electron-p0/tests/desktop-palette-lifecycle.test.ts`
- `electron-p0/tests/final03-task-composer.test.tsx`
- `electron-p0/tests/final03-ux.test.ts`
- `electron-p0/tests/local-calendar-ui.test.tsx`
- `electron-p0/tests/local-events.test.ts`
- `electron-p0/tests/local-tasks-preload.test.ts`
- `electron-p0/tests/local-tasks-selectors.test.ts`
- `electron-p0/tests/local-tasks-ui.test.tsx`
- `scripts/release/beta16-final03-gui.mjs`
- `scripts/release/beta16-final03-images.ps1`
- `scripts/release/beta16-final03-inspect.mjs`
- `scripts/release/beta16-final03-install.ps1`
- `scripts/release/beta16-final03-installed-probe.mjs`
- `scripts/release/beta16-final03-portable.mjs`
- `src/components/dashboard/DesktopWidgetLayout.tsx`
- `src/components/desktop/DesktopPanelContext.tsx`
- `src/components/desktop/QuickMemoEditor.tsx`
- `src/widgets/TodaySummaryWidget.tsx`
- `src/widgets/TodayTasksWidget.test.tsx`
- `src/widgets/TodayTasksWidget.tsx`
- `src/workspace-data/workspaceDataAdapter.ts`


## 최종 판정
**HOLD** — 구현·집중 테스트·패키징·설치 데이터 보존은 완료했으나, 실제 화면에서 초기 흰 프레임과 작은 workArea 초기 배치 겹침이 남았습니다. 이 작업 전체를 완료/PASS로 선언하지 않습니다. 자동 7/7 PASS와 별개로 남은 결함의 수정·동일 후보 영향 검증이 필요합니다. Draft 교체 및 공개 승인도 미수행입니다.
