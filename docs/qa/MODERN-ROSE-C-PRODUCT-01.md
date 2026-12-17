# Modern Rose C — 제품 반영 및 Renderer 검증
기준일: 2026-12-12 (KST)

사용자 승인 C안을 기존 제품 React 위젯에 적용했습니다. 정적 시안 HTML, 합성 데이터, 배경 이미지 또는 시안 설명 문구를 제품에 삽입하지 않았습니다. Windows 최종 패키징은 사용자 시각 검수 전까지 HOLD입니다.

- 제품 기준: `479f086ee08df64c43bc7d116e8c577bff214a61`
- 승인 디자인: `d66aa5e5efabdf5b7c72ea24f565471c4499425f`
- 검증 제품 Source: `72c000fdabdf5ef6d243247a041d3b6b78413bdb`
- 브랜치: `codex/desktop-widget-design-refinement`
- A/B/C 시안 및 이전 실패 증거는 보존했습니다.

## 반영 내용
| 위젯 | 적용 | 실제 기능 |
|---|---|---|
| 디지털 시계 | 큰 시간 숫자, 보조 초·날짜·브랜드, Cream/Rose | 기존 WidgetSession 실제 시각 |
| 오늘의 보건실 | 핵심 숫자 2개와 별도 D-Day 띠 | 기존 provider 집계·D-Day·오늘 일정 목록 |
| 월간 달력 | A 주별 구분선·종류/캘린더 색상, C 타이포그래피 | 기존 월 이동·날짜·+N·Google/BOGUNON/DESK 편집 경로 |
| 오늘의 보건업무 | 원형 체크·진행률·완료 구분·빈 상태 | 기존 추가·상세·완료/해제·완료 숨김·오류 처리 |

공통 Pretendard, Cream White, Soft Rose, 22–26px 라운딩, 읽기 쉬운 잉크색과 부드러운 그림자를 적용했습니다. 스타일은 Palette 4개 위젯에 한정합니다. Workspace의 기존 기본 variants, Compact Launcher 및 Dock은 유지합니다.

## 배치·데이터 보호
- 기존 12열 그리드와 registry 크기 제약을 재사용합니다. C 픽셀 비율은 기존 유효 그리드 단위로 대응합니다.
- 신규 프로필 또는 명시적 기본 배치 적용 시에만 C seed를 설정합니다. 기존 사용자 프로필을 자동 reset/migrate하지 않습니다.
- 기존 선택 필드 gridProfile에 알려진 값 `modern-rose-c`를 추가합니다. 버전1·업무 저장 구조·ID를 변경하지 않습니다. 의도적 편집 후에도 이 표시 밀도 표식을 보존하여 재시작 시 폭이 바뀌지 않게 합니다.
- 정확한 C seed만 기본 projection 대상으로 인식합니다. custom geometry는 C 기본 배치로 재해석하지 않습니다.
- 작업영역 viewport 높이에 따라 기본 간격/행 높이를 계산하며 Dock 공간을 남깁니다. 1024×720에서는 간격12px로 일정 제목과 +N에 필요한 높이를 확보합니다.
- 빈 업무 상태에서도 위젯 크기를 자동 축소하거나 저장하지 않습니다. 긴 목록만 내부 스크롤합니다.
- 기존 drag/resize/writeLayout/checkpoint 취소·재로드 구조를 재사용합니다.
- Google OAuth/Client/Scope/DPAPI, 학교 주소 자동 설정, BOGUNON 계정, 학교 초기 설정, 우리 보건실 9개 메뉴 및 업무 자료는 변경하지 않았습니다.
- 제품 canvas/background는 투명합니다. 캡처용 배경과 분류 워터마크는 QA 드라이버에서만 주입합니다.

## 검증 범위와 판정
최종 실행 결과 및 해시는 아래 증거 JSON/Actions를 기준으로 합니다. 실제 Google/BOGUNON 서버 CRUD 또는 Windows Electron 설치본 검증과 혼동하지 않습니다.

## 발견·수정한 항목
1. 기존 테스트 mock에서 실제 RGL `noCompactor` export를 누락해 suite 수집 실패. importOriginal을 유지하는 부분 mock으로 수정했습니다.
2. 기존 캘린더 테스트 두 건이 PC 날짜와 KST 날짜를 혼용하여 자정 경계에서 실패. 선택 날짜를 검증하는 fixture만 PC 날짜로 맞췄으며, 제품 날짜·시간대 규칙 및 명시적 KST 테스트는 변경하지 않았습니다. 깨끗한 기준 SHA에서도 같은 suite 실패와 두 실패를 별도 재현했습니다.
3. 기존 CSS specificity가 C 월 제목 크기를 덮어쓰는 부분을 C 범위 selector로 수정했습니다.
4. 작은 화면에서 요약 카드의 미세한 넘침과 달력 제목 공간 부족을 발견하여 기본 간격/요약 여백만 보완했습니다.
5. 긴 목록 자동화는 업무 번호가 아닌 실제 정렬 후 마지막 행 접근을 검사하도록 수정했습니다. 기존 업무 정렬 규칙은 유지합니다.
6. QA 지원 스크립트의 trailing whitespace를 diff 검사에서 차단하고 수정했습니다. 실패한 실행을 PASS로 바꾸지 않습니다.

## 남은 항목
- 실제 Windows Electron 투명 합성/네이티브 창·작업영역: NOT RUN.
- 실제 OS DPI 125%/150%, 다중 모니터: NOT RUN. DPR1의 브라우저 viewport 검증으로 대체하지 않습니다.
- 실제 Google/BOGUNON 인증 및 서버 CRUD: 이번 변경 Source에서는 NOT RUN. 보호 코드와 기존 증거를 재사용하며 합성 브리지 결과를 실연동 PASS로 승계하지 않습니다.
- 최종 Windows 패키징/설치·업데이트: NOT RUN / 사용자 시각 검수 전 HOLD.
- 사용자 시각 검수 후 승인된 통합 패키징을 한 번 수행할 후속 단계만 남깁니다. 이번 작업에서는 main·Release·운영 DB·OAuth 설정·SIGNAGE 트랙을 변경하지 않습니다.

## 최종 실행 증거
- Actions: https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48838110072 — SUCCESS
- Controller: `693c94747a1db0f797e1b7b2f3714f619261c1da`
- Source: `72c000fdabdf5ef6d243247a041d3b6b78413bdb`
- 환경: Windows Server 2025 GitHub runner, Node24, 실제 Production Vite Renderer / headless Chrome, locale ko-KR, Asia/Seoul, viewport DPR1.
- 실제 네이티브 Electron 또는 Windows 바탕화면 합성 화면이 아닙니다. 기존 React/providers를 실행하고 Preload 경계에만 합성 데이터·저장 응답을 공급했습니다. 실제 계정·자료·DPAPI Vault는 사용하지 않았습니다.
- [Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48838110072/artifacts/16553051079): 4484478 bytes
- Artifact digest: `sha256:e3b85c3a9d69c0b5e902128d43e03fdd826e1a46567b8213054e52f8e2b3b34d`
- 만료: 2027-03-12 02:36:18 KST (2027-03-11T17:36:18Z). 주요 PNG·결과 JSON·이미지 해시는 Git에도 보존합니다.

| 검사 | 결과 | 범위 |
|---|---|---|
| git diff --check, 보호 경로 diff | PASS | 고정 Source 대 기준 |
| 집중 회귀 | 102 PASS / 13 files | 위젯·데이터 경로·geometry·storage·창 간 갱신 |
| Main/Renderer/tests TypeScript | PASS | 각각 noEmit |
| Production Renderer build | PASS | 기존 Vite config·실제 alias·원본 lock·SheetJS0.20.3 재사용 |
| 1440×900 등록/빈 상태 | PASS | 겹침·화면 이탈·가로 넘침·카드 외부 스크롤 없음 |
| 1024×720 등록/빈 상태 | PASS | 같은 크기 유지, 기본 간격 축소, 제목·+N 표시 |
| 긴 업무20개 | PASS | 두 화면에서 실제 정렬 후 마지막 행 접근, 제목/추가/진행률 고정 |
| 기존 로컬 일정 생성·수정·삭제 | PASS (합성) | 실제 편집기/Provider 경유, 집계 갱신 |
| Google/BOGUNON/DESK 날짜 패널·Google 편집기 진입 | PASS (합성) | 원본 ID·출처별 라우팅; 실제 서버 CRUD 아님 |
| 업무 추가·완료/해제 | PASS (합성) | 실제 Provider 및 집계 즉시 반영 |
| 실제 RGL 마우스 이동·취소·저장·재로드 | PASS (브라우저) | 체크포인트 복원, custom 위치와 표시 밀도 유지 |
| resize·legacy/custom profile 보존 | PASS (집중 회귀) | 기존 GridLayout/geometry/storage 검사; 네이티브 마우스 resize는 NOT RUN |
| Runtime pageerror / 외부 HTTP 요청 | 없음 | 합성 local origin 외 요청 차단/검사 |
| 실제 Windows Electron·OS DPI·다중 모니터 | NOT RUN | 브라우저 캡처로 대체하지 않음 |
| Windows 최종 패키징 | NOT RUN / HOLD | 사용자 시각 검수 전 실행하지 않음 |

브라우저 시나리오 9개가 모두 PASS입니다. 이전 실패 실행(48834789932, 48835732545, 48836856288, 48837752149)은 원인·실패 증거를 그대로 보존합니다. 잘못된 controller 설정/지원 파일 검사 때문에 제품 검증 전에 종료된 실행도 최종 PASS로 표시하지 않습니다. 좁은 범위 검사만 재실행했으며 기존 전체 QA·운영 연동·설치 검증은 반복하지 않았습니다.

## 제품 캡처
모두 실제 빌드된 **제품 React Renderer + 합성 Preload** 화면입니다. 실제 Windows 설치본 화면이 아닙니다.

| 상태 | 1440×900 | 1024×720 |
|---|---|---|
| 등록 상태 | [PNG](modern-rose-c-product/C-PRODUCT-populated-1440.png) | [PNG](modern-rose-c-product/C-PRODUCT-populated-1024.png) |
| 빈 상태 | [PNG](modern-rose-c-product/C-PRODUCT-empty-1440.png) | [PNG](modern-rose-c-product/C-PRODUCT-empty-1024.png) |

- [긴 목록 마지막 영역](modern-rose-c-product/C-PRODUCT-long-list-1024.png)
- [실제 편집 모드](modern-rose-c-product/C-PRODUCT-edit.png)
- [이동한 custom 위치의 재로드 복원](modern-rose-c-product/C-PRODUCT-custom-restored.png): 재로드 후 브라우저 기본 흰 배경에서 촬영된 투명 Renderer. 사용자 배경을 변경한 결과가 아닙니다.
- 날짜 패널/Google 편집기 진입/1440 긴 목록 PNG까지 총10장은 Artifact에 포함합니다.
- [실행 결과 JSON](modern-rose-c-product/MRC-RENDERER.json), [이미지 SHA-256](modern-rose-c-product/PNG-SHA256SUMS.txt)

캘린더에는 기존 제품의 업무 날짜 projection도 포함됩니다. 따라서 독립 일정 외에 날짜가 있는 업무가 같은 날짜에 표시되고 +N이 시안보다 클 수 있습니다. 시안에 맞추려고 기존 업무를 필터링하거나 합성 데이터로 제품 기능을 대체하지 않았습니다.

## 실제 변경 파일
- `.github/workflows/modern-rose-product-renderer.yml`
- `DESIGN.md`
- `electron-p0/desktop-surface-protocol.ts`
- `electron-p0/main/desktop-surface-domain.ts`
- `electron-p0/renderer/palette/PaletteApp.tsx`
- `electron-p0/renderer/palette/main.tsx`
- `electron-p0/renderer/palette/modern-rose-layout.ts`
- `electron-p0/renderer/palette/modern-rose.css`
- `electron-p0/tests/desktop-surface-mode.test.ts`
- `electron-p0/tests/local-calendar-ui.test.tsx`
- `electron-p0/tests/modern-rose-layout.test.ts`
- `electron-p0/tests/modern-rose-widgets.test.tsx`
- `scripts/qa/modern-rose-product-renderer.mjs`
- `src/components/dashboard/DesktopWidgetLayout.test.tsx`
- `src/dashboard/storage.ts`
- `src/dashboard/types.ts`
- `src/widgets/CalendarWidget.tsx`
- `src/widgets/ClockWidget.tsx`
- `src/widgets/TodaySummaryWidget.tsx`
- `src/widgets/TodayTasksWidget.tsx`

이 목록 외에 본 보고서와 합성 캡처/검증 결과만 추가합니다. DESIGN.md에 승인 C 규칙과 보호 범위를 기록했습니다. 최종 보고서 commit은 위 Source와 제품 파일이 동일한 증거 보존용 후속 commit입니다. 원격 브랜치 ref를 다시 조회하여 결과 commit과 일치함을 확인합니다.

