# GATE-D · 화면 환경 검수 계획

**Runner 확인 PASS · 물리 환경 NOT RUN.** 고정 설치본의 이전 Win32 영수증은 한 디스플레이 1024×768, 작업 영역 1024×720, scaleFactor 1을 기록한다. Compact·Standard·Wide·Full 및 정상 가로·세로 드래그가 이 범위에서 통과했다. 이 프리셋은 같은 물리/가상 화면의 Palette 창 폭을 바꾼다. OS 해상도를 바꿨다는 의미는 없다. [Win32 및 디스플레이 기준 증거](https://github.com/school-health-hub/BOGUNON_DESK/tree/6127608c7f1a9b474c22bb62b524c5c11dc59042/docs/qa/b21-release-rc)

| 환경 | 판정 및 계획 |
|---|---|
| 단일 Runner, 100% | PASS. 앱 화면과 OS 마우스 좌표, 유효 작업 영역, 프리셋, 기본 하단 작업표시줄과의 공간 차이를 기존 증거로 확인 |
| 가상 viewport 또는 deviceScaleFactor | 브라우저의 CSS·렌더러 레이아웃 보조 검정에 적합. 물리 배치·Windows DIP 변환·작업표시줄을 재현하지 않으므로 실제 Windows DPI PASS 기준에 포함하지 않음 |
| 다른 Windows OS 해상도·작업표시줄 자동 숨김·위치 변경 | NOT RUN. 동일 이미지의 디스플레이 드라이버와 정책에서 실제 값이 변한 것을 확인한 경우에만 Windows 자동 검수로 집계 |
| 물리 듀얼모니터 및 125/150% 이상 혼합 DPI | NOT RUN. 승인된 전용 Windows 시험 장비에서 모니터별 bounds/workArea/scaleFactor, WindowFromPoint 소유권, 배치·핸들·Dock·좌표 복원을 하나의 자동 매트릭스로 검증 |

전용 장비의 최소 매트릭스는 주/보조 화면 좌우 교체 및 음수 좌표, 동일/혼합 배율, 연결 해제·재연결, 작업 영역 변화 중 활성 편집, 다시 로그인 후 Palette Only 복원이다. 현재 작업에서 사용자 PC나 외부 원격 제어를 사용하지 않았다.
