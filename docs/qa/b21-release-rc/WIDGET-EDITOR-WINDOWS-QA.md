# Windows 위젯 편집 검수

검수는 암호화된 beta.21의 NSIS 설치본과 합성 학교·합성 사용자 배치를 이용한다. Chrome 대조 검수에서 확인한 두 제품 수정의 Windows Electron 적용 여부를 별도로 판정한다. [승인된 원인 분석과 브라우저 증거](https://github.com/school-health-hub/BOGUNON_DESK/blob/227df132d5d22940ae9c8a39ad6bb711b3f37974/docs/qa/b20-product-fix-01/WIDGET-EDITOR-REGRESSION.md)

- 레이어 작업은 Wide·Compact·Standard·Full에서 편집 버튼 중앙과 양쪽 가장자리의 실제 Win32 클릭, trusted target, 선택창 표시를 대조한다. 키보드 흐름과 사용자 저장 학교 런처 위치는 별도 입력 경로다.
- geometry 작업은 동결 설치본의 허용 IPC로 격리 합성 배치만 준비한다. Win32 커서가 앱 PID에 소속된 창을 먼저 확인하고, 드래그는 같은 창 경계 안에서만 이동한다. Renderer에서는 pointerdown·move·up에 들어온 좌표와 빠른 메모의 저장 geometry를 대조한다.
- 소스에서 검증한 메뉴 공간 fallback, 물리 듀얼모니터 및 실제 고배율은 실제 Windows에서 독립적으로 측정한 항목과 구분한다.

| 실제 Windows 설치본 시나리오 | 판정 |
|---|---|
| Wide·Compact·Standard·Full 및 저장 위치가 있는 Wide | PASS. 각 프리셋에서 중앙과 양쪽 가장자리의 소유 Win32 클릭 및 trusted click, 키보드, 선택창 열기·닫기, 편집 종료 뒤 학교 런처 클릭·열림과 저장 위치 비교. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16781217423) |
| Compact 선택 메뉴 및 이동 | PASS. 설정과 변경 취소 확인창, 소유 Win32 포인터 경로와 trusted down/move/up, 저장 x 변화. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16781477489) |
| Compact 크기·숨김·복원 | PASS. 빈 공간에서 높이 2→3→4, 최소·최대 및 점유 충돌의 거부 안내, 숨김·재표시, 완료·정상 종료·동일 프로필 재실행 후 geometry 일치. 위와 같은 증거. |

### 위치 변경 뒤 메뉴 재배치

설치본의 Compact 410×720에서 메모 위젯 폭 6·높이 4로 시험했다. 선택 상태를 유지하며 합성 배치의 y를 7→3으로 바꾼 뒤 700 ms가 지나도 메뉴는 (120,190), 260×248에 남았다. 카드가 (120,234), 171×204로 이동해 드래그 핸들이 가려졌다. 같은 카드의 편집을 종료한 뒤 다시 편집·선택하면 핸들이 노출됐다. y=4·5와 y=7의 검정은 통과했다. 이 증거는 Pane 내부의 위치 갱신과 Renderer hit-test에서 관측한 것이며, 이 단계 입력의 위치 변경은 합성 fixture IPC였다. [재현 화면·좌표](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49337253783/artifacts/16781243413)

### 최종 대조

같은 설치본에서 **Win32 세로 드래그 PASS**. 선택된 메모가 위쪽으로 이동해 좌표가 저장됐고, 입력 후 700 ms 시점에도 드래그 핸들이 노출됐다. 별도의 높이 8 달력 배치로 메뉴가 사방에 온전히 들어갈 공간이 부족한 조건도 재현했다. 메뉴는 viewport 안에 머물렀고 선택 카드의 핸들은 가려지지 않았다. 이 검정은 실제 설치본의 Renderer hit-test로 확인했다. [Win32 세로 드래그 및 사방 경계 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49337681171/artifacts/16780774343)

정상 Win32 이동 경로에서 기능 차단은 관측되지 않았다. 다만 위의 IPC 합성 좌표 갱신 경로에서 메뉴가 이전 위치에 남는 현상은 재현 가능한 렌더러 상태 결함으로 기록한다. 갱신 시 메뉴 측정이 카드의 실제 렌더링 좌표 변경 이후에 실행되는지는 소스 검토 후보이며, 이번 승인 범위에서는 제품 수정 없이 보존했다.
