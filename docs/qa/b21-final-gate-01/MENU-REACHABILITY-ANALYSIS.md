# GATE-A · Compact 메뉴 위치 갱신

## 동결 재현

Compact 410×720, 빠른 메모 크기 6×4, 선택 유지 중 검수 IPC로 y=7→3을 적용했을 때 메뉴가 (120,190)에 남았다. 카드는 (120,234)로 이동해 핸들이 가려졌고, 700ms 이후에도 동일했다. 다시 선택하면 정상화됐다. 일반 Win32 가로·세로 이동과 사방 여유가 없는 큰 위젯은 별도 시험에서 PASS였다. 해당 PASS 및 IPC FAIL을 함께 유지한다. [동결 FAIL](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49337253783/artifacts/16781243413) · [동결 Win32 PASS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49337681171/artifacts/16780774343)

## 실제 상태 변경 경로

| 경로 | 분석 |
|---|---|
| 선택 유지 중 geometry 쓰기 | 검수의 `electronPalette.writeLayout`은 실제 Palette 전용 preload IPC다. Main이 sender·layout을 검사한 뒤 프로필에 저장하고 surface-changed를 알린다. 정상 `persist`도 같은 IPC를 쓴다. 단, 테스트에서 임의 좌표를 직접 쓰는 조작과 GUI에서 그 좌표로 이동하는 절차는 구분한다. |
| 정상 배치 정리·크기 변경 | 배치 정리, 크기 변경, 화면 안으로 가져오기는 `persist`로 들어가며 선택을 지우지 않는다. 드래그 종료 역시 `updateLayout`→`persist`로 진입하나 RGL 내부 좌표가 미리 이동해 메뉴 측정 타이밍이 외부 갱신과 다를 수 있다. |
| 기본 업무 배치 | 완료 후 `setSelected(null)`을 호출해 선택 메뉴를 닫는다. |
| 너비 프리셋과 화면 배치 설정 | 제품 Main에서 편집 체크포인트가 하나라도 있으면 `setWorkspaceWidth`, `placeBoard`를 거절한다. 따라서 설정의 프리셋·배치 변경은 편집 종료가 선행된다. |
| 연결·작업 영역 변경 | 브라우저 창의 `resize`와 별개로 Main은 `display-added/removed/metrics-changed`에서 `reconcile`한다. 기존 프로필이면 창 bounds와 surface를 갱신할 수 있고, 창 교체 시 기존 선택은 소멸한다. 선택 유지 상태에서 Windows 작업 영역이 변해 같은 창이 재사용되는 경로는 코드상 가능하며 실제 물리 전이는 NOT RUN이다. |
| 다른 설정 창 | 설정 표시 중 Palette는 inert가 되며 메뉴를 숨긴다. 너비·배치 쓰기는 Main의 편집 가드를 거친다. 다른 창의 데이터 설정 알림은 기존 surface 재조회 경로로 들어온다. 다른 창이 동일 선택 카드의 geometry를 바꾸는 사용자 조작은 이번에 확인하지 못했다. |

[Palette 코드](https://github.com/school-health-hub/BOGUNON_DESK/blob/47b7839277336e0039fa0afd8c2216c1c8d51916/electron-p0/renderer/palette/PaletteApp.tsx#L82) · [Main 가드 및 topology](https://github.com/school-health-hub/BOGUNON_DESK/blob/47b7839277336e0039fa0afd8c2216c1c8d51916/electron-p0/main/desktop-surface-controller.ts#L50) · [Main layout IPC](https://github.com/school-health-hub/BOGUNON_DESK/blob/47b7839277336e0039fa0afd8c2216c1c8d51916/electron-p0/main/desktop-surface-controller.ts#L222)

## 원인과 최소 수정안

PaletteApp의 `useLayoutEffect`는 부모 layout/surface/선택 변경과 window resize에서만 좌표를 다시 잰다. RGL이 적용하는 실제 transform이 뒤따르면 부모 측정값이 이전 위치일 수 있다. adapter의 ResizeObserver는 그리드 폭을 갱신하며, Palette의 ResizeObserver와 style MutationObserver는 hit-region을 재발행한다. 어느 옵저버도 선택 메뉴의 측정 함수를 호출하지 않는다. 따라서 카드가 실제로 이동한 뒤 부모 의존성이 다시 바뀌지 않으면 메뉴가 오래된 좌표를 유지할 수 있다. [Grid adapter](https://github.com/school-health-hub/BOGUNON_DESK/blob/47b7839277336e0039fa0afd8c2216c1c8d51916/electron-p0/renderer/adapters/GridLayout.tsx)

차기 수정은 현재 위치 함수와 z-index를 유지하고, 선택 카드의 실제 style transform과 카드·메뉴 크기를 기준으로 재측정하는 데 한정한다. 선택 카드/메뉴 노드에만 observer를 붙이고 실제 레이아웃 뒤 animation frame으로 합친다. 좌표가 같거나 선택 대상이 사라진 경우 쓰기를 생략하며 선택 종료 시 observer와 예약 작업을 정리한다. 최초 표시의 기존 layout effect는 보존한다.

재현 테스트는 선택을 유지한 채 GUI의 배치 정리 또는 승인된 geometry 쓰기를 적용하고, 카드의 최종 위치·메뉴 좌표·핸들 hit-test를 비교한다. 재선택 때의 좌표를 대조군으로 사용한다. 초기 선택, 일반 Win32 이동, 메뉴가 사방에서 부족할 때, 한 창을 유지한 작업 영역 변경, 편집 종료 시 observer 정리를 회귀에 포함한다. 런타임 파일은 수정하지 않았다.

## 정상 배치 정리의 별도 입력 충돌

Windows 설치본에서 Compact 메모를 선택하고 실제 Win32로 ‘배치 정리’를 눌렀다. 카드가 (120,422)에서 (28,72)로 이동했다. 메뉴는 (28,288)로 재계산됐고, 편집을 끝내고 다시 선택해도 같은 메뉴 좌표였다. 따라서 이 조작에서는 이전 메뉴 좌표 잔류가 재현되지 않았다. 다만 정리 직후와 재선택 뒤 모두 핸들 중앙을 **상단 편집 제어 영역 `.palette-edit-controls`가 가렸다**. 이 조작은 일반 사용자가 실행할 수 있다. 메뉴 측정 결함과 별도로, Compact에서 편집 버튼이 여러 줄로 줄바꿈될 때 실제 카드 핸들이 편집 제어 영역에 들어오지 않도록 상단 편집 제어 영역의 측정값과 카드 시작 지점을 대조해야 한다. 이전 학교 런처 클릭 회귀를 깨뜨릴 수 있는 역방향 레이어 변경은 피한다.

같은 설치본에서 편집 중 두 화면 설정 호출은 모두 제품이 차단했다. 편집 종료 뒤 화면은 Compact 410px, Wide 768px, Full 768px로 전환됐다. Widescreen과 Full 결과가 같은 것은 이 Runner에서 실제 적용 폭이 제한된 관측값이다. [정상 배치 정리·가드 및 화면 측정](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49341496418)

정상 경계 크기 변경도 별도로 확인했다. Compact에서 메모가 하단 격자에 붙은 상태에서 실제 Win32로 ‘높이 +’를 클릭하니 저장 geometry는 x=3,y=8,w=6,h=3에서 x=3,y=7,w=6,h=4로 이동했다. 메뉴 y도 212에서 162로 이동했고 전후 모두 핸들이 입력 대상으로 남았다. 따라서 이 경계의 사용자 크기 변경은 PASS이며, y=7→3의 임의 IPC 쓰기와 동일 결과로 취급하지 않는다. [Win32 경계 크기 변경 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49341633342/artifacts/16783272618)
