# DESK22-B1 보안 검토

## 보강 완료

- 코드 내 신뢰 manifest SHA-256과 배포 manifest를 결속했다. Manifest와 엔진 파일을 함께 바꿔도 코드의 digest 검증을 우회하지 못한다.
- 매 capability/job/child 실행 직전에 1,500개 파일을 다시 검증해 최초 probe 이후 변경을 탐지한다.
- 엔진 root부터 filesystem root까지 symlink를 거부하고, 문서 경로의 canonical path 차이도 거부한다.
- job을 IPC sender 객체와 결속했다. 다른 sender의 조회·취소는 `JOB_FORBIDDEN`이다.
- destroyed/will-navigate/render-process-gone 시 owner 작업을 취소하고 결과를 제거한다.
- 완료 작업 취소는 `JOB_COMPLETED`로 거부한다. 활성 작업은 128개 이력 정리 대상에서 제외한다.
- 성공 결과는 최초 소비 직후 문서 본문을 제거하며, 모든 완료 entry는 60초 timer로 삭제한다.
- 앱 종료 시 활성 작업을 중단하고 추적 중인 임시 디렉터리와 상태를 제거한다.
- 전체 작업 deadline 30초, child 종료 확인 2초 grace 및 `TERMINATION_FAILED`, UTF-8 `StringDecoder`를 적용했다.
- 게시 직전 취소를 세 차례 확인하고 no-clobber hard-link 후 최종 경로 bytes/hash를 재검증한다. 경합 실패 시 새 결과만 제거한다.
- child TEMP/TMP/user-data/auth를 job private root에 격리하고 token/key/proxy를 상속하지 않는다.

## 검증 비용

Cloud warm/cold 3회 전체 검증은 `877.6 ms`, `448.0 ms`, `606.9 ms`, RSS `85.8–94.4 MB`였다. 무결성을 위해 job과 child 직전 검증을 유지했으며 Windows에서 다시 측정한다.

## 잔여 제한

- Windows의 일반 symlink/junction은 canonical 비교로 차단하지만 모든 reparse tag를 handle 기반으로 판별한 실측은 NOT RUN이다.
- proxy sink와 command allowlist를 적용했지만 OS firewall/network namespace 수준 차단은 Cloud 권한 부족으로 BLOCKED다. Windows QA에서 outbound deny 상태로 재검증한다.
- ZIP central-directory 확장량/entry/ratio 제한과 엔진 timeout은 적용했지만 OS Job Object memory hard cap은 미구현이다.
- Windows `taskkill /T /F`, console 비노출, 잔여 process 0개는 Windows QA 전까지 NOT RUN이다.

따라서 보안 판정은 PARTIAL이며 DESK22-C/D는 HOLD다.

## DESK22-B2 Windows 최종 검증

- 실제 부모가 실제 descendant process를 생성한 상태에서 timeout과 cancel을 각각 실행했다. `taskkill /T /F` 후 두 경우 모두 `residualDescendants: 0`으로 PASS했다.
- 실제 Main/IPC 종료 후 신규 Electron process 0, 표시 창 0, temp 항목 0을 확인했다.
- symlink, junction, UNC, ADS 및 root 외부 경로는 모두 `PATH_FORBIDDEN`으로 거부했다.
- 손상 HWPX는 `CORRUPT_DOCUMENT`, manifest 변조는 `ENGINE_CORRUPT`로 거부했다.
- Firewall outbound deny 상태에서 HWP/HWPX 로컬 처리가 PASS했다. 이는 격리 runner의 OS 차단 결과이며 제품 자체의 강제 네트워크 차단 보장은 아니다.
- token/key/proxy 미상속과 `GENOFFICE_NETWORK_DISABLED=1`, proxy sink는 유지한다.

### 잔여 위험

- OS Job Object memory hard cap은 Node 표준 API만으로 구현할 수 없고 native addon 도입은 승인 구조에 어긋나므로 NOT IMPLEMENTED다. 입력/출력 25 MiB, text 2 MiB, ZIP expanded 100 MiB/ratio 200, timeout 30초 제한을 유지한다.
- 일반 symlink/junction은 실측 PASS했으나 모든 reparse tag를 handle 기반으로 분류하는 기능은 native 경계 없이 보장할 수 없어 NOT RUN이다.
- 제품 자체가 악성 엔진의 임의 socket을 OS 수준에서 봉쇄한다는 보장은 NOT PROVEN이다. 패키징/운영 단계에서 별도 sandbox 또는 Job Object·network 정책 설계 승인이 필요하다.

B2 안전 계약 판정은 **PASS with documented residual risks**다. 통합·배포 승인을 의미하지 않는다.
