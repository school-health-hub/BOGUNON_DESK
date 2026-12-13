# 후속 Base·브랜치 제안

> 03A 설계 제출 · 2026-12-13 UTC · 제품 구현·검수 결과가 아닌 후속 승인용 제안. 03B HOLD.

| 후보 | 장점 | 고려 사항 |
| --- | --- | --- |
| 제품 Source 3e05b49ef1c4633d924b0114ed470ac70395efe1 | 순수 제품 변경 기준이 명확함 | QA Host·검증 로그·보고서가 checkout에 없어 별도 출처 재구성 필요 |
| 최종 HEAD a76ebcd112ca6b81128f8052d4cecffddf343e01 | 동일 제품 Source + 실제 QA/회귀·native Rose 증거·개발 Host, 후속 재현에 유리 | 보고서/기존 실패 기록은 새 검수 PASS로 재사용하면 안 됨 |

추천은 **a76ebcd112ca6b81128f8052d4cecffddf343e01**이다. 실제 product Source→final diff는 QA/문서뿐이며 제품 영역 변경이 없음을 evidence/PREFLIGHT와 Source comparison에 기록한다. 기존 단일 authority를 그대로 출발점으로 사용하고 공통 Base99로 돌아가 새로 설계하지 않는다. 두 후보의 ancestry와 보호 ref를 확인했으며 최신 안정화로 Base를 자동 변경하지 않는다.

브랜치 후보는 feature/common-ai-safety-function-recovery. 이번 단계 로컬·원격에 생성하지 않았고 commit/push도 하지 않는다. 후속 별도 승인 후 존재 여부/동시 작업을 재확인하고 승인 SHA에서 하나의 독립 worktree를 만든다. 이미 존재하면 덮어쓰지 않는다. 기존 A/B/02/SUDARI/안정화/beta/main과 bundle은 보존한다.

단일 구현 작업 환경을 지정하되 기존 /workspace/BOGUNON_DESK 및 /workspace/worktrees/common-ai-safety-integration checkout은 수정하지 않는다. 실제 새 경로는 executor worktree 규칙에 따라 승인 후 확정·chat 연결한다. Source commit과 QA/report commit을 구분하고 승인 브랜치에만 일반 push, 최종 remote 재조회·clean·보호 ref 확인 및 receipt를 수행하는 계획이다. 03A는 별도 제출 파일 방식이다.
