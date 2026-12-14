# B20-PRODUCT-FIX-01 제품 수정

제품 기준은 `43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7`이며, Wide 수정은 `4f73f2b19e9c012fe2053f16f6d1ea0c76287eb8`, Compact 수정 및 검수는 `f8736a200f6cccbb9707bc0ab92c8d620adbba23`다.

QA-03의 동일 Wide 좌표에서 Win32 클릭이 편집 버튼 대신 학교 업무 시스템에 도달했다. 같은 위치의 편집 버튼을 포커스하고 Enter를 누르면 선택창이 정상적으로 열렸다. 이 결과와 CSS를 대조하면 원인은 포인터가 겹치는 영역에서 편집 버튼의 분기까지 도달하지 못한 것이다. [동결된 Windows 원인 보고](https://github.com/school-health-hub/BOGUNON_DESK/blob/c631295a4c688d6c0641fae154a82742c7f9b709/docs/qa/b20-auto-qa-03/WIDGET-EDITOR-ROOT-CAUSE.md)

`electron-p0/renderer/palette/palette.css`에 편집 모드 전용 규칙 하나를 추가했다. 같은 Palette 스태킹 컨텍스트의 편집 컨트롤 31을 36으로 올렸다. 런처 35, 업무 도구 39, 위젯 선택창 40, 비모달/모달 공통 오버레이 600/700은 기존 값이다. 보기 모드의 편집 버튼과 수다리 영역은 기존 31이다. 확인창과 선택창의 위치 및 focus 처리는 기존 코드가 담당한다.

Compact에서 선택 카드 옆에 메뉴를 놓을 공간이 부족하면 기존 메뉴 좌표가 카드 쪽으로 잘려 핸들의 터치 영역을 덮을 수 있었다. 두 측면이 모두 좁으면 카드 아래 또는 위의 빈 공간을 사용하고, 배치는 화면을 그리기 전에 계산한다. 메뉴 레이어와 저장 geometry는 기존 계약을 유지한다.

저장 위치·소유권·기본 레이아웃, Main의 OS 포인터 라우팅, 학교 시스템 브라우저 실행, Palette Only와 Preload는 기존 코드로 유지된다. QA용 상태 및 입력 기록은 실제 제품에 포함하지 않는다.

## 변경 파일

- 제품 런타임: `electron-p0/renderer/palette/palette.css`, `electron-p0/renderer/palette/PaletteApp.tsx`, `electron-p0/renderer/palette/palette-ux-layout.ts`.
- 테스트: `electron-p0/tests/calendar-measured-layout.test.tsx`, `final04-layout.test.ts`, `local-events.test.ts`, `local-tasks-store.test.ts`, `settings-bootstrap.test.tsx`, `src/widgets/CalendarWidget.test.ts`. 이 변경은 승인된 QA-FIX-01의 테스트 전용 커밋에서 가져왔다. `electron-p0/tests/palette-ux-layout.test.ts`에는 메뉴 위·아래 배치와 크기 한계 회귀를 추가했다.
- QA 실행기: `scripts/qa/b20-qa-fix-01-suites.json`, `scripts/qa/b20-qa-fix-01.mjs`, `scripts/qa/b20-widget-editor-renderer.mjs`, `scripts/qa/modern-rose-product-renderer.mjs`, `.github/workflows/b20-widget-editor-regression.yml`. QA-02·03의 전체 이력은 합치지 않았다.
