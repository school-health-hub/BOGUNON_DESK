# 최신 백업 · 기존 도구 재사용

기존 도구를 다시 개발하지 않는다. 원본 기준은 qa/school-h2-p5-backup-readiness의 f5b940d170a458a426b33ada2951c6b973862b0b이다.

- docs/qa/SCHOOL-H2-P5-BACKUP-EXECUTION.md
- docs/qa/SCHOOL-H2-P4-BACKUP-RESTORE.md
- school-workspace/hosted-h1/qa/h2-p5/preflight.py
- school-workspace/hosted-h1/qa/h2-p5/seal.py
- school-workspace/hosted-h1/qa/h2-p5/plan.example.json
- school-workspace/hosted-h1/qa/h2-p5/official-2.121.0/ (공식 roles/schema/data 필터 및 provenance)

위 커밋은 별도 읽기용 worktree로 복원하고 문서의 원래 명령을 사용한다. 현재 개발 브랜치와 섞거나 도구를 복제하지 않는다. 예:

```sh
git worktree add --detach /approved/private/backup-tools f5b940d170a458a426b33ada2951c6b973862b0b
python3 /approved/private/backup-tools/school-workspace/hosted-h1/qa/h2-p5/preflight.py /approved/private/plan.json
```

preflight는 오프라인 승인·경로·용량 검사다. 실제 dump는 원본 EXECUTION 문서의 공식 CLI2.121.0 필터 + seal.py stdin 암호화 파이프라인을 그대로 사용한다. 운영 자격증명이나 dump를 이 저장소/공유 Cloud/GitHub artifact에 쓰지 않는다. set -x 금지, pipefail 필수. 키32바이트는 output 밖 별도0700/0600 보관, DB env는 TLS verify-full 및 default_transaction_read_only=on. 정확한 BogunOn direct/session-pooler만 사용하고 다른 프로젝트나 transaction pooler로 자동 대체하지 않는다.

최신 승인 계획에는 project_ref, approval_record, output_root, key_root/key_file, db_env_file, cli_workdir, required_free_bytes, max_plain_file_bytes, RPO/RTO, retention, key_custodian, restore_target, snapshot_plan을 기록한다. roles/schema/data 3종의 실제 수집 시각(KST/UTC), 각 암호화 파일 SHA-256/크기, 암호화 보관 위치·키 관리 책임자와 검증 receipt를 확보해야 한다. schema dump의 관리형 schema 제외와 data dump의 Auth/storage 데이터 포함 범위를 혼동하지 않는다. Auth provider/URL 설정은 DB dump만으로 복구되지 않으므로 별도 비밀 보관 설정 export/운영 기록이 필요하다.

현재 증거는 사용자 제공의 과거 백업3종 PASS·해시 PASS·public64 선별 복원 PASS다. **이번 변경 직전 최신 백업 receipt/파일 해시/암호화 보관처는 미확인**이며 전체 관리형 Supabase 복원은 여전히 미검증이다. 새 백업·운영 데이터 조회·추가 복원 시험을 실행하지 않았다. receipt 확인 전 CLOSED 설치 승인 완료로 표시하지 않는다.

BFF 설치 실패는 자체 트랜잭션 rollback으로 중단한다. 이미 성공한 다른 설치 단계는 자동 rollback되지 않는다. 기능을 CLOSED로 두고 이름 충돌/권한 실패를 조사한다. 데이터 삭제·schema DROP으로 재시도하지 않는다. BFF 긴급 중단은 새 프로젝트 feature gate closed/배포 중지와 제한 LOGIN principal 연결 차단을 별도 승인 범위에서 수행한다. 기존 core54 emergency 차단은 원래 패키지를 유지하며 Instructor 순서·새 install-lock은 Cloud A 통합 후 확정한다.
