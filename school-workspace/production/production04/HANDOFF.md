# DESK15-PRODUCTION-04 · Cloud B 인계

2026-12-08 KST. **CONDITIONAL: 코드·CLOSED 설치 후보·합성 DB 통합 검증 완료. 운영 설치·활성화·공개 배포 HOLD.**

작업 브랜치 integration/desk15-desk16-workspace-production. Cloud C 부모 77567d8c9c9f636bdde97af5ed542ffb54697036, Cloud A 부모 786f18f3f95edcbabb1e0efbe1c5ca638cc00ead, 공통 제품 a4166ede8be4e88d396350774891778ab0877c59. 두 원본 branch 및 beta.16 FINAL-04/main/기존 Draft/feed/공식 홈페이지/Calendar 심사 설정은 변경하지 않았다. 정확한 통합 Source SHA는 Git commit과 ZIP SOURCE.json에 기록한다.

## 단일 원본과 보안

Cloud A의 검토용 settlement-v2-cloud-c-handoff.sql은 보존하고 **운영 순서에서 제외**했다. 별도 production04/sql/02-instructor-v2-closed.sql이 설치 후보다. v2의 budget_periods/instructors_v2/work_logs_v2/monthly_settlements가 authoritative source이며 old instructor_schedules JSON은 삭제·수정하지 않는 archive다. 해당 행의 version은 학교 단위 동시 변경 anchor로만 증가한다. v1 public RPC는 CLOSED로 유지하고 private 호환 경로는 v2로 연결하여 JSON 쓰기 우회를 제거했다.

settings/save/delete/import/replace/settlement/budget/link/history의 기존 컨트롤러와 Electron 목적별 IPC 및 BFF allowlist를 연결했다. 새 예산기간·첫 강사 등록, 기존 강사 정보·계약 정정, 교체, 원장 확정·정정·인건비/보험 개별 지급을 같은 원본으로 처리한다. 과거 정산은 자동 확정하지 않는다. 확정 시 강사 이름·기본 설정 snapshot을 보존하고 지급명세서/XLSX worker가 확정 단가·금액·이름을 사용한다. 학교·강사별 도장 저장소는 기존 로컬 암호화 경계를 유지한다.

강사 본인 연결은 instructor_accounts의 학교·강사 ID와 membership ID+epoch다. 교사가 본인 확인 후 승인된 지원강사의 학교 member code로 연결한다. 새 강사에게 이전 강사 연결을 자동 복사하지 않는다. 재가입 epoch가 바뀌면 이전 연결도 무효다. 지원강사 read는 **직접 연결된 근무 날짜·시각만** 반환한다. 이름/급여/보험료/예산/교사 비고/정산·정정 이력·예산 ID 선택을 차단한다. 금융 테이블은 teacher-only RLS, 모든 신규 테이블 FORCE RLS, 신규 SECURITY DEFINER는 NOBYPASSRLS ws_runtime 소유다. postgres 소유 Auth bridge와 core54는 원본 그대로다. Auth 원본 GRANT를 추가하지 않았다.

## 설치 순서와 승인

최종 검토 install-lock.json을 갱신하고 파일별 SHA-256을 고정했다. automatic_activation=false, production_approved=false다. node production04/commands.mjs는 해시를 검사하고 인자만 출력한다. ../prepare-install.mjs는 검토 파일만 복사한다. 어느 도구도 DB에 연결하지 않는다.

1. 기존 D0 Hosted SELECT preflight + 새 production04 SELECT preflight.
2. 기존 D0 foundation CLOSED → 기존 core SELECT postflight.
3. 기존 H1 Instructor addon CLOSED (legacy archive/학교 version anchor).
4. 새 Instructor v2 CLOSED: 기존 JSON 투영·충돌 검증, 별도 migration ID/checksum receipt, 신규 Gate CLOSED. 기존 addon의 활성 상태를 설치 선행조건으로 요구하지 않는다.
5. 기존 Trusted MFA CLOSED.
6. 독립 BFF private 암호화 저장소 CLOSED 후보.
7. production04 SELECT postflight.

각 DDL 파일은 자체 transaction이다. 전체 순서가 단일 원자적 transaction인 것은 아니다. v2 실패는 해당 파일 전체 rollback, 이미 설치한 core/addon은 CLOSED로 남기고 중단한다. v2 재실행은 명시적 충돌로 중단하며 JSON 재투영/삭제를 하지 않는다. btree_gist extension은 extensions schema가 필요하며 Hosted 설치 주체의 trusted extension/CREATE 권한은 별도 확인해야 한다. 기존 public/Auth 개체는 교체하지 않고, v1 addon의 private read/write 구현만 v2 compatibility로 전환한다.

운영 activation은 별도 승인이다. 새 Instructor는 **6개 v2 RPC만** authenticated에 열 수 있는 검토 SQL을 제공했다. core Gate는 별도 승인으로 열려 있어야 하며, v1 public/private 및 private schema를 클라이언트에 열지 않는다. Trusted MFA 관리자 추가/이관은 계속 CLOSED다. 신규 emergency SQL은 v2 Gate와 6개 EXECUTE를 차단하며 자료는 삭제하지 않는다. core/H1 기존 긴급 차단도 install-lock recovery_only에 보존했다. BFF는 새 Vercel gate closed/제한 LOGIN 차단을 별도 승인하여 중지한다. DROP 기반 자동 rollback은 제공하지 않는다.

## 실행 증거와 한계

- **LOCAL DB 50 PASS**: PostgreSQL17.6 고정 digest, NOSUPERUSER installer, 누적 SQL(core/addon/v2/MFA/BFF), CLOSED·학교/강사/epoch 격리, 신규/기존 JSON·근무기록 CRUD/import, 교체·동일 월 순차 계약·같은 예산기간 내 중복 차단, snapshots/정정/일부·전체 지급, request receipt/version/audit, 실패 rollback, 제한 activation·emergency, 합성 DB dump/복원.
- 공용 4·5월 fixture는 실제 RPC 저장·조회로 누적 2,534,080원/잔액9,569,920원/집행률20.9% 확인.
- 복원 전후 신규 테이블/identity sequence ACL·RLS·FK/CHECK/GiST 제약을 비교했다. identity sequence의 현재 값·is_called, 함수 정의·소유자, RLS policy, 정규화 데이터와 기존 JSON의 동일성까지 비교했다. **실운영 전체 Managed Supabase 복원 PASS가 아니다.** 기존 운영 백업3종/public64 선별 복원 증거를 확대하지 않는다.
- **선택 단위·컨트롤러·UI/MOCK 회귀 39 PASS, 추가 IPC·HTTP·지연 응답 경계 38 PASS**, 실제 기존 Instructor/Product 컨트롤러 사용. DB 결과와 합산한 고유 기능 수라고 주장하지 않는다.
- **BROWSER MOCK 6 PASS**: 교사/지원강사 각390×844,900×680,980×700, 가로 넘침·48px 터치·관리 UI 제한. 캡처 evidence/browser. 실제 Windows GUI PASS가 아니다.
- workspace strict, Electron Main/Preload noEmit, root npm run build(tsc+Vite), 웹/BFF 번들 PASS. 현재 Source에서는 과거13개 타입 오류가 재현되지 않았다. lint/typecheck 스크립트는 존재하지 않아 실행 PASS로 표기하지 않는다.
- xlsx0.20.3 tarball과 SHA512 불변. 이 환경의 부분 toolchain에 XLSX 원본이 없어 clean npm ci/XLSX binary 회귀/전체 Electron 패키징은 NOT RUN. 프런트엔드 build PASS를 전체 Electron PASS로 확대하지 않는다. 공식 CDN/Auth 호스트는 현재 게시된 Cloud allowlist에 없어 기존 외부 차단이 유지된다.

## Cloud B가 새로 확인할 것

- 정확한 Source로 Windows 전체 패키징. 기존 SheetJS 공식 원본 또는 검증 cache 사용; 임의 버전/lock 변경 금지.
- Main/preload WORKSPACE_METHODS의 replace/settlement/budget/link/history 연결, frame/origin 검증과 renderer token 비노출. Preload도 신규 메서드 5개를 목적별로 추가했으며 범용 실행자는 없다.
- 새 예산기간·강사 선택과 이전 강사 출력, 선택된 budgetPeriodId/instructorId가 Main 재조회·도장 namespace·Excel 가져오기/저장에 유지되는지.
- 확정 당시 이름/단가/금액으로 지급명세서 출력, 보험·예산·도장 미포함. 출근관리부 도장3곳, 취소/재실행/로그아웃/학교 전환과 남은 프로세스.
- 강사 교체·정산/지급 UI, 작은 창·모바일 표시, 기존 개인 Inventory/일정/Finance 불변.

기존 Windows PASS는 역사적 증거로 보존하며 이번 Source에 자동 승계하지 않는다. Cloud B 출시 후보·통합 branch를 자동 수정하지 않았다.

## 외부 조건 — 실제 서비스는 HOLD

새 bogunon-workspace 프로젝트는 연결된 팀에서 현재404로 미생성 확인. 공식 bogunon-desk-web은 배포 대상이 아니다. 새 프로젝트/Secret/DB 제한 LOGIN 생성·운영 SQL·Auth redirect·실계정 로그인은 실행하지 않았다. DEPLOYMENT.md(03)의 env 이름·정확한 origin/기존 Supabase ref를 재사용한다. 무료 plan의 실제 quota/계정별 적합성은 NOT VERIFIED이며 자동 유료 전환은 없다. 원격 문서 검색은 계정 quota 증거를 제공하지 않았다.

최신 운영 백업 receipt·해시·암호화 보관처는 미확인. 기존 production03/BACKUP_REUSE.md의 원본 도구를 재사용한다. Hosted Auth provider/redirect readback, 실제 Google 로그인/세션 회수, Hosted 설치 권한/extension/FK/소유권/최소 backend principal과 DB 설치·서비스 활성화·공개 배포 승인이 남았다. 기존 Cloud 네트워크 거부를 우회하지 않았다.

운영 설치 승인 자료는 이제 통합 hash로 준비할 수 있지만 **최신 백업 및 Hosted 조건 확인 전 실행 승인 완료로 판정하지 않는다.**

기존 school05/instructors의 v1 전용 로컬 DB fixture는 이 v2 Source의 DB 검증 근거로 사용하지 않는다. 새 production04 run-db.py가 실제 누적 Hosted 후보를 설치하며, 로컬 세션 어댑터도 같은 v2 계약을 사용하도록 갱신했다. 과거 fixture의 PASS를 새 Source에 자동 승계하지 않는다.

과거 production03 Manifest는 77567d8에서만 검증한다. 현재 통합 Source의 Manifest는 production04의 별도 파일이며 과거 검증 기록을 덮어쓰지 않았다. 상세 승인 경계는 APPROVAL.md, 수정 시도는 QA_FIXES.md를 참조한다.

원장 확정 이후의 설정·근무기록 변경은 현재 조회에 반영하지만 확정 금액을 자동 재계산·덮어쓰지 않는다. 지급 금액 변경은 정정 RPC를 통해 이력으로 남긴다. install-lock의 product_base_sha는 제품 공통 기준이며 새 Source SHA를 뜻하지 않는다. 정확한 실행 Source는 인계 ZIP SOURCE.json/Git commit으로 고정한다.
