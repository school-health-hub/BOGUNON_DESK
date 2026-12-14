# AUTO QA COVERAGE

| 계약 | 자동 검증 | 남은 실제 바이너리 범위 |
|---|---|---|
| 최초 실행·Palette Only | onboarding/profile/lifecycle/preload/bootstrap + 저장 대기/실패·StrictMode | 신규 home native 화면/초기 paint NOT RUN |
| 달력·일정·할 일 CRUD | 실제 합성 파일 store CRUD/충돌/복구 + React UI·위젯 갱신 | 설치본 실제 창 상호작용 NOT RUN |
| 위젯 추가/숨김/이동/크기 | grid/frame/selection/domain·출력 보존·실측 fixture 달력 | OS 포인터·compositor NOT RUN |
| 화면 크기·멀티모니터 | Modern Rose·legacy projection, 합성1/2/3display 소유권·disconnect | 물리 모니터/DPI/학교 PC NOT RUN |
| 설정 저장·복원 | 새 store instance/atomic replacement, raw 저장·정규화 표시, 보존/실패 | 실제 정상 종료 후 재실행 NOT RUN |
| Workspace·Dock | mock renderer/modal/preload·저장 domain | native 창 겹침/실사용 배치 NOT RUN |
| 수다리 | 규칙/배치/projection/settings + mock assistant UI | 실제AI HOLD, native 모습 NOT RUN |
| 모바일 연동 | OFF visibility·mock bridge/owner 변경·exit/queue UI | 운영 인증/DB/동기화 HOLD |
| 오류 진단 | Vitest process exit/collection/assertion, console.error 회귀, 실패 receipt | 실제 패키지 console/exception 전체 관측 NOT RUN |

기존282개 범위는 suites.json baseline에서 유지했으며 신규15개를 더해297PASS. 추가 affected65PASS는 중복 포함이고 합계362개 독립 테스트라고 세지 않는다. Windows 파일 symlink 대신 실제 hardlink/junction 보호 경로를 검증했으며 POSIX 실제 file-symlink 분기는 코드에 유지했지만 이 PC에서 POSIX 실행을 주장하지 않는다.

기존 CI Portable/NSIS preservation PASS와 기존 암호화/해시 PASS는 원래 범위로만 재사용. 화면 제어 tool의 product policy denial을 다른 CDP/Win32/Playwright 입력/캡처로 대체하지 않았다. 사용자의 반복 수동 검수는 요구하지 않았다.
