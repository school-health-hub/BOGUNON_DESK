# DESK 15 — 정식 Workspace 운영 연결 후보

> 현재 웹 배포/Instructor 상태는 [production03/DEPLOYMENT.md](production03/DEPLOYMENT.md)와 [release-gates.json](production03/release-gates.json)이 우선한다. 아래 파일 기반 단일 replica 설명과 과거 설치 순서는 이전 후보의 기록이다. 공식 홈페이지는 동결하며 별도 bogunon-workspace 배포 후보를 준비했다. Instructor 운영 설치 및 최종 install-lock은 Cloud A 인계 전 보류한다.

2026-12-08 KST. 독립 브랜치 `codex/desk15-workspace-production`.
기준 Source `a4166ede8be4e88d396350774891778ab0877c59` (beta.16 FINAL-04).
**CONDITIONAL: 운영 연결 코드/설치·배포 후보 준비. 실제 운영 서비스 활성화 완료가 아니다.**

## Source 선정과 재사용

`0a972cd…`와 `9e3ead…`는 선택 Source의 조상이고 `school-workspace/` 파일 차이가 없다. 991/0/3은 해당 과거 검증 이력으로 유지한다. `546deade…`는 선택 Source의 조상이 아니며 Workspace UI3파일 차이가 있어 무조건 병합하지 않았다. 최신 원격 integration baseline은 `19daed8…`, TD2 candidate는 `ec181a1…`, KST expiry는 `d2ae377…`로 조회됐다. 동결된 Source와 다른 branch HEAD를 자동 채택하지 않는다. 비교 원문은 evidence/source-comparison.json.

기존 학교 등록/가입·승인/구성원 관리, 공동 업무/일정/인수인계/물품, 근무관리 컨트롤러와 출력 코드·UI를 그대로 재사용한다. 일정 취소는 CANCELLED 이력 보존을 유지한다. 개인 Finance/일정/메모/Inventory의 저장 계약·경로·자동 업로드 정책은 변경하지 않았다. 기존 Draft/main/출시 후보/업데이트 피드/Google Calendar 심사 후보/MSIX는 변경하지 않았다. 제품 변경은 전용 후속 브랜치에만 존재한다.

## 실제 추가한 연결

- Electron Main: readDesktopDeployment → H1Http/H1Auth → createH1Runtime. renderer에 token/RPC/SQL 권한을 추가하지 않음. 기존 sender/frame/origin 검사를 유지한다. Windows safeStorage 저장은 기존 vault를 별도 production 디렉터리로 재사용한다. 실제 Google 로그인과 SDK session/getUser를 사용하며 합성 계정은 주입하지 않는다.
- 패키지의 `main/workspace-production.json`이 없거나 enabled=false이면 기존 CLOSED. packaged+비QA+정확한 BogunOn ref+검증한 배포 설정이 있어야 정식 factory를 사용한다. QA 환경변수만으로 이 경로가 켜지지 않는다. 설정은 연결 선택 조건이며 서버의 현재 세션/학교 인가를 대체하지 않는다.
- 신규 데모 웹을 만들지 않고 기존 ProductWorkspace/webProductApi를 같은 BFF 경계에 연결했다. 실제 Google PKCE redirect/callback, 기존 state/flow 검증, HttpOnly/Secure/SameSite opaque handle, Origin/CSRF, refresh 직렬화, 로그아웃/학교 전환 invalidation을 재사용한다.
- refresh token은 브라우저에 보내지 않고 서버의 AES-256-GCM 파일 저장소에 저장한다. AAD는 handle hash, 파일0600/디렉터리0700, atomic rename/CAS와 프로세스 간 lock을 적용한다. 상시 메모리 테스트 저장소를 운영용으로 사용하지 않는다. 잔류 lock은 탈취하지 않고 실패 CLOSED이며 담당자가 장애 원인을 확인해야 한다.
- 이 구현은 **Node 단일 replica + 지속 POSIX 볼륨** 전용이다. 다중 replica/serverless ephemeral disk에 배포하면 안 된다. 세션 hard TTL은 기존12시간이며 startup/주기/접근 시 만료 세션을 정리한다. 키 교체는 기존 세션 재로그인을 유발하므로 별도 운영 작업이다. pending OAuth flow는 RAM에 있어 재시작 중 로그인은 안전하게 재시도해야 한다.
- Workspace 로그아웃은 서버 tombstone RPC를 먼저 요청한 뒤 공식 Auth local logout을 수행한다. 원격 실패는 unconfirmed이며 폐기 성공으로 위장하지 않는다. 실제 Hosted session 삭제·회수 시점은 별도 시험 전 NOT VERIFIED.
- 기존 Trusted MFA 서버·UI 어댑터와 CLOSED SQL을 설치 패키지에 포함했다. **운영 verifier DB principal/접속 구현과 live-session 검증이 아직 미확정이므로 포트를 주입하지 않는다.** 관리자 추가/이관은 서버·UI 경계에서 계속 CLOSED. 기존 SqlLiveSessionProbe의 raw auth.sessions query를 새 verifier에 광범위 GRANT로 연결하지 않는다. 이 항목은 지원 가능한 최소권한 실행 경계의 별도 승인/실검증 후에만 연다.

## DB 준비와 승인 범위

BogunOn `xxownwxxajzrviuvvfiu`, Sydney만 사용. 2026-12-08 읽기 전용 확인: PG17.6, Workspace/role/RPC 미설치, 기존 public RLS232/definer20. postgres의 Auth 사용/기존 SELECT/users.id REFERENCES 가능, auth CREATE/owner SET ROLE 불가, authenticated Auth SELECT 불가. 실제 사용자/Auth 행은 조회하지 않았다. BAERURI 접근/추가 프로젝트/유료 전환 없음.

`install-lock.json`은 기존 보호 장치가 있는 D0 foundation·누적 SQL, Instructor2 추가 SQL, MFA CLOSED 후보의 정확한 해시와 순서를 고정한다. 기존 SCHOOL08 install-candidate/activate-local을 운영에 적용하지 않는다.

```sh
npm run workspace:prepare-install -- /tmp/desk15-closed-install-new
```

이 명령은 오프라인 패키징만 수행한다. 파일 변경·기존 출력 충돌이면 중단한다. 운영 DB에 연결하는 기능이 없다.

검토 순서: D0 00 → D0 01(CLOSED) → D0 02 → H1 Instructor addon(CLOSED) → MFA(CLOSED) → 새 addon/MFA 카탈로그 확인. D0의 target/plan, H1 plan, MFA plan 명시 및 단일 트랜잭션 보호를 그대로 유지한다. 각 파일이 자체 트랜잭션이므로 core 성공 후 addon 실패는 core까지 자동 rollback하는 전역 원자적 설치가 아니다. 해당 단계에서 멈추고 core CLOSED를 유지한다. addon 중복 설치는 fail-closed이며 데이터 삭제로 재실행하지 않는다.

공개 RPC는 **기존54 + 근무관리2**. MFA 함수는 비공개다. 기존54를 일괄 authenticated에 GRANT하는 로컬 activation을 사용하면 안 된다. 일반 운영 기능을 열더라도 직접 관리자 propose/accept 및 대응 private 함수는 MFA 검증 전 계속 제외해야 한다. 이 후보는 **활성화 SQL을 자동 생성·실행하지 않는다.** 시험용 최소 EXECUTE 목록과 Data API public 노출/캐시, 서버 membership 검사 결과를 설치 후 별도 승인한다.

D0 긴급 차단은 core54, H1 emergency는 addon2를 담당한다. MFA와 bootstrap은 별도 CLOSED 유지/운영 principal 취소 계획이 필요하다. 기존 public/Auth 객체를 overwrite하지 않으며 `postgres` BYPASSRLS를 일반 요청 실행 권한으로 쓰지 않는다. private bridge boolean2개는 기존 후보의 명시적 제한 예외다.

## 배포 구성과 설정 이름

정식 웹 URL과 배포 프로젝트는 **아직 지정/생성하지 않았다**. 기존 승인된 무료 Node 호스팅/서버 중 지속 볼륨·TLS 프록시를 지원하는 대상을 지정해야 한다. 새 cloud project나 유료 리소스를 만들지 않는다. 기존 호스팅이 이 조건을 못 맞추면 배포를 BLOCKED로 두며 세션 보안/지속성 요구를 낮추지 않는다.

| 이름 | 위치/의미 |
|---|---|
| SCHOOL_WORKSPACE_ENABLE | 서버 기본 closed. 별도 활성화 승인 후에만 approved-production |
| SCHOOL_SUPABASE_PROJECT_REF | 서버 xxownwxxajzrviuvvfiu 고정 |
| SCHOOL_SUPABASE_URL | 서버 https://xxownwxxajzrviuvvfiu.supabase.co 고정 |
| SCHOOL_SUPABASE_PUBLISHABLE_KEY | 서버 및 desktop public 설정. publishable만 허용, service_role/secret 금지 |
| SCHOOL_WEB_ORIGIN | 최종 HTTPS origin. 경로·query·다른 host 불가 |
| SCHOOL_SESSION_DIRECTORY | 서버 전용 지속 볼륨 절대경로(/sessions), 소유권 node/0700 |
| SCHOOL_SESSION_KEY | 서버 전용32바이트 암호화 키의64 hex. Secret store에서 주입, 클라이언트/ZIP/Git 금지 |
| SCHOOL_WEB_REPLICAS | 현재 지원값1 고정 |

`deploy/.env.example`에는 이름과 빈 값만 있다. Dockerfile은 사전 빌드한 기존 웹+서버 번들만 담으며 QA provider/SQL fixture를 실행하지 않는다. TLS reverse proxy가 Host를 보존하고 X-Forwarded-Proto=https를 덮어써야 한다. 서버는3000, 프록시의 외부 TLS만 공개한다. ingress/TLS 설정·domain 등록은 이번에 변경하지 않았다.

```sh
npm ci
npm run workspace:check
npm run workspace:test
npm run workspace:web:build
npm run workspace:server:build
# 저장소 루트 context에서 deploy/Dockerfile로 runtime image 조립 (아직 미실행)
```

Desktop은 정상 후속 제품 빌드가 workspace-production.js 번들을 포함하도록 연결했다. 새 build 디렉터리에만 `desktop-config.mjs <검토한설정.json> <새빌드폴더>`로 공개 설정을 준비한다. 일반판의 기존 EXE/동결 파일을 수정하지 않는다. `deploy/workspace-production.example.json`은 disabled다. 실제 enabled 설정/패키징은 운영 승인 후에만 수행한다.

Google Calendar OAuth scope/심사 client 설정은 변경하지 않는다. Workspace 로그인은 Supabase Google provider의 Auth callback이며 Calendar API OAuth와 별개다. 운영 시 provider의 Supabase callback, 웹의 `/auth/workspace/callback`, Electron의 기존 loopback callback allowlist를 각각 검토해야 한다. 실제 Google 계정/코드/토큰은 이번에 사용하지 않았다.

## 검증과 한계

| 범위 | 결과 |
|---|---|
| 신규 연결/암호화 저장소/Origin·CSRF/로그아웃 단위 |18 PASS (MOCK Auth, 실제 파일 암호화)|
| 선택 인증·IPC·도메인 회귀 |123 PASS. 첫138 실행 중 중복 신규15를 빼서 표시|
| 새 foundation+Instructor+MFA 조합 |LOCAL PostgreSQL17.6 12 PASS, network none/합성 데이터|
| Chrome390×844/900×680/980×700 |3 PASS, signed-out shell + MOCK API만|
| production strict/Main/Renderer type |PASS|
| root npm run build |PASS, 경고는 기존 번들 크기 권고|
| Web/BFF/Desktop 인증 모듈 번들 |PASS, 합성 fixture 재료 부재 확인|
| lint/typecheck scripts |루트에 없음. 임의 PASS하지 않음. workspace:check는 실제 실행|
| full locked npm ci |SheetJS0.20.3 CDN403으로 BLOCKED|
| 전체 Electron 패키징/XLSX 출력 |NOT RUN: 위 의존성 문제 해결 전 전체 PASS 아님|
| 실제 Windows의 새 Source |NOT RUN. 과거991/Windows PASS 승계하지 않음|
| Hosted migration/Auth/MFA/실계정 시험 |NOT RUN|

검증은 xlsx를 제외한 격리 임시 도구체인에서 수행했다. 원본 package-lock 및 버전은 바꾸지 않았다. 일반 root/컴포넌트 빌드 PASS를 clean npm ci 또는 전체 제품 빌드 PASS로 확대하지 않는다. 기존 근무관리 계산/계약 코드는 보존했지만 실제 XLSX 생성·프린터·저장 dialog는 이번에 확인하지 못했다. 의존성 설치 차단을 우회하거나 다른 xlsx 버전으로 대체하지 않았다.

자율 수정: 캐시 쓰기 경로 오류는 승인된 workspace 캐시로 수정; CDN403은 별도 환경 차단으로 분리; 신규 ctor unused 타입 오류는 제거; SDK logout 테스트는 유효 구조의 합성 JWT fixture로 수정했다(Hosted JWT 아님). 같은 접근을 무한 반복하지 않았다. 최종 신규 테스트 실패0. 기존 루트 타입13개는 현재 Source에서 재현되지 않았으므로 기존 오류로 기재하지 않는다.

## 백업·중단·복구

과거 백업3종·public64 선별 복원 PASS는 기존 사용자 인계 증거로 보존한다. 전체 Managed Supabase 복원 미검증도 그대로다. 12월 운영 적용 직전에는 백업 시점/해시/담당자/RPO·RTO를 승인서에 기재하고 현재 변경분을 보호하는 백업이 있어야 한다. 이번에는 백업 데이터에 접근하거나 새 복원을 반복하지 않았다.

각 설치 트랜잭션 오류는 즉시 중단/rollback, 결과 불명은 READ-ONLY 확인 후 판단한다. core 완료 후 addon/MFA 오류는 CLOSED 유지하고 해당 단계만 검토한다. COMMIT 뒤 이상이면 승인된 core/addon 긴급 차단, 증거 보존, 데이터 삭제 없는 수정·재검증을 우선한다. 전체 restore·DROP/TRUNCATE·기존 함수 권한 일괄 회수는 별도 승인이다. auth/provider 설정은 이 SQL 설치의 복구 대상으로 덮어쓰지 않는다.

## 사용자 승인/직접 설정이 필요한 항목

1. install-lock.json 고정 해시의 core54 + Instructor2 + MFA CLOSED 운영 적용, 유지보수 창/실행·복구 담당자/최신 백업. 아직 승인받거나 실행하지 않았다.
2. 기존 무료 호스팅 위치·정식 HTTPS URL·지속 볼륨·서버 Secret 주입. 배포 프로젝트나 URL을 임의로 만들지 않았다.
3. Supabase Google provider/redirect 공개 설정, 승인된 신원의 실제 로그인·logout/회수 시험, 필요한 Data API 노출 및 제한 EXECUTE·Gate 활성화.
4. 최초 학교 관리자 재직/위임 검증 책임·독립 승인자, 증빙/업무/감사 기록 보존·삭제·국외 저장 고지.
5. Trusted MFA의 제한 verifier 실행 신원/live-session 실행 경계와 실제 proof 시험. 완료 전 관리자 추가/이관은 계속 CLOSED.
6. SheetJS CDN403 해결 후 원본 lock 기준 clean install, 전체 Electron/출력 및 새 Source Windows 확인. 기존 제품 기능을 삭제하거나 의존성을 바꿔 통과시키지 않는다.

**정식 서비스 소스·서버·설치 패키지를 준비했으며, 아직 운영 서비스가 활성화됐다고 보고하지 않는다.**
