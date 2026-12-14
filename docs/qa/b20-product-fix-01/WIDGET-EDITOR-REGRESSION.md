# 위젯 편집 회귀 설계 및 Compact 분석

## Wide 클릭 경로

동결 QA-03에서 Windows Electron의 활성 위젯 추가 버튼과 학교 런처가 같은 좌표를 점유했다. 편집 UI와 런처는 별도 fixed 형제 요소다. 31로 되돌린 대조 조건에서는 겹치는 점이 편집 버튼을 맞히지 않아야 한다. 수정 조건에서 Compact·Standard·Wide·Full 폭의 버튼 중앙 및 좌우 가장자리를 Chromium hit-test로 확인하고, 포인터와 키보드 각각으로 선택창을 열고 닫는다. 편집 후 학교 런처의 좌표와 합성 동작 기록을 비교한다.

## Compact 이동·크기 조절

최종 Renderer에서 이전 메뉴 좌표를 동일 카드에 적용하는 대조 검정으로 드래그 핸들 위를 선택 메뉴가 덮음을 확인했다. 수정 후 동일 위치가 핸들을 반환했고 Renderer hit-region에도 포함됐다. 카드 측면에 공간이 없을 때 메뉴를 위·아래로 안내하고 첫 표시 전에 위치를 계산하는 변경이 이 조건을 해결한다. [최종 실행 및 DOM 판정](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49331352802/artifacts/16779790204)

| 관측 | 이전 배치 | 수정 배치 |
|---|---|---|
| 핸들 중앙 (48.5, 201)에서 hit-test | 위젯 메뉴, 메뉴 원점 (12, 180) | 드래그 버튼, 메뉴 원점 (28, 288) |
| Renderer가 발행한 hit-region | 포함 | 포함 |
| 합성 메모 저장 geometry | 드래그 전 (0, 2, 4, 2) | 이동 후 (5, 2, 4, 2), 크기 조절 후 (5, 2, 4, 3) |

브라우저의 trusted 포인터 down은 (48.5, 201), up은 (208.5, 201)에 기록됐다. 값은 각각 Renderer 좌표와 grid의 x, y, w, h 순서다.

- 실제 Palette는 RGL에 `compact=false`를 전달한다. 따라서 Compact 업무 공간 폭 자체는 드래그 금지 조건이 아니다. 드래그는 편집 상태에서 활성화되며 시작점은 `.widget-frame__drag`다. 일반 버튼과 텍스트 입력 등은 drag cancel 목록에 있다.
- 동결 QA-03은 메모를 빽빽한 기본 배치에서 늘리거나 이동했다. 메모 높이의 합법 범위는 2–4이고, 좌표 조정 후 다른 표시 위젯과 겹치면 크기 변경은 거부된다. 최소 크기에서 높이 감소를 요구한 첫 테스트로는 기능을 검증할 수 없다.
- 격리 fixture는 메모 `x=0,y=2,w=4,h=2` 아래에 시계를 둔다. 이동 전 높이 증가 명령은 충돌 안내와 저장 미변경을 확인한다. 반대쪽에 빈 공간을 확보해 이동한 뒤 높이 증가와 저장 geometry를 비교한다. 숨김·다시 표시, 설정 변경 취소 확인창, 편집 완료와 화면 새로고침 뒤 복원을 같은 fixture에서 확인한다.
- Chromium 테스트는 드래그 핸들 중앙의 DOM 대상, Renderer가 발행한 hit-region, trusted down/move/up, 저장 geometry를 각각 기록한다. Win32 메인 프로세스의 50ms 커서 폴링은 화면 좌표에서 Palette 창 원점을 빼고 hit-region 안에서만 클릭을 수신하도록 설정한다. 수정 후보에서 OS 커서가 위젯 사이 빈 구간을 지날 때의 클릭 통과 및 캡처 유지 여부는 이후 설치본 검수에서 확인해야 한다. Chrome의 CDP 포인터 이벤트만으로 이 경로를 판정하지 않는다.

[이전 Wide 재현](https://github.com/school-health-hub/BOGUNON_DESK/blob/c631295a4c688d6c0641fae154a82742c7f9b709/docs/qa/b20-auto-qa-03/WIDGET-EDITOR-ROOT-CAUSE.md) · [포인터 라우팅](https://github.com/school-health-hub/BOGUNON_DESK/blob/43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7/electron-p0/main/desktop-surface-controller.ts#L207)
