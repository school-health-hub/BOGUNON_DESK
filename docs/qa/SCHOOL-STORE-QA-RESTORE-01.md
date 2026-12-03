# SCHOOL-STORE-QA-RESTORE-01

2026-12-04 KST. 학교 PC에서 집 PC 외장하드 없이 Store QA 자료를 복원했다.

| 항목 | 결과 |
| --- | --- |
| 환경 | Windows 11 Pro 10.0.26300 x64. C: 약 50.84 GiB, F: 약 116.56 GiB. F: NTFS. 최초 가용 RAM 877 MiB, Artifact 완료 전 재측정 2609 MiB. 최초 커밋 여유 약 14.83 GiB. 최초 BOGUNON 이름 프로세스 0개. |
| 격리 경로 | `F:/BOGUNON_OAUTH_QA_PRIVATE/school-store-qa-restore-01`. 기존 비공개 상위 폴더 ACL 및 비재분석 지점 확인. 소스·암호화 원본·검증 도구는 이 하위 경로에만 보존. |
| 소스 복원 | `feature/msix-store-no-finance-01` 인계 HEAD `a5f8eb3c8a129d4749158e42d92883da4caf7b62`. 별도 checkout 확보, 기존 worktree 유지. 패키지 자체 소스는 `ff507430f757164c95d65ea765d406b419de0eca`. |
| Artifact | PASS. [15701181049](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47068612668/artifacts/15701181049), 264583757 bytes, ZIP SHA-256 `c322c903866968ba18c6c3ee271c62eac1606c1dbcaf5b348b52dbac6c12913a`. 내부 `msix-trial.bogc` 체크섬도 보존된 manifest와 대조 성공. |
| 복호화 | BLOCKED. 지정 암호 이름을 환경 변수의 프로세스·사용자·시스템 범위와 Windows 자격 증명 관리자 목록에서 확인했으나 일치 항목이 없었다. 검증된 2-pass CLI와 학교 PC의 보안 입력창을 준비했다. 암호 입력 및 원본 MSIX 최종 SHA-256 `B4C01F776BBDB8801D95816972C44CF785C0AB49AF99DE2F1549181279908F00` 대조 대기. |
| 설치 | HOLD. 원본은 `BogunonDesk.StoreNoFinanceTrial`, `CN=BOGUNON-PRIVATE-QA`의 unsigned 패키지다. 현재 사용자 BOGUNON AppX 등록 및 TrustedPeople의 해당 QA Subject 일치 항목은 조회되지 않았다. 클라우드는 일회성 테스트 인증서로 별도 사본을 서명했다. 학교 PC 사용을 승인받은 서명 사본·신뢰 절차가 확인되기 전까지 설치하지 않는다. |
| 학교 PC 실사용 QA | NOT RUN. MSIX 실행, 합성 일정, 외부 경로 암호화 백업, 제거·재설치, 복원, 일치 확인 및 종료는 설치 승인 이후 수행한다. 기존 Server 2025 x64의 성공 증거는 [Store 백업 QA](STORE-DATA-BACKUP-01.md)에 보존되어 있다. |

집 PC와 달리 학교 PC에서 원격 소스와 암호화 원본을 독립 확보했다. 현재 재개 지점은 기존 Artifact 암호의 로컬 보안 입력이다. 복호화가 성공해도 QA 서명과 신뢰 승인은 별도 게이트다. 제품 소스, 운영 설치본, Finance 데이터, 인증서 저장소 및 GitHub Secret을 변경하지 않았다.
