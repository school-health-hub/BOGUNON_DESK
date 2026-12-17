# 승인 경계 — 아직 운영에 실행하지 않음

## 독립 BFF SQL 변경 후보

../serverless-sql/bff-closed-candidate.sql, SHA-256은 evidence/scope.json에 고정했다. 기존 install-lock에는 편입하지 않았다.

대상은 BogunOn xxownwxxajzrviuvvfiu PostgreSQL의 신규 workspace_bff_private schema, records table/expiry index, backend_records RLS policy, cas(text,text,bigint,text,timestamptz,boolean)와 expire_records() INVOKER 함수, NOLOGIN/NOBYPASSRLS roles ws_bff_owner/ws_bff_backend 및 명시한 grants다. PostgreSQL 설치 주체에 ws_bff_owner SET 권한을 주되 자동 상속하지 않는다. 별도 LOGIN/password는 이 SQL에 생성하지 않는다.

기존 public/Auth/Workspace 업무 개체를 수정하지 않고 Auth schema 객체를 만들지 않는다. DB guard는 실제 프로젝트 ID의 원격 증명을 대체하지 않는다. 설치 연결 endpoint/ref를 별도로 대조해야 한다. 새 이름 충돌·postgres superuser·잘못된 review GUC는 자체 transaction을 실패시킨다. 성공 후 재실행은 이름 충돌로 중단하며 기존 데이터를 지우지 않는다.

승인 전 조건: Cloud A Instructor migration 수령·통합 검토, 전체 순서와 최종 install-lock 재확정, 최신 백업 receipt/복구 제약 확인, Hosted 역할 생성/소유권/GRANT 가능성 읽기 전용 확인. 일반 요청 LOGIN에는 ws_bff_backend membership만 주고 postgres/service_role/ws_runtime/ws_authz_reader/ws_owner/Auth 권한은 주지 않는다. 이 LOGIN과 비밀 배포는 별도 승인·보안 설정 작업이다.

## 별도 승인 작업

1. 최신 운영 백업 확보: 기존 승인 도구·보관 정책 재사용. 최신 receipt는 미확인.
2. DB CLOSED 설치: 최종 통합 목록/해시/순서 확정 후 승인. 과거 Instructor addon은 설치 보류. core54/MFA 기본 CLOSED 보호.
3. Vercel bogunon-workspace 신규 프로젝트 생성/환경변수/배포: 기존 홈페이지 프로젝트 변경 금지. 무료 조건 및 URL 확보 확인 후 실행.
4. Supabase Workspace redirect 추가: 기존 Google/Site URL/Calendar 심사 설정 유지. 실제 로그인 및 세션 회수 시험은 별도 승인.
5. 운영 활성화: 현재 서버 멤버십·Auth 회수 및 브라우저 쿠키/redirect 실검증 후 승인. Trusted MFA 관리자 추가·이관은 검증 전 계속 CLOSED.

최종 통합 전 old install-lock 해시를 이번 전체 운영 설치 승인용으로 재사용하지 않는다. 어느 단계도 이번 구현으로 실행·승인된 것이 아니다.

## 현재 환경의 외부 차단

Cloud 실제 네트워크 변경 도구로 cdn.sheetjs.com 및 xxownwxxajzrviuvvfiu.supabase.co 추가를 요청했으나 “The published configuration does not allow this network access.”로 거부되어 설정은 바뀌지 않았다. 환경 소유자가 게시된 Cloud 환경의 Restricted HTTP allowlist에 두 호스트를 추가하고 이 세션에 적용해야 한다. 같은 요청 재시도나 프록시 우회는 하지 않는다.

SheetJS0.20.3 및 기존 SHA512는 유지됐다. Cloud B FINAL-04 run47766012396의 전체 패키징 PASS/검증 npm cache 경로는 production02 증거를 재사용했다. 캐시 원본 tar bytes는 아직 확보하지 못했으며 clean npm ci·XLSX·전체 Electron 패키징을 이번 PASS로 표시하지 않는다. Auth provider/redirect 실제 조회 역시 네트워크 차단으로 NOT VERIFIED다.
