# B20-AUTO-QA-03 자동 검수 범위

| 증거 계층 | 확인 범위 |
|---|---|
| 고정 제품 소스 | Palette 상태 전이, 편집/런처/라이브러리 레이어, 월간 일정의 항목 이름, 위젯 최소 크기 |
| Linux 테스트 코드 | Node 구문 및 Git diff 검사 |
| 실제 Windows 설치본 | 동결된 NSIS로 격리 설치. CI가 제품 버전·내장 Source·합성 프로필 경로를 직접 확인 |
| 실제 Windows 포인터 | 소유 PID를 확인한 Win32 커서 클릭과 대상 DOM 이벤트를 대조. Renderer에 전달한 Playwright 키보드·드래그 입력은 포인터 증거와 구분 |
| 실제 Windows Renderer 화면 | 동결 설치본의 PNG. 전체 Windows 바탕화면 캡처는 NOT RUN |
| IPC 및 저장 상태 | 저장 전후 배치·일정, 강제 종료 후 합성 메모와 레이아웃. IPC로 넣은 복구 fixture는 GUI 메모 입력 PASS로 집계하지 않음 |
| 가상 단일 화면 | 1024×768, 작업 영역 1024×720, 100%. Compact 410 / Standard 563 / Wide 768 / Full 768 px. 세로 해상도 변경, 물리 듀얼모니터 및 실제 고배율은 NOT RUN |

QA-02의 기존 PASS 결과를 인계했다. 기존 설치 단계와 초기 안내 통과는 각각의 새 시나리오 진입에 필요한 공통 준비다. Portable의 기존 결과는 이번 범위에서 재검사하지 않았다. 집계는 [RESULTS.md](RESULTS.md), Wide 원인은 [WIDGET-EDITOR-ROOT-CAUSE.md](WIDGET-EDITOR-ROOT-CAUSE.md)를 참조한다.
