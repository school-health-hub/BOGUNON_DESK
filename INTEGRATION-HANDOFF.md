# B19-FINAL-INT 인계

최종 통합 브랜치는 `integration/beta19-final`이다. 보호 RC `fa48787c59628cdc9383c8002dbe614e435b3523`에서 출발했다. 제품 변경과 검수 결과는 [통합 보고서](B19-FINAL-INTEGRATION-REPORT.md)를 참조한다.

## B19-RELEASE-RC

1. 별도 패키징 승인 후 통합 보고서에 기록한 제품 Source를 고정한다. 보호 RC의 버전, 설치 계약, 승인 Desktop OAuth 설정 및 기존 빌드 입력의 provenance를 재사용한다.
2. 승인된 Storage Guardian 기준의 Windows runner에서 NSIS·Portable 한 쌍을 만들고, 각 실행 파일의 SHA-256과 내장 Source, 서명, 업데이트 설정, Google Calendar 제품 설정 및 수다리 projection CJS 포함을 확인한다.
3. 격리 프로필에서 Palette Only, Wide 그리드, 설정과 개별 업무 창, 수다리 인접 배치, 다른 창의 미저장 입력 보호 및 사용자 자료 이관을 집중 검수한다. 실제 OS DPI, 작업표시줄과 다중 모니터를 Linux 화면 증거와 구분한다.
4. 실제 Google 계정 동의 및 일정 읽기·쓰기·해제, 실제 AI, 최신 후보 업데이트는 각각 승인된 범위에서 실시한다. 기존 공개 Release, 운영 업데이트, 운영 DB 및 모바일 활성화는 HOLD다.
