# DESK22-WIN-ISOLATION-POC-02 — BLOCKED

실제 Windows Server runner에서 합성 POC만 세 차례 실행했다. 원본 JSON은 로그에서 복원하고 기록된 SHA-256을 재대조했다. 모든 run의 overall failure는 엄격한 보안 Gate 실패를 보존한 결과다.

| Run | Source | JSON SHA-256 |
|---|---|---|
| [49946778790](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49946778790) | `0cbf16fd49576947d8211f05df72b9a84d568cbb` | `89a8302ecfe96336a03cb8010aeb936a3faccb9668406a98753d0fd31ebaeaac` |
| [49947112406](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49947112406) | `50c99181508781467fea2e594707502571060984` | `a69486159e6cc56f8321ec804848c0911a366f637c0fddab46413de470ddcec5` |
| [49947390348](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49947390348) | `3da72eeb5828c619a782a76dea5a1f38cc52d98e` | `1c7dbe26a766e62b846aea25f485abce2603c76b52d0fb817ed5b2891f7d8683` |

## S01 — strict 96 MiB Job cap FAIL

단일 child 진단에서 8 MiB 단위 11회 성공 후 error 1455로 거부됐다. 첫 실행의 거부 전후 private commit은 93,659,136 bytes로 동일했고, peak Job은 103,272,448 bytes로 100,663,296-byte cap을 초과했다. 두 child를 같은 시작 이벤트에서 경쟁시켜 별도 보고 및 release 이벤트로 할당을 유지한 마지막 실행은 아래 결과다.

- A 11회, B 0회 성공. 양쪽 거부는 Win32 1455였다. 거부 전후 private commit은 각각 93,655,040 및 1,163,264 bytes로 불변이었다. B의 성공 allocation 0은 개별 diagnostic에서 FAIL로 기록했다.
- 두 살아 있는 child의 private commit 합은 94,818,304 bytes, kernel PeakJobMemoryUsed는 105,607,168 bytes였다. private 합은 샘플이며 Job 전체 순간 commit의 직접 계측값으로 사용하지 않는다.
- completion port에서 memory 메시지 2건과 ACTIVE_PROCESS_ZERO를 받았고 종료 후 active count는 0이었다. peak가 거부된 요청의 accounting인지 성공한 다른 commit의 일시 공헌인지는 미확정이다. cap·허용 오차·strict 기대값은 유지했다.

## S04/S05 — LPAC 검증 실패

suspended 상태에서 OpenProcessToken 후 개별 조회했다. `GetTokenInformation(TokenIsLessPrivilegedAppContainer)`만 Win32 **87**을 반환했다. AppContainer 값 1, 예상 package SID, capabilities 0개, integrity RID 4096, Job 소속과 limits readback은 통과했다. 일반 AppContainer 조회 결과로 LPAC를 대신 판정하지 않았다. child resume을 하지 않았으므로 실제 child ACL과 로컬 IPv4/IPv6 차단은 **NOT RUN**이다. positive control은 parent의 loopback listener 준비 검증에 한정된다. 외부 네트워크와 운영 환경은 시험하지 않았다.

## S03/S06 — 좁은 합성 파일 시험

handle 기반 no-clobber, NTFS junction 거부, 부모 및 leaf rename 거부와 기본 정리를 재현했다. 새 hard-link 시험은 다른 합성 디렉터리 파일에 연결된 alias의 volume/file identity가 동일함을 확인하고 alias를 읽기 전에 링크 수 정책으로 거부했다. 정상 단일 링크 control과 타깃 bytes 보존도 통과했다. 전체/unknown reparse tag의 실제 fixtures, 경쟁 조건 전수 및 crash/restart janitor는 **NOT RUN**이다.

S07은 승인된 표준 사용자 실행 환경을 확보하지 못해 **BLOCKED**다. S10 실제 engine은 반입 라이선스·실행 환경 조건 미확인으로 **NOT RUN**이다. 신규 Windows run은 synthetic C++/PowerShell만 대상으로 했다. 제품 코드·Adapter·OS 설정·출시 경로는 변경하지 않았다. 첨부 ZIP은 실행환경에서 찾지 못해 고정 원격의 POC-01 source와 원본 JSON을 사용했다.
