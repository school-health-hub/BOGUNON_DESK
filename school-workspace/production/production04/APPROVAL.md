# 운영 실행 승인 경계

**검토 패키지만 준비됨. 운영 SQL·Secret·계정·배포는 미실행.**

대상은 xxownwxxajzrviuvvfiu(Sydney) 한 곳이다. BAERURI, 새 Supabase 프로젝트/유료 전환, 공식 홈페이지, 동결된 beta.16/업데이트/OAuth 심사 설정은 대상이 아니다.

통합 install-lock.json이 최종 검토 파일과 SHA-256, 설치 순서, recovery_only와 별도 activation_review_only를 정의한다. 이전 03 lock을 운영 승인서로 사용하지 않는다. core54 설치 원본은 불변, 기존 addon의 v1 public2는 CLOSED, 신규 v2 public6도 CLOSED다. 실제 변경은 신규 business6테이블·v2 Gate1, 신규 v2/trigger/helper 함수와 RLS·FK·GiST·identity sequence, 기존 private v1 read/write2개의 forward 구현, 독립 BFF table/schema/roles2/functions2, 기존 MFA CLOSED 설치다. 실제 개체 목록은 evidence/object-inventory.json과 잠금 SQL 원본을 함께 확인한다.

전제 조건은 다음과 같다.

- 최신 운영 백업3종의 시각·SHA-256·암호화 보관처·key custodian·RPO/RTO receipt 확인. 과거 백업3종과 public64 선별 복원은 증거로만 보존. 전체 Managed Supabase 복원은 미검증이다.
- 승인된 운영 연결 endpoint/project ref, NOSUPERUSER 설치 주체, role SET/CREATE/소유권 및 extensions의 btree_gist 설치/사용 권한 readback. SQL의 GUC project 표시는 endpoint 검증을 대체하지 않는다.
- 기존 Auth provider/URL readback과 최소 Workspace redirect 추가 승인. Calendar OAuth 설정을 삭제/덮어쓰지 않는다.
- 신설 bogunon-workspace 프로젝트, 서버 전용 Secret·ws_bff_backend만 상속하는 제한 LOGIN, HTTPS origin·CSRF, DB pooler/TLS·free plan 조건을 확인한 뒤 별도 배포 승인. 후보 URL은 아직 할당되지 않았다.
- core 최소 업무 activation, v2만의 activation, Trusted MFA 활성화를 각각 분리. 직접 관리자 추가/이관은 Trusted MFA 실검증 전 계속 CLOSED다.

CLOSED 설치가 성공해도 실제 로그인·live session 회수·학교/강사 격리 Hosted 검증을 별도 승인으로 진행하기 전 정식 활성화하지 않는다. rollback은 기능 차단·자료 보존·단계 중단을 우선한다. schema DROP/기존 데이터 삭제·자동 전체 복원은 없다.

BFF의 암호문 backup은 복호화 key가 별도 보관되어야 의미가 있다. 장애 복원 시 오래된 refresh token/로그인 flow를 정상 세션이라고 재사용하지 않고 재로그인·키 교체 여부를 운영자가 결정한다. 정상 서비스 중 임의 key rotation/DB purge는 수행하지 않았다. 퇴직·전보자는 현재 멤버십/epoch로 접근을 종료하고 학교 소유 기록은 보존한다. 정산·감사·서버 session tombstone의 보존기간·삭제 정책은 운영 승인 사항이며 자동 삭제하지 않는다.

CLOSED 설치 중 파일 하나가 실패하면 그 파일 transaction만 rollback한다. 이미 완료된 단계는 CLOSED로 보존하고 설치 ledger/checksum을 확인한다. foundation을 addon 뒤에 무조건 재실행하면 drift 보호가 중단할 수 있으므로 단계 전체를 맹목적으로 반복하지 않는다. hash가 달라졌거나 이름·legacy ID 충돌·검증되지 않은 기존 자료가 발견되면 작업을 중단하고 해당 자료를 보존한다.

최초 학교 관리자 검증 책임자·독립 승인자·재직/위임 증빙 최소 수집·국외 저장 고지 등 기존 운영 정책 승인은 자동으로 완료 처리하지 않았다. 기존 승인 기록과 보존/삭제 결정을 함께 확인해야 한다.
