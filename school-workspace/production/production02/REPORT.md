# DESK15-PRODUCTION-02 결과

2026-12-08 KST. 기준 ab235c8878a81329481e836583e4b162320d63b8, 독립 `codex/desk15-production-02`.
**CONDITIONAL: CLOSED 설치 승인 자료 준비. 실제 설치/웹 배포/기능 활성화는 미실행.**

## 1. 운영 CLOSED 설치

최신 Hosted READ-ONLY preflight 및7개 설치/차단 SQL 해시 대조 완료. 운영 대상·범위·순서·백업 체크·비파괴 중단/복구·실행 인자 배열은 APPROVAL_REQUEST.md 및 tools/print-commands.mjs에 있다. install-lock.json/SQL 원본/기존 runtime은 수정하지 않았다.

기존 public64/RLS232/definer20, 신규 Workspace/Instructor/MFA 스키마·역할·public ws_함수0. 선행권한은 존재하나 실제 Hosted owner/FK/설치 성공을 의미하지 않는다. core54+Instructor2는 CLOSED, MFA 관리자 추가·이관도 CLOSED 유지.

과거 백업3종/선별 복원 PASS 보존. 최신 백업 영수증(시점·3종 hash·보관 담당자·RPO/RTO) 접근은 미확보다. 과거 PASS를 최신 보장으로 확장하지 않았고 복원 시험도 반복하지 않았다. 전체 Managed Auth/Storage/설정 복원 미검증 위험은 설치 승인자가 별도 수용해야 한다. 실제 승인 전 실행하지 않는다.

## 2. 기존 무료 호스팅 실사와 확정 가능한 범위

Vercel 연결에서 기존 `bogunon-desk-web` 확인:
- project ID `prj_rKMACAeIgBRbCuWKjh2FzoJAJkzw`
- team `team_bh4I5mAyK1BwXAYBGjGqARxv` / sungandi86-maxs-projects
- Next.js, Node26.x 설정, production READY 배포 존재
- verified 도메인 **https://bogunon-desk-web.vercel.app**
- 실제 요금제 billing 필드는 도구 응답에 없어 무료라는 사용자의 정책/인계 기준으로만 유지. 새 리소스·요금 변경 없음.

**정식 URL 후보:** `https://bogunon-desk-web.vercel.app/workspace`.
이는 이미 존재하는 도메인의 추가 경로 후보이며 신규 프로젝트가 아니다. 기존 루트/인증/Calendar 심사 페이지는 교체하지 않는다. 아직 route를 배포하거나 해당 경로가 Workspace로 동작한다고 검증하지 않았다. 현재 Next.js 배포의 원본 소스 연결·기존 경로와의 충돌은 배포 전 확인 대상이다.

현재 BFF는 단일 프로세스/지속 POSIX 디스크에 대한 코드이므로 Vercel Functions에 그대로 배포 불가. Function의 임시 디스크/메모리를 지속 볼륨으로 간주하지 않으며 Vercel Sandbox drive 기능을 Functions용 무료 볼륨으로 혼동하지 않는다. 운영 파일 쓰기 probe나 새 배포는 하지 않았다.

| 항목 | 기존 Node+POSIX BFF | 동일 Supabase의 서버 전용 암호화 저장 대안 |
|---|---|---|
| 실제 기존 Vercel 적합성 | 그대로는 NO-GO | 재사용 후보, 아직 미구현/미검증 |
| 세션 지속성 | 전용 지속 볼륨 필요 | 별도 private BFF 스키마에 ciphertext 저장 |
| 동시 갱신 | 파일 lock/CAS, replica1 | DB 트랜잭션/row lock + revision/fencing, 회수 tombstone |
| 세션 회수 | 파일삭제 + 서버 revoke RPC/Auth | revoke tombstone/generation을 DB에서 검증, refresh와 같은 잠금 범위 |
| 암호화 | 서버 AES-GCM key | 같은 서버 암호화, key는 Vercel Secret, DB에는 ciphertext/AAD/key-version만 |
| 클라이언트 | opaque HttpOnly/Secure/SameSite handle | 같은 계약, access/refresh/verifier 브라우저 비노출 |
| 인가·CSRF | 현재 서버 Origin/CSRF | 같은 검사 유지, 원시 Workspace/Auth 권한 부여 없음 |
| 비용/리소스 | 적합한 기존 무료 지속 호스트 미확보 | 같은 Supabase/Vercel 사용. 실제 quota/connection/휴면 한도는 운영 예산 내 검토 |

**권고:** 기존 Vercel + 기존 BogunOn의 private BFF 저장 경로. 그러나 저장소 교체만으로 배포 가능하다고 보고하지 않는다. 아래 작업이 모두 필요하다.

1. 현재 WebBffAuthAdapter의 pending flow, CallbackFlows state, Supabase SDK PKCE verifier map도 짧은 TTL의 암호화 DB 레코드로 이동. callback 원자적 consume/replay 차단, browser cookie binding 유지.
2. WebWorkspaceRuntime/SchoolController의 선택 학교·request generation을 영속화/요청별 재구성. 인스턴스 A/B·cold start에서도 현재 승인 멤버십을 재확인하며 이전 응답을 폐기.
3. 갱신과 logout/revoke의 동일 잠금·CAS/fencing. 모호한 refresh 회전 실패는 재로그인으로 fail-closed. 락 만료만으로 이전 writer의 저장을 허용하지 않음.
4. 별도 `workspace_bff_private` 및 제한 backend DB principal 후보. 일반 authenticated/anon/client/service_role 범용 호출은 금지. backend는 ciphertext/flow 상태 목적별 함수만 사용, 업무/Auth 원문 테이블 권한 없음. 이 새 schema/GRANT는 기존 install-lock 패키지에 몰래 넣지 않고 별도 SQL 검토/승인한다.
5. 위 조건의 실제 DB 부정/경합·cold-start 검증과 기존 Next.js 경로 통합 후에만 배포 승인. 현 배포된 사이트를 우선 덮어쓰지 않음.

현재 .env의 `SCHOOL_SESSION_DIRECTORY=/sessions`를 Vercel `/tmp`로 바꾸거나 `replicas=1`만 적는 것은 해결책이 아니다. 동등한 Supabase 저장소와 분산 flow/context 준비 전까지 **웹 배포 BLOCKED**다. 새 유료 서비스·프로젝트는 만들지 않는다.

## 3. SheetJS 403 실사와 복구 경로

Cloud B **Actions47766012396**, Source a4166ed…: 원본 `npm ci`, strict/build, NSIS/Portable 패키징 모두 success. workflow `.github/workflows/desktop-starter-preset-qa.yml`의 `actions/setup-node` npm cache → 원본 npm ci 경로다. 재실행/변경하지 않았다.

검증된 기존 cache metadata:
- ID11678834522
- key `node-cache-Windows-x64-npm-a2e0093917765f24cfedc95ed7916033809d03d18a32b8718d970e92af468212`
- ref `refs/heads/release/beta16-general-no-google`
- 약129MB, 마지막 접근2026-12-07

이 cache의 현재 원본 tarball bytes를 이 세션에서 가져온 것은 아니다. GitHub cache 목록은 다운로드 가능한 tarball 증거가 아니다. 암호화된 전체 제품 artifact를 복호화하거나 secret을 요구하지 않았다.

공식URL `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`의 이 Cloud 요청은403. 현재 환경 allowed hosts에 이 도메인이 없어 proxy egress 제한과 일치한다. 정확한 host 추가 요청은 **confirmation did not complete, no settings changed**로 끝났다. 자동 승인으로 간주하거나 다른 도메인/버전으로 우회하지 않았다.

복구 경로는 다음 중 하나다.
- 환경 소유자가 `cdn.sheetjs.com` 접근을 승인하면 공식URL에서 원본 tarball을 내려받고 lock의 SHA512로 검증 후 npm cache에 등록.
- 기존 승인된 Cloud B/Windows npm cache 소유자가 아래 export 도구로 동일 content-addressed bytes를 비파괴 export하고 승인된 경로로 전달. cache 경로는 그 머신에서 `npm config get cache`로 확인. 전체 QA/packaging 재실행 필요 없음.

```sh
node school-workspace/production/production02/tools/export-cached-sheetjs.mjs <기존npm캐시경로> <새출력.tgz>
node school-workspace/production/production02/tools/sheetjs-integrity.mjs <승인된원본.tgz> <이Cloud의npm캐시경로>
```

두 도구는 **원본 package-lock의 resolved/version/SHA512**가 일치할 때만 허용한다. 기존 archive/lock을 변경하지 않으며 출처 불명 파일·XLSX 삭제·버전 변경 금지. cache export/복원은 아직 NOT RUN. **SheetJS 해결 완료 아님: 허용 승인 또는 검증된 cache bytes 확보 필요.**

## 4. Google 로그인 설정과 redirect

BogunOn의 활성 modern publishable key와 legacy anon 존재는 읽기 전용으로 확인. 키 값은 보고서/Git에 저장하지 않았다. 공개 `/auth/v1/settings` GET도 시도했으나 Cloud proxy403으로 실패했다. **Google provider enabled, 현재 site URL/redirect allowlist는 NOT VERIFIED**다. DB 카탈로그나 키 존재로 Google 설정 정상이라고 추정하지 않는다.

읽기 전용 확인에 필요한 정확한 추가 host는 `xxownwxxajzrviuvvfiu.supabase.co`다. 공개 settings는 Google enabled 등을 확인할 뿐 redirect 전체 allowlist는 제공하지 않으므로 Supabase Auth URL Configuration/Google provider 설정의 승인된 관리 화면 readback도 필요하다. 관리자 secret/PAT/비밀번호를 채팅으로 요청하지 않는다.

추가 범위 후보(아직 변경하지 않음):
- Google provider의 Supabase callback: `https://xxownwxxajzrviuvvfiu.supabase.co/auth/v1/callback` (설정에 이미 있는지 확인 후 중복 추가 금지)
- 웹 Supabase redirect allowlist: `https://bogunon-desk-web.vercel.app/auth/workspace/callback` 정확한 경로. 기존 site URL은 바꾸지 않는다.
- 웹 callback 성공 후 `/workspace`로 돌아가도록 기존 handler의 기본 `/` 반환 경로와 asset/API prefix를 배포 통합 시 조정해야 함. 단순 URL 설정만으로 지원되는 것은 아님.
- Electron 기존 AccountLoopback: `http://127.0.0.1:<임의포트>/auth/callback/<48hex>` + sb_flow_id 검증. Supabase의 최소 loopback allowlist glob 문법을 확인하고 실제 반환형과 대조. 전체 `http://**` 등 광범위 등록 금지. 이번에 code-flow/호환성이 Hosted에서 성공했다고 주장하지 않음.

Calendar OAuth client·심사 후보·scope·기존 redirect·site URL은 수정하지 않았다. 실제 계정/학생/교직원 자료·Auth 설정 변경0.

## 5. 남은 사용자 설정과 판정

- **CLOSED 설치 CONDITIONAL:** APPROVAL_REQUEST.md의 정확한7해시·순서/범위 및 최신 백업 영수증·담당자·유지보수 창 확인 후 명시적 승인. 실제 설치는 이번에 하지 않음.
- **호스팅 후보 확인, 현재 배포 BLOCKED:** 기존 Vercel project/domain을 재사용하되 위 Supabase-backed flow/session/context 조건이 선행. 현재 파일기반 서버를 잘못 배포하지 않음.
- **SheetJS BLOCKED:** 환경 host 승인 또는 기존 검증된 cache 원본 확보. lock/version 불변.
- **Auth NOT VERIFIED:** 정확한 Auth host의 READ-ONLY GET 허용 및 provider/URL Configuration readback. 그 후 승인된 실제 로그인·권한·회수 시험 계획.
- Trusted MFA verifier 연결/실제 증거·최초 관리자 정책·보존/삭제 정책 완료 전 관리자 추가/이관은 CLOSED.

이번 신규 helper의4개 단위 검증만 PASS. 기존18/123/12/3,991 등 기능·복원·패키징 PASS는 재실행/증가시키지 않았다. 고정 SQL/배포/App/main/Draft/feed/OAuth 심사 후보 변경 없음. 정책상 불가능한 부분을 평문/메모리 세션·raw 권한 확대·다른 프로젝트로 대체하지 않았다.

## 환경 접근 승인 근거

사용한 [cloud-environment-runtime SKILL.md](skill://plugin_connector_1p_c5b7d5df5d7081918f2c4be5a633ed5d/cloud-environment-runtime/SKILL.md)의 [Environment changes](skill://plugin_connector_1p_c5b7d5df5d7081918f2c4be5a633ed5d/cloud-environment-runtime/references/environment-changes.md)는 “Explain what the change enables and request the owner's approval.”라고 명시한다. 공식 CDN hostname의 Cloud egress 추가가 이에 해당한다. 요청 확인이 완료되지 않아 설정을 변경하지 않았다. 이는 운영 Supabase 변경 승인이 아니며 자동 승인 심사가 거절했다고 보고하는 것도 아니다.
