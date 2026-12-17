# DESK15-PRODUCTION-02 — CLOSED 설치 승인 요청 (미승인)

2026-12-08 KST. 준비 기준 ab235c8878a81329481e836583e4b162320d63b8.
대상 BogunOn `xxownwxxajzrviuvvfiu`, Sydney, database postgres만. BAERURI/새 프로젝트/유료 전환/실계정/활성화 제외.

## 최신 READ-ONLY 사전점검

PG17.6, current_user=session_user=postgres, NOSUPERUSER/BYPASSRLS/CREATEROLE, DB CREATE/public CREATE grant option, Auth4열 SELECT/USAGE/uid/jwt EXECUTE/users.id REFERENCES 확인. Auth CREATE/소유자 SET ROLE 불가, authenticated Auth 원본 SELECT 불가. 예정 Workspace/Instructor/MFA 스키마와 ws_역할/public ws_함수 없음. 기존 public 일반 테이블64/RLS232/SECURITY DEFINER20. 실제 사용자/Auth 행·백업 내용은 조회하지 않았다. 설치가 성공했다는 증거는 아니다.

## 백업 상태 — 승인 전 채울 것

과거 운영 백업3종·해시 PASS, public64 선별 복원 PASS를 사용자 인계 증거로 유지한다. **이번 접근 범위에서는 최신 백업 시각·해시·암호화 보관처·복구 담당자 영수증을 확인하지 못했다.** 이 과거 증거를 최신 백업으로 바꾸어 쓰지 않는다. Managed Auth/Storage 실제 파일/프로젝트 설정/암호화 키 전체 복구는 미검증. 추가 복원 시험은 하지 않았다.

실행 전에 아래 필드를 운영자가 확인한다. 원문 DB 덤프·인증정보를 공개 저장소/채팅에 첨부하지 않는다.

- backup_snapshot_at: 미확정
- backup_3_artifact_ids_and_sha256: 미확정(기존 비공개 영수증 참조)
- encrypted_location_and_custodian: 미확정
- installer / recovery_operator / approver: 미확정
- maintenance_window / RPO / RTO: 미확정
- managed_full_restore_unverified_risk_accepted: 미승인

## 고정 설치 파일

install-lock.json 및 SQL 원본은 변경하지 않았다. 다음7개 전부 SHA-256 일치.

| 파일 | SHA-256 |
|---|---|
| `school-workspace/school09d0/sql/00-hosted-preflight-select.sql` | `be541aaa486d4dae5074a721e069898abe7216d74fb1642534588b9fc381e426` |
| `school-workspace/school09d0/sql/01-install-closed-candidate.sql` | `bb18855935e71646343312b83c3d77428eb56ae235419220c01b4aa2b08dedac` |
| `school-workspace/school09d0/sql/02-postflight-select.sql` | `db2a72022e8fc8d74efc0222fb41e3f92ba5db6dc6427038efd5a260c157e290` |
| `school-workspace/school09d0/sql/03-emergency-close.sql` | `35c9cc7517d6f86dc4ab0a46a848dbc8d8dddd95c8847082bf8e14ba688b580c` |
| `school-workspace/hosted-h1/sql/01-instructor-addon-closed.sql` | `5391cf78bacc5d4fca3a9584f6c073b416dbbf7b92203f297aaff7df47285bb0` |
| `school-workspace/hosted-h1/sql/02-emergency-close-addon.sql` | `1fab06b2addccf71179b36290cbc620acfca80083fbe22138a6f9955f91d0674` |
| `school-workspace/admin-mfa/closed-candidate.sql` | `8a4854cc2fc377d79aeb1ad075c13507c97abd4c5cfbf57c89d4c3020950a38f` |

## 적용 범위·순서

1. endpoint/신원/백업 영수증/해시 대조 후 D0 00 READ-ONLY.
2. D0 01 단일 트랜잭션 CLOSED foundation/core54 설치, 이어02 비파괴 사후검사.
3. H1 Instructor addon CLOSED 설치. core manifest54는 유지하고 별도 근무관리2개 추가.
4. MFA CLOSED 후보 설치. verifier 로그인/운영 권한·사용자 관리자 추가·이관은 활성화하지 않음.
5. 공개56 및 대응 내부 함수 CLOSED, 역할·owner·FK·RLS·기존 public/Auth 구조 불변 확인 후 종료.

새 영역: workspace/workspace_private/workspace_auth_bridge/workspace_bootstrap + workspace_instructor/workspace_instructor_private + workspace_admin_mfa 및 SQL에 명시된 제한 역할/함수/테이블/정책/인덱스. 기존 public에는 원본54+2 wrapper를 추가한다. 기존 personal/public/Auth 객체의 데이터·정의·설정은 변경 대상이 아니다. postgres 소유 제한 Auth bridge2개는 기존 검토된 예외이며 광범위 Auth GRANT를 추가하지 않는다.

각 파일이 개별 트랜잭션이므로 addon/MFA 오류가 완료된 foundation까지 자동 취소하지 않는다. 그 상태에서 CLOSED 유지하고 중단한다. owner/FK/Managed 호환성 실설치 결과는 아직 NOT RUN. 기존 activate-local/격리 migration/일괄 EXECUTE는 운영에 사용하지 않는다.

## 명령 준비 — 이번에 실행하지 않음

`node school-workspace/production/production02/tools/print-commands.mjs <phase>`는 해시를 검증해 psql 인자 배열만 출력한다. DB 연결·명령 실행 기능은 없다. phase는 preflight/foundation/instructor/mfa/close-core/close-instructor다.

출력의 `service=bogunon-workspace`는 운영자의 기존 private libpq 서비스 설정에 연결해야 한다. 실행 전 실제 hostname/ref·PG user/database·TLS·credential 경로를 독립 확인한다. 서비스 이름/GUC marker만으로 대상 증명하지 않는다. 비밀번호를 명령 인자나 출력에 넣지 않는다. `-X`, ON_ERROR_STOP 및 원본 파일의 BEGIN/COMMIT을 유지한다. 파일을 잘라 auto-commit하지 않는다.

## 중단·긴급 차단

해시/대상/객체/권한 drift 또는 오류는 즉시 중단, 미COMMIT은 rollback. COMMIT 결과 불명이면 READ-ONLY 상태 확인 전 재실행하지 않는다. 사후 CLOSED 검사가 실패하면 Gate 유지, 승인된 core03 및 addon emergency로 신규 RPC 실행 차단을 우선한다. 두 차단 파일의 범위는 다르고 bootstrap/MFA verifier 권한은 별도 CLOSED를 유지한다. 대상 함수/소유자/권한이 예상과 다르면 차단도 자동 우회하지 않는다.

DROP/TRUNCATE/기존 함수 일괄 권한 변경/전체 restore는 포함하지 않는다. 전체 복구가 필요한 손상은 현재 선별 복원 근거만으로 해결을 보증할 수 없다. 이후 정상 쓰기를 잃을 수 있는 전체 restore는 별도 승인이다.

## 요청할 승인 문구 (아직 승인되지 않음)

“위 백업 영수증·담당자·유지보수 창과 전체 관리형 복원 미검증 제약을 확인한 후, xxownwxxajzrviuvvfiu에 한해 위7개 해시 고정 패키지의 단계별 CLOSED 설치와 해당 비상차단을 승인한다. 일반 기능 활성화·MFA 관리자 추가/이관·학교 데이터 입력·Auth/redirect 변경·실계정 시험·웹 배포·전체 복원은 별도 승인으로 남긴다.”

백업 조건과 명시적 승인이 충족되기 전 실제 설치하지 않는다. 현재 설치 실행0건.
