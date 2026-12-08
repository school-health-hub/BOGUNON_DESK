# DESK-16 보건지원강사 정산 동기화 인계

기준은 웹 BOGUNON `de8c947a4786a42abcc59bab0c3ab1f2f7ff882f`의 `health-support-settlement-desk-handoff.md`, 공용 예산 계산, 회귀 fixture와 PostgreSQL migration이다. DESK 기준 Source는 `a4166ede8be4e88d396350774891778ab0877c59`이다.

## 데이터와 권한 경계

- SCHOOL WORKSPACE 공동 데이터의 소유자는 `school_id`이며 `confirmed_by`, `updated_by`, revision의 `actor_id`가 사용자 행위자를 별도로 기록한다.
- 개인 웹 BOGUNON `public.health_support_*` 자료는 별도 원본이다. 이 변경은 웹 Production DB를 읽거나 쓰지 않으며 자동 이전·양방향 동기화를 만들지 않는다.
- 강사 계정은 근무표 제한 조회만 유지한다. 정산, 예산, 보험료, 교사 비고, 다른 강사 개인정보는 v2 RLS/RPC 응답에 포함하면 안 된다.
- 로컬 전자도장은 기존처럼 계정별 암호화 저장을 사용한다. 강사 도장은 학교·강사 ID 범위로 분리하며 공동 DB나 백업에 포함하지 않는다.

## Cloud C 통합 계약

`school-workspace/instructors/sql/settlement-v2-cloud-c-handoff.sql`은 검토용 독립 migration이다. 기존 Hosted CLOSED 패키지와 `install-lock.json`에는 반영하지 않았다. Cloud C는 운영 manifest에 넣기 전에 다음을 통합 검증해야 한다.

1. `workspace_instructor` parent release가 열린 설치에서만 적용하고 migration ID/checksum을 운영 설치 원장에 등록한다.
2. legacy JSON 한 행을 예산기간·강사·근무기록으로 멱등 투영한다. 과거 월 자동 확정과 기존 JSON 삭제는 금지한다.
3. v2 read projection에서 교사에게만 예산기간, 전체 강사, 원장과 revision을 반환한다. 강사 역할에는 선택 월 본인 근무시각만 반환한다.
4. 모든 변경 RPC에 기존 request receipt, expected version, live school role 검사를 연결한다. 교체 RPC는 종료와 후임 생성을 같은 트랜잭션에서 처리한다.
5. `daterange(..., '[]')` GiST exclusion의 SQLSTATE `23P01`을 계약기간 중복 안내로 변환한다.
6. 운영 적용 전 `pg_dump`/복원 rehearsal에서 신규 5개 테이블, GiST 제약, identity sequence, 함수·trigger·RLS·grant와 legacy ID 연결을 비교한다. 전자도장 파일은 DB 백업 대상이 아니다.

## Cloud B Windows 검증

- 기존 wrapper로 Windows Electron 패키지를 한 번 생성하고 인쇄 미리보기의 페이지 수·잘림·취소를 확인한다.
- 출근관리부의 강사/보건교사 도장과 하단 확인자 날인을 확인한다.
- 지급명세서는 확정 당시 인건비·단가와 이전 강사 이름을 사용하고 기관 부담 보험료·누적 집행액·도장을 포함하지 않는지 확인한다.
- 월별 근무내역 및 XLSX의 이전/후임 강사 분리와 저장 취소를 확인한다.
- SheetJS `0.20.3`과 기존 SHA512를 유지한다. CDN 403이면 승인된 CDN 또는 검증된 캐시 없이는 패키징을 PASS로 기록하지 않는다.

공개 출시, main 병합, 운영 DB 적용, beta.16 동결 후보 변경은 모두 HOLD다.
