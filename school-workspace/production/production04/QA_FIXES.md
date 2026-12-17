# 자율 QA 수정 기록

| 결함 | 원인·수정 | 실질적 수정·검증 | 최종 근거 |
|---|---|---|---|
| v1 쓰기/v2 조회 분리 | v2 단일 원본 및 legacy compatibility forward, old JSON archive | 1차 구현 후 실제 RPC/컨트롤러 검증 | LOCAL DB/39선택 검사 |
| 강사 조회 혼합 | 학교+membership/epoch binding, assistant RLS·본문 없는 별도 projection | 1차 구현 및 교체/재가입/역할 회수 부정 검사 | LOCAL DB |
| 비슈퍼유저 설치 권한 | guard의 owner scope, 확장 schema fixture, trigger 생성 단계 분리 | 각 원인별 최소 수정1회; runtime 권한 확대 안 함 | fresh CLOSED install |
| 복원 카탈로그 차이 | ACL 순서는 의미별 정렬; BETWEEN/복합 row 비교가 dump 후 AND tree로 재표현됨 | 실제 차이 조사 후 조건을 같은 의미의 명시적 AND로 정리, RLS를 제거하지 않음 | 최종 정책·함수·제약·counter·데이터 동일 |
| SQL 편집 구분자 | 조건 치환에서 WHERE/AND 공백 누락 | 식별자 두 구간 수정 후 실제 SQL 재검증 | 최종 fresh install |
| Preload 신규 메서드 누락 | Main 계약만 확장되고 sandbox Preload는 고정 목록 | 목적별5개 추가1회, 범용 실행자 없음 | 실제 Preload VM/IPC 회귀 |
| HTTP allowlist 과거56개 기대 | core54+legacy2에 v2목적6개 추가 | 기존54/legacy2를 유지하고 새6개 정확히 검사 | HTTP 경계 회귀 |
| 이전 강사 출력/도장 | 파일 요청이 선택 Instructor/budget을 버리고 기본 강사 재조회 | Main에서 선택 ID를 서버 board와 재대조, 별도 namespace | 파일 경계 단위 검사; Windows 별도 |
| 모바일 42px 탭 | 기존 nav 선택자의 specificity가 새48px 규칙보다 높음 | 원인 캡처 후 scoped nav 규칙1회 수정 | Chromium390/900/980 교사·강사6검사 |

실패 중간 로그를 PASS 개수에 더하지 않았다. 같은 코드를 재실행한 횟수를 고유 시나리오로 합산하지 않았다. 이 기록은 기술 검증이며 Hosted·운영·Windows 실행 증거가 아니다.
