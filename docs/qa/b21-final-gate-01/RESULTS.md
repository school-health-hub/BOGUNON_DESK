# B21-FINAL-GATE-01 결과

**종합 PARTIAL · 공개 출시 HOLD.** 기존 beta.21 Source, Release, 암호화 패키지 및 이전 시험 기록을 보존했다.

| 게이트 | 판정 | 범위 |
|---|---|---|
| A Compact 메뉴 | **FAIL** | 선택 중 합성 IPC 좌표 갱신의 메뉴 잔류 FAIL을 유지했다. 정상 ‘배치 정리’에서는 메뉴가 카드 배치를 따라갔지만 상단 편집 제어 영역이 핸들을 가렸다. 정상 Win32 경계 크기 변경, 편집 중 화면 설정 차단과 편집 종료 후 너비 프리셋 적용은 PASS. [메뉴 분석](MENU-REACHABILITY-ANALYSIS.md) |
| B 설치본 자동 업데이트 | **NOT RUN / 격리 핸드오프 FAIL** | 동결 앱의 승인된 독립 피드 장착 경로가 확인되지 않았다. 격리 하네스의 원본 NSIS 전송·서명·해시·중단·변조 차단은 PASS. 실제 NSIS 프로세스가 시작됐으나 150초 후에도 설치 완료를 확인하지 못했다. [업데이트 검수](UPDATE-END-TO-END-QA.md) |
| C 서명 정책 | **PASS / BLOCKED** | 정책·파일 서명 상태 확인 PASS. 조직 인증서 보유 여부는 GitHub 메타데이터 권한 403으로 BLOCKED. NSIS·Portable 모두 Authenticode NotSigned. [서명 정책](WINDOWS-SIGNING-POLICY.md) |
| D 화면 환경 | **PASS / NOT RUN** | 단일 Runner 1024×768, 작업 영역 1024×720, 배율 100%, 프리셋의 실제 창 폭 확인 PASS. 물리 다중 모니터·실제 고배율과 추가 작업표시줄 토폴로지는 NOT RUN. [화면 계획](DISPLAY-QA-COVERAGE.md) |

정상 Win32 가로·세로 드래그의 기존 PASS는 유지된다. 수정 후보는 선택 메뉴의 실제 카드 좌표 재측정과 Compact 상단 컨트롤 간섭 검증으로 한정한다. 수정 또는 게시자 서명으로 바이너리가 바뀌면 차기 패키지에서 최종 해시와 검수를 확정한다. 현재 후보는 승인된 격리 검수 및 제한된 내부 확인 범위로 유지한다.

Cloud 작업 전 가용 RAM은 약 16 GiB, 디스크 여유는 약 27 GiB였다. Windows CI는 disposable GitHub-hosted 환경과 가용 RAM 4 GiB·작업 디스크 10 GiB 게이트를 거쳐 실행했다. 제품 파일, 운영 feed·키·인증 및 실제 사용자 자료는 변경하지 않았다.
