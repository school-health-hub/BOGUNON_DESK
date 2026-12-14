# 위젯 편집 실패 분석

## 기존 기록

- QA-02의 2차는 위젯 편집 클릭 후 ‘위젯 추가’ 대기에서 실패했다. 3차는 Windows 커서로 ‘위젯 추가’ 좌표까지 도달했으나 선택창을 확인하지 못했다. 두 시도 모두 해당 버튼에서 받은 Renderer 이벤트나 DOM 상태를 기록하지 않았다.
- QA-02는 선택창 가시성 확인 후에만 라이브러리 PNG를 저장하므로 당시 실패 지점의 PNG는 생성 경로에 도달하지 않았다. 기존 합성 화면은 다른 단계의 실제 실행 증거다. [QA-02 보고 및 증거 링크](https://github.com/school-health-hub/BOGUNON_DESK/blob/3931fc11a4d75847bbda754a82499178542ecf9d/docs/qa/b20-auto-qa-02/RESULTS.md)

## 관련 소스와 구분 방법

| 구간 | 확인 기준 |
|---|---|
| 편집 진입 | `PaletteApp`의 `beginEdit` 완료 뒤 `editing` 상태와 활성 ‘위젯 추가’ 버튼 |
| 입력 전달 | Windows 커서 입력과 포커스 후 Enter를 분리하고 trusted pointer·click·focus·key 이벤트를 기록 |
| 상태 및 렌더링 | ‘위젯 추가’의 `setLibraryOpen(true)` 후 선택창 DOM 수, 가시성, 중앙 hit-test, 좌표 및 조상 overflow/inert/z-index 기록 |
| 창 경계 | CSS는 오른쪽 고정 위치·최대 높이·스크롤을 지정한다. Compact와 Wide의 실제 창 viewport, 좌표와 DPI는 관측값을 사용 |
| 입력 경계 | Main의 `routePointer`는 화면 좌표를 창 bounds에 맞춰 hit-region과 비교한다. 창 소유 PID 검사는 Windows 입력의 대상만 확인하며 DOM 클릭 도달은 이벤트 기록으로 별도 확인 |

[Palette 상태·렌더링](https://github.com/school-health-hub/BOGUNON_DESK/blob/43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7/electron-p0/renderer/palette/PaletteApp.tsx) · [Main 포인터 라우팅](https://github.com/school-health-hub/BOGUNON_DESK/blob/43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7/electron-p0/main/desktop-surface-controller.ts)

## 판정 — Wide 포인터 경로의 제품 결함 재현

1. 변경 없는 beta.20 NSIS를 단일 Windows Runner 화면 1024×768, 100% 배율의 새 프로필에서 연다.
2. 학교 업무 시스템 런처가 표시되는 기본 배치에서 Compact와 Wide를 선택하고 위젯 편집에 들어간다.
3. Wide의 768×720 Palette에서 ‘위젯 추가’ 중앙인 Renderer (300,38)을 누른다. 버튼의 DOM bounds는 x=249.75–350.69, y=20–55이고 `disabled=false`다. 중앙 hit-test는 ‘학교 업무 시스템’의 span이며 trusted `pointerdown`과 `pointerup`도 학교 업무 시스템을 대상으로 했다. 라이브러리 DOM 수는 0이었다.
4. 같은 버튼을 포커스하고 Enter를 누르면 trusted click이 위젯 추가 버튼으로 들어가며, 라이브러리 DOM 하나가 x=128, y=76, 620×610 px로 표시됐다. Compact의 410×720 Palette에서는 중앙 (113,38)의 실제 마우스 클릭이 위젯 추가 버튼으로 전달됐고 라이브러리가 x=20, y=76, 370×610 px로 표시됐다.

학교 런처 `z-index:35`가 편집 제어 영역 `z-index:31`보다 높다. Wide에서 두 영역이 겹쳐 마우스 입력에 대한 DOM hit-test가 런처를 선택한다. 선택창 자체는 `z-index:40`이고, 정상적으로 열렸을 때 두 화면에서 bounds가 viewport 안에 들어온다. 이 관측에서는 DPI 환산 오류, 클릭 미전달, 선택창 렌더링 실패 또는 clipping이 원인이 아니었다. 이전 QA-02의 모든 타임아웃이 동일 원인이라고 소급 판정하지 않는다.

별도 제품 수정 승인 시 편집 모드의 제어 영역을 런처보다 높게 두되 라이브러리·확인 대화상자와의 순서를 유지하거나, 편집 모드에서 런처와 버튼이 겹치지 않게 배치한다. Compact·Wide의 중앙 및 가장자리 포인터 hit-test, 런처 기본 위치·사용자 저장 위치, 키보드, 라이브러리·설정 오버레이, 편집 종료 후 학교 바로가기를 집중 확인하는 범위다. 코드 수정은 수행하지 않았다.

1차 시나리오의 빠른 메모는 기본 높이 2이자 최소 높이 2다. 그 상태에서 ‘높이 −’ 이후 변화가 있어야 한다는 검정은 지원 범위와 맞지 않았다. 후속 높이 증가 시도에서도 배치상 높이 변화가 관찰되지 않았다. 크기 조절은 FAIL로 기록하며 이 관측만으로 별도의 제품 결함을 확정하지 않는다. [런처 레이어](https://github.com/school-health-hub/BOGUNON_DESK/blob/43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7/electron-p0/renderer/school-profile/compact-school-launcher.css#L1) · [위젯 크기 계약](https://github.com/school-health-hub/BOGUNON_DESK/blob/43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7/src/dashboard/widgetRegistry.tsx#L136) · [Compact 영수증·화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49325811426/artifacts/16775485210) · [Wide 영수증·화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49325811426/artifacts/16775825071)

Compact의 메모 드래그에서는 드래그 핸들에 Renderer 포인터 입력을 보냈으나 전후 좌표가 (211,422)로 같았다. 실제 Win32 커서로 이동 궤적과 드래그 종료를 확인한 증거는 없다. 크기 메뉴는 경계나 다른 위젯의 점유 영역을 침범하면 변경을 거부하는 계약이 있다. 이번 캡처에는 거부 안내나 충돌 후보를 대조한 증거가 없어 크기 실패를 이 계약에 따른 정상 거부로 확정할 수 없다. [크기 변경 코드](https://github.com/school-health-hub/BOGUNON_DESK/blob/43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7/electron-p0/renderer/palette/palette-ux-layout.ts#L24) · [Compact 후속 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49327262866/artifacts/16775586509)
