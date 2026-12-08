# DESK15-PRODUCTION-03 결과

2026-12-08 KST. **CONDITIONAL: 서버리스 구현·로컬 검증 완료, 운영 연결/설치/배포는 미실행.**

기준 37aa12ac4b8ca6931ce7b39dd46ea5a04b55cc58, codex/desk15-production-03. 기존 Instructor 웹 앱/ProductWorkspace/controller를 재사용하고 별도 Vercel bogunon-workspace 배포 wrapper만 추가했다. 공식 홈페이지 및 frozen 제품 Source는 변경하지 않았다.

## 구현과 검증

- 실제 PostgreSQL17.6: 신규 BFF SQL 최소권한 설치, FORCE RLS, CAS, refresh 직렬화, callback 일회 소비, 암호화, TTL, logout tombstone, 이전 학교 generation 차단 **22 PASS**. Auth/업무 API 부분은 MOCK이며 Hosted 업무 RPC를 시험한 결과가 아니다.
- MOCK Auth/HTTP + 기존 실제 컨트롤러/공식 Supabase SDK: PKCE verifier를 새 인스턴스에 복원, cold-start 업무 생성·새로고침, pending 차단, 타 학교 입력 차단, 만료 학교 선택 정리, Instructor/MFA gate, 요청 body/config 및 기존 web generation 회귀 **10 PASS**(신규9, 기존 선택 회귀1). 중복 실행은 별도 시나리오로 합산하지 않았다.
- workspace:check strict PASS. 기존 웹 번들 및 신규 Node serverless 번들 PASS. 부분 toolchain으로 수행했으며 clean npm ci/전체 Electron 빌드 PASS를 뜻하지 않는다.
- 기존 개인 데이터 저장 경로/Finance/Inventory/Dashboard/Dock/Electron 경계 변경 없음. old install-lock, xlsx0.20.3+integrity byte contract 보존을 정적으로 확인했다. 기존 Windows/대규모 동일 회귀를 다시 실행하지 않았다.

주요 수정: 새 인스턴스에서 학교 컨트롤러만 복원하면 업무 컨트롤러가 locked 상태인 결함을 재현하고 모듈 선택도 복원했다(수정1회+검증). expired_membership 명칭을 기존 계약에 맞췄다. 로컬 fixture의 privileged metadata 조회와 JWT role 형식은 검사 목적에 맞춰 수정했다. Docker internal-network 포트 연결 실패는 소유 임시 bridge+127.0.0.1 포트로 수정했으며 운영 네트워크·자격증명을 사용하지 않았다. 실패한 테스트를 PASS 집계에 포함하지 않았다.

## 남은 조건

- 새 Vercel 프로젝트/도메인/배포 및 Hosted BFF SQL/제한 LOGIN 설정 NOT RUN. 무료 plan/계정 quota/이용조건 적합성 NOT VERIFIED.
- 실제 Google OAuth/provider/redirect, Hosted 세션 회수, Managed Auth 최소권한/업무 RPC/Trusted MFA, Windows 새 Source 검증 NOT RUN.
- Cloud 게시 정책이 CDN/Auth 네트워크 변경 요청을 거부했다. SheetJS clean npm ci/XLSX 검증 BLOCKED이며 기존 버전·lock 유지. 게시 환경 소유자의 허용 설정이 필요하다.
- 최신 백업 receipt 미확인. 기존 백업3종/해시/public64 선별 복원 증거는 유지하고 전체 관리형 복원은 미검증.
- Cloud A DESK16-INSTRUCTOR-SETTLEMENT-SYNC 인계 전 old Instructor 운영 설치/활성화 HOLD. BFF는 명시적 안내로 해당 경로를 차단한다. 최종 설치 순서와 install-lock은 통합 검토 후 확정한다. 중복 데이터 구조 개발 안 함.

## 재현

저장소 root에서 exact package-lock 의존성을 확보한 후:

```sh
npm run workspace:check
npm run workspace:serverless:test
npm run workspace:serverless:db-test
npm run workspace:serverless:build
npm run workspace:web:build
cd school-workspace/production/vercel
node prepare-static.mjs
```

DB 검사는 Docker와 고정 digest PostgreSQL17.6 이미지가 필요하다. 자체 임시 DB에만 합성 fixture를 만들며 종료 시 소유 container/network만 정리한다. 기존 운영/로컬 DB에 연결하지 않는다. env 파일은 예시 이름만 제공하며 실제 secret을 ZIP/Git에 넣지 않았다.

배포/환경변수는 DEPLOYMENT.md, 기존 백업 재사용은 BACKUP_REUSE.md, 실제 운영 승인 경계는 APPROVAL_BOUNDARIES.md, Cloud A hold는 release-gates.json. Git 변경 원본과 로그·파일 해시는 인계 ZIP 및 MANIFEST_SHA256.json으로 함께 보존한다.
