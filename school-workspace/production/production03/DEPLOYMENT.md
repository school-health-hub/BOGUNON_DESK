# DESK15-PRODUCTION-03 · 별도 Workspace 웹 배포

2026-12-08 KST. 기준 37aa12ac4b8ca6931ce7b39dd46ea5a04b55cc58, 작업 codex/desk15-production-03.

배포 후보는 **bogunon-workspace**, URL 후보 **https://bogunon-workspace.vercel.app/** 이다. 기존 ProductWorkspace와 학교/업무/일정/인수인계/물품 컨트롤러를 재사용한다. 새 업무 앱이나 별도 Supabase를 만들지 않는다.

공식 소개·설치·다운로드 홈페이지 bogunon-desk-web은 이번 배포 대상에서 제외한다. 홈페이지 소스/프로젝트/배포/다운로드/개인정보처리방침/Calendar OAuth 심사 설정을 변경하지 않았다. 과거 production02의 /workspace 제안은 철회되었다.

## 실제 준비한 설정

Vercel에서 별도 프로젝트 생성·배포는 아직 실행하지 않았다. 현재 연결 팀에서 이름 bogunon-workspace 검색 결과 0개였다. URL 할당은 생성 시 확인해야 한다. 기존 홈페이지 프로젝트를 재사용/이름 변경하지 않는다.

- Repository: school-health-hub/BOGUNON_DESK. Root Directory: school-workspace/production/vercel.
- Framework: Other. Node.js 24.x 선택. Root 밖 Source Files 포함 옵션을 켜서 기존 앱과 공통 계약을 함께 번들한다.
- 이 폴더 vercel.json이 루트 npm ci → 기존 workspace:web:build → public 복사를 수행한다. API entry는 기존 코드에 얇은 함수 진입점만 제공한다.
- /api/workspace와 /auth/workspace/callback은 같은 BFF 함수, 나머지 경로는 기존 SPA. 웹 홈은 /이고 홈페이지 /workspace 경로는 추가하지 않는다.
- 새 프로젝트의 배포 branch만 선택한다. beta.16 release/main/기존 Draft/업데이트 피드의 배포 설정을 수정하지 않는다.
- 환경 기본값 closed. 실제 활성화 및 production 배포는 DB·Auth·새 프로젝트별 승인 후 수행한다. Preview URL은 현재 origin pin과 호환되지 않아 운영 Secret을 복사하지 않는다.

서버 환경변수 이름은 ../vercel/.env.example에 있다:

| 이름 | 설정 |
|---|---|
| SCHOOL_WORKSPACE_ENABLE | 기본 closed. 승인 후 approved-production |
| SCHOOL_WEB_ORIGIN | https://bogunon-workspace.vercel.app |
| SCHOOL_SUPABASE_PROJECT_REF | xxownwxxajzrviuvvfiu |
| SCHOOL_SUPABASE_URL | https://xxownwxxajzrviuvvfiu.supabase.co |
| SCHOOL_SUPABASE_PUBLISHABLE_KEY | 기존 프로젝트 publishable key. 서버에서만 사용 |
| SCHOOL_SESSION_KEY | 서버 전용 무작위 32바이트 hex. 별도 비밀 보관/복구 필요 |
| SCHOOL_BFF_DATABASE_URL | TLS 검증 가능한 제한 LOGIN principal의 직접 또는 pooler URL |

DB URL, 암호화 키는 Sensitive server-only로 설정하고 VITE_/NEXT_PUBLIC_ 변수를 만들지 않는다. postgres/service_role는 일반 요청에 사용하지 않는다. DB URL 프로젝트 ref와 주체를 코드 및 연결 시 재검사한다. principal은 ws_bff_backend만 상속하며 Auth schema USAGE/원문 SELECT/업무 테이블 권한을 받지 않는다. 비밀값 생성·운영 GRANT·환경변수 설정은 실행하지 않았다.

## 서버리스 지속성과 경계

파일 저장소 대신 workspace_bff_private.records의 AES-256-GCM 암호문을 사용한다. namespace+handle SHA256을 AAD로 묶고 브라우저에는 무작위 opaque handle만 준다. PKCE/flow 5분, 세션 hard TTL 12시간을 유지한다. callback 소비는 Auth 교환 전에 커밋하며 실패 시 새 로그인이 필요하다.

같은 handle의 요청은 DB transaction advisory lock으로 직렬화하고 row revision CAS로 fencing한다. 유효기간 경과·폐기는 ciphertext 제거 tombstone으로 남겨 옛 writer 복원을 막는다. 물리 tombstone 삭제 권한은 backend에 주지 않는다. 만료 본문은 접근 시 정리하고 요청당 최대100개를 추가 정리한다. 무접속 기간에도 논리적 TTL은 차단하지만 물리 정리는 다음 접근까지 지연된다. 보존/정리 주기는 운영 정책 결정 대상이다.

학교 ID와 generation을 암호문에 저장한다. 새 인스턴스마다 기존 컨트롤러를 복원하고 현재 서버 멤버십을 재조회한다. 이전 generation 요청은 409로 거절한다. refresh 실패는 세션을 폐기하며 로그아웃은 로컬 tombstone을 먼저 확정한다. 원격 Auth 회수 실패는 unconfirmed로 보고한다. 기존 서버 auth.sessions 검사가 실제 Hosted에서 동작하는지는 별도 검증이 필요하다.

Origin/CSRF, HttpOnly/Secure/SameSite=Lax, no-store/no-referrer를 유지한다. 브라우저 또는 Electron renderer에 token을 반환하지 않는다. BFF backend SQL은 SECURITY INVOKER이며 FORCE RLS, 최소 table DML만 허용한다. 기존 core54/Trusted MFA 함수는 바꾸지 않았다.

## 무료 운영 조건

지속 POSIX 볼륨·단일 replica·유료 저장소·새 Supabase 프로젝트·유료 cron이 필요 없는 구조다. 기존 Supabase DB와 일반 Vercel Node Functions를 사용하며 함수 최대60초, 요청별 pool 최대2로 제한했다. 다중 인스턴스 총 연결 수는 트래픽에 따라 늘므로 기존 pooler와 DB 연결 한도를 확인해야 한다.

연결된 Vercel API는 팀/프로젝트를 반환하지만 billing plan/실사용 quota/이 서비스의 Hobby 이용조건 적합성은 반환하지 않았다. 따라서 **무료 범위 운영은 조건부**다. 배포 전 현재 Hobby 사용조건(비상업 목적 포함), 함수/전송량/DB 용량·동시 연결 제한을 운영자가 확인한다. 한도 초과 시 중단하고 자동 업그레이드/유료 리소스 생성을 하지 않는다. 영구 무료나 0원 무제한 운영을 보장하지 않는다.

## Auth 설정 추가 후보

Google Calendar OAuth 심사 설정과 Workspace Auth는 별개다. 기존 Google provider/Site URL/redirect 목록을 삭제하거나 덮어쓰지 않는다. 새 웹 callback https://bogunon-workspace.vercel.app/auth/workspace/callback 및 ws_flow/ws_state query가 유지되는 최소 scoped redirect 규칙을 추가 검토한다. 동적 query 허용은 Hosted에서 NOT VERIFIED이며, 필요 시 해당 callback 경로에 한정한 Supabase glob을 승인·시험한다(호스트 전체 wildcard 금지). 현재 callback은 정확한 origin/path/state/flow/cookie 일치를 검사한다.

Electron loopback 추가는 기존 Main 어댑터의 허용 loopback 경로를 별도로 승인한다. 이 작업에서는 Electron 인증 경계를 수정하거나 운영 Google 설정·실계정 로그인 시험을 하지 않았다.
