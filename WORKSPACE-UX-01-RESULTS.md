# WORKSPACE-UX-01 RESULTS

## 고정 Source

- 독립 구현 Base: `ffbe1addd2c64b4c5d580d03404727e88602a415`
- 제품 Source: `a4569ee0e68491806c5b72a52613e31aaa9a7c5c`
- RC 패키징 Source: `7fd3ddc6b2f87a73712c63d7e87dedc4e63c1356`
- 보호 RC HEAD: `fa48787c59628cdc9383c8002dbe614e435b3523`
- AUTO-QA-01 HEAD: `03209da72e54764501bfcf6e83add732237a284a`
- SUDARI-UX-02 제품 후보: `1c1216e2` (`feature/sudari-practical-assistant` 제품 커밋)
- SUDARI-UX-02 보존 HEAD: `1cb43271df76393865712d09468459bf9a0458f5`

## 구현 결과

- 폭 설정은 `desktop-surface.json`의 선택적 `workspaceWidth` 필드로 분리했다. 필드가 없는 기존 사용자는 기존 폭 계산을 유지한다.
- Compact 40%, Standard 55%, Wide 75%, Full Workspace 최대 가용 폭을 모니터 workArea DIP 기준으로 계산한다. shared 배치는 iconSpace를 상한으로 적용하며 제한 가능성을 UI에서 안내한다.
- 폭 변경은 profiles, widget layout/좌표, visible, ownedWidgetIds, dormant, dockProfileKey, boardPlacement를 변경하지 않는다. `너비만 초기화`와 기존 `기본 배치 복원`을 분리했다.
- Modern Rose C의 1050 DIP 그리드 상한을 제거했다. Palette BrowserWindow, Renderer 12열 그리드, CSS 변수 및 학교 런처 계산은 같은 viewport 폭을 사용한다.
- 유효한 legacy `mode:'window'`는 시작 시 오직 mode만 `palette`로 저장한다. 일반 창 복구/업무 창 열기 메뉴를 제거했고 트레이·중복 실행 복귀는 Palette 복원을 사용한다.
- 기존 업무 BrowserWindow는 설정과 개별 업무 도구 호스트로 계속 재사용한다. Palette preload 권한은 기존 제한 범위를 유지한다.
- Palette 시작 실패는 기존 자료를 보존한 채 `다시 시도` 또는 WorkExitCoordinator 경유 `종료`를 제공한다.
- 기존 일반 Dashboard Source는 삭제하지 않았다.

## 검수 판정

| 항목 | 판정 | 결과/제약 |
|---|---|---|
| Main TypeScript | PASS | `npx tsc -p electron-p0/tsconfig.json` |
| Renderer TypeScript | PASS | `npx tsc -p electron-p0/tsconfig.renderer.json` |
| 집중 계약 검사 | PASS | 5 files, 55 tests |
| Renderer production build | PASS | `npx vite build --config electron-p0/vite.config.ts` |
| 단일 Electron build | PARTIAL | Main/Renderer 및 번들 단계 통과 후 기존 `tsconfig.tests` Node 24 `BodyInit` 타입 오류에서 중단 |
| 전체 Electron test 진입점 | BLOCKED | Cloud 이미지에 Cargo가 없어 `prepare-tests.mjs`가 시작 전 중단 |
| 전체 Vitest 직접 실행 | BLOCKED | Rust/native helpers 및 Electron binary 부재로 무관 테스트 다수 실패; 반복하지 않음 |
| 기존 Compact 배치 보존 | PASS | 선택적 필드 및 불변 profile/layout 계약 검사 |
| 네 폭 프리셋/복원 | PASS | 경계 단위 검사 및 Cloud 시각 측정 |
| Wide 실제 확장 | PASS | 1920 workArea에서 창 1440 DIP, Renderer grid 1408 DIP; 기존 1050 상한 초과 |
| Drag·Resize 회귀 | PASS | 기존 12열 RGL 경로 유지, Modern Rose layout 집중 검사 통과 |
| 기존 window 설정 전환 | PASS | mode-only migration 정적 계약 검사 |
| 최초 실행/일반 재실행/트레이/중복 실행 | PARTIAL | 코드 및 기존 instance tests PASS; Electron Host 관측은 BLOCKED |
| Palette 생성 실패/재시도/종료 | PASS | 실패 gate를 유지하고 재시도/guarded exit 계약 추가 |
| 미저장 업무·설정/C01 보호 | PASS | WorkExitCoordinator 및 기존 settings/tool handoff 경로 유지; 신규 직접 종료 없음 |
| Common AI Safety/DESK17 | PARTIAL | 관련 Source 무변경 및 preload 경계 검사 PASS; native 전체 회귀 BLOCKED |
| Windows 로그인 자동 시작/실제 DPI/물리 다중 모니터/업데이트 후 기동 | NOT RUN | Cloud Linux에서 실제 관측 불가; Windows workflow 후속 실행 필요 |

## 폭 측정 (1920 × 1040 DIP, iconSpace 25%)

| 프리셋 | 요청 | 실제 창 | Renderer grid | 제한 |
|---|---:|---:|---:|---|
| Compact | 768 | 768 | 736 | 없음 |
| Standard | 1056 | 1056 | 1024 | 없음 |
| Wide | 1440 | 1440 | 1408 | 없음 |
| Full Workspace | 1920 | 1440 | 1408 | 아이콘 보호 상한 |

원본 측정은 `docs/qa/workspace-ux-01/measurements.json`에 있다. PNG는 Cloud Linux Chromium 시각 측정 harness 결과이며 Windows native PASS 증거가 아니다.

## 화면 증거

- `docs/qa/workspace-ux-01/compact-1920x1040.png`
- `docs/qa/workspace-ux-01/standard-1920x1040.png`
- `docs/qa/workspace-ux-01/wide-1920x1040.png`
- `docs/qa/workspace-ux-01/full-1920x1040.png`

## AUTO-QA-01 재사용

- 원본 운영 문서/실행기: `03209da72e54764501bfcf6e83add732237a284a:docs/qa/AUTO-QA-01.md`, `scripts/qa/auto-qa/run.mjs`
- 이 브랜치 집중 workflow: `.github/workflows/workspace-ux-01.yml`
- Actions PASS: `https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49207014686`
- Artifact: `workspace-ux-01-linux` / `workspace-ux-01-windows`, 만료 `2027-01-13 12:41 KST` (GitHub API `2027-01-13T03:41:40Z`).

## 남은 출시 검수

Windows runner에서 실제 Electron Host의 최초 실행, 재실행, 트레이, 중복 실행, 실패 주입, 설정/업무 도구 handoff를 관측한다. 실제 Windows 자동 시작, OS DPI, 물리 다중 모니터, 업데이트 후 다음 기동은 관측된 항목만 PASS로 승격한다. SUDARI-UX-02 통합 후 C01·미저장 작성·공통 Main/Preload 충돌을 함께 재검수한다.
