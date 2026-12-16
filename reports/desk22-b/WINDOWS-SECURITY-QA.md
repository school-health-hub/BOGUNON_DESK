# Windows 보안 QA

## PASS

- 허용 root 외부, ADS, UNC, symlink, junction 경로 차단: `PATH_FORBIDDEN`
- manifest 실행 중 변조: `ENGINE_CORRUPT`
- 손상 문서: `CORRUPT_DOCUMENT`
- sender 간 조회/취소 격리: `JOB_FORBIDDEN`
- 완료 작업 취소 거부: `JOB_COMPLETED`
- 취소 결과: `CANCELLED`
- 결과 소비 후 본문 제거, 60초 TTL 후 `JOB_NOT_FOUND`
- dispose 후 임시 항목 0개
- 인증정보 및 proxy 환경변수 child 미상속
- `shell:false`, `windowsHide:true`, 표시 콘솔 창 0개
- harness 종료 후 잔여 Electron process 0개
- 원본 SHA-256 보존, 기존 결과 overwrite 금지

## PARTIAL / NOT RUN

- junction과 symlink는 실측했지만 그 밖의 모든 Windows reparse tag 유형은 NOT RUN.
- process 종료·취소는 실측했으나 별도 악성 손자 process를 생성한 Job Object 강제 종료는 NOT RUN.
- OS Job Object memory hard cap은 미구현. 초기 단계에서는 동시 실행 1, 입력/출력 제한과 timeout을 유지하되 B2에서 Job Object 도입을 검토한다.
- focused tests 4건 실패는 B2 분석 대상이며 기대값 완화로 숨기지 않았다.
