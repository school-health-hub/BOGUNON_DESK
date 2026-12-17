# GOOGLE-OAUTH-LIVE-RUN-02

2026-12-03 KST. **CONDITIONAL**. 공개 배포 HOLD.

| 현장 항목 | 결과 |
| --- | --- |
| 기존 Artifact 무결성·2패스 GCM·Portable SHA-256 | PASS. `7E619C76350BC2E6345AE5406E1303EFFA389C9184F09B99C9C58F32566CF025` |
| 학교 PC 격리 Portable 실행 | PASS. 제품 Source `1d2069bd7d5379e16b2c6305d06d95e5f049dae2`는 인계 기준이다 |
| 사용자 공식 Google 인증 및 앱 연결 | PASS. 인증은 사용자 직접 수행. Palette 설정의 진행 중 표시와 취소 안내가 동시에 보였으나, 연결 취소 버튼 호출 후 앱 상태가 연결됨으로 갱신됐다. 표시 불일치는 원인 미확정 |
| 전용 QA 캘린더 조회 | PASS. 전용 QA 캘린더 항목과 표시 활성 상태를 앱에서 확인 |
| 기존 QA 일정 표시 | NOT VERIFIED. 확인한 월 화면에서 전용 QA 일정의 출처와 존재를 확정하지 못했다 |
| 앱에서 Google 합성 일정 생성 | BLOCKED. 일정 추가는 DESK 로컬 편집기만 열었다. Source의 `LocalCalendarPanel.tsx`는 기존 Google 이벤트에만 `GoogleEventEditor`를 표시한다 |
| 합성 일정 수정·삭제 | NOT RUN. 이 실행에서 새 Google 일정이 생성되지 않았다 |
| 정상 종료·재실행 후 계정 및 일정 복원 | NOT RUN. QA 세션은 실행 중이며 강제 종료하지 않았다 |

복호화는 두 GCM 인증과 ACL 전후 일치 PASS, Node 최대 RSS 81,768,448바이트. 새 Desktop 실행 직전 가용 RAM 3.74 GiB, 로그인 이후 2.77 GiB. 실제 Portable 런처와 제품 창은 이전 사용자 프로필과 분리했고 UIA는 해당 QA PID의 HWND만 대상으로 했다. 계정 주소, OAuth 자격증명, 토큰, 프로필 내부 파일 및 기존 일정 제목은 게시하지 않는다.

로컬 일정 추가 폼은 저장 없이 닫았다. 기존 캘린더 일정은 변경하지 않았다. 다음에는 앱의 Google 일정 생성 UI 진입점을 연결하고 전용 QA 캘린더 한 건으로 CRUD와 정상 종료·복원을 검증한다.
