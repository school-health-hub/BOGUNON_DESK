# B21-FINAL-GATE-01 통합 인계

동결 제품 Source `47b7839277336e0039fa0afd8c2216c1c8d51916`, 패키징 `9ec14384228989595fcf762f109346c505bdde99`, Release HEAD `6127608c7f1a9b474c22bb62b524c5c11dc59042`, Artifact `16778918481`를 유지한다. QA 작업과 증거는 [qa/beta21-final-gate-01](https://github.com/school-health-hub/BOGUNON_DESK/tree/qa/beta21-final-gate-01)에 별도로 보존한다.

- 메뉴 수정 승인이 내려지면 선택 카드의 실제 좌표가 적용된 이후에 메뉴를 다시 배치하는 범위로 변경하고, [재현 및 정상 사용자 경로](MENU-REACHABILITY-ANALYSIS.md)를 회귀 검수한다. 기존 Win32 가로·세로 이동 증거를 재사용한다.
- 설치본 자체의 자동 업데이트 종단은 승인된 시험 채널과 신뢰 설정을 지원하는 별도 후보 또는 이미 승인된 독립 feed 경로를 마련한 뒤 검수한다. 격리 하네스에서 NSIS가 시작 후 150초 내 끝나지 않은 원인을 Runner 프로세스와 설치 로그로 확인한다. 운영 feed, 키, TLS 검증은 그대로 둔다. 업데이트 실패 뒤 기존 버전이 실행 가능한 상황과 덮어쓴 파일의 복원을 구분한다. [업데이트 결과](UPDATE-END-TO-END-QA.md)
- 공개 배포 전에 기관의 게시자 정책, 기존 인증서 사용 승인, Authenticode와 타임스탬프 적용 후 파일의 최종 해시를 확정한다. 런타임을 수정하거나 후보 파일에 Authenticode를 적용하면 새로 패키징·무결성 기록·검수해야 한다. [서명 검토](WINDOWS-SIGNING-POLICY.md)
- 실제 물리 모니터와 시스템 DPI는 전용 시험 환경 배정 시 자동 매트릭스로 확인한다. [화면 검수 범위](DISPLAY-QA-COVERAGE.md)

현재 beta.21은 승인받은 격리 검수 및 제한된 후보 확인에 사용할 수 있다. 공개 출시·운영 자동 업데이트·운영 서비스 연동은 HOLD다. 차기 버전 생성과 패키징은 이번 작업에 포함하지 않았다.
