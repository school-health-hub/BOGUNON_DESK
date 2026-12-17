# DESK22-WIN-ISOLATION-POC-01 — native broker 구현 및 통합 계획

**범위:** 기존 beta.25 제품 소스 변경 없이 독립 synthetic native POC와 후속 설계만. 실제 엔진 포함 RC·배포 및 제품 활성화 HOLD.

## 1. 고정점과 경계

- R5 `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be`
- 최종 beta.25 Product `d231581a0072cc047e156544912ccbca40f967e2`
- 최종 Integration QA `2db12ff331c6d87442f9d9328e1490eb517c8559`
- 이전 조사: DESK22-DISTRIBUTION-CLOSURE-01의 WINDOWS-SECURITY-CLOSURE-PLAN.md, S01~S10. 기존 UI/IPC 및 grant, 원본 SHA와 no-clobber, 입력·출력·ZIP 제한, timeout/cancel, 기존 회귀·Windows GUI 증거를 유지한다.
- 아래 POC의 실행 대상은 native Win32 synthetic probe뿐이며 실제 Electron/이음오피스 코어, 설치본, 학교·사용자 문서는 실행/읽지 않는다. 엔진 runtime parity는 별도 Gate다.
- 관리자 권한 요구·권한 상승·별도 계정 생성·서비스·방화벽/GPO/Developer Mode 변경·loopback exemption·DNS/인터넷/외부 네트워크 probe를 금지한다. 일반 사용자 토큰 여부를 실제 검사한다. 관리자의 기존 runner token에서는 nonprivileged API만 사용하는 좁은 functional probe를 별도로 기록하되 S07은 BLOCKED다.
- C Guardian: 로컬 fixed NTFS, 기존 안전한 scratch subdirectory, 비-reparse ancestor, 10 GiB 이상 여유가 확인되어야만 unique test fixture와 제한된 MSVC build를 만든다. drive root, 시스템 디렉터리, 실제 user work location 및 C 전체 탐색/수정 금지. 기존 설치된 Visual Studio 툴체인만 사용한다.

## 2. POC test matrix

| Gate | native test identity | 필요한 근거 | 판정 한계 |
|---|---|---|---|
| S01 | S01_POSITIVE_CONTROL, S01_PROCESS_COMMIT_CAP, S01_JOB_COMMIT_CAP, S01_ACTIVE_PROCESS_CAP, S01_ACTIVE_POSITIVE_CONTROL | Job attributes로 생성 시 할당, suspended membership/limit readback, 160 MiB bounded commit positive, 서로 다른 hard cap에서 할당 실패, Job active process limit 위반 시 CreateProcess 실패(AccessDenied/NotEnoughQuota)와 정상 cap=2 positive, 종료 active=0·peak commit metrics | 이 수치는 POC용. 실제 엔진 기준 cap/CPU/리소스 프로파일 최적값 아님. |
| S02 | S02_JOB_CLOSE, S02_OWNER_FORCED_EXIT | live child의 안정 process handle, Job 마지막 handle close, 별도 소유 controller 강제종료 → Job child 종료. 실패시 해당 소유 process handle만 cleanup. | 실제 앱 Main/renderer/timeout race와 전체 후손 정리의 production 검증 아님. |
| S03 | S03_HANDLE_SNAPSHOT, S03_PARENT_RENAME, S03_LEAF_RENAME, S03_NO_CLOBBER, S03_REPARSE_JUNCTION | 단일 leaf handle-relative NtCreateFile, FileIdInfo/volume identity 및 SHA256; rename 거부, FILE_CREATE collision, no-replace handle publish + 기존 바이트/SHA 유지; 위임된 synthetic junction tag 확인 | root traversal은 경로 기반 사전검사 후 pinning에 불과하며 arbitrary real filesystem namespace/모든 reparse tag의 동시 race, unsupported flags, hard-link/unknown-tag, OneDrive/school GPO는 미검증. |
| S04 | S04_S05_TOKEN, S04_LOOPBACK_IPV4, S04_LOOPBACK_IPV6 | zero-capability LPAC, token/readback, 같은 machine에만 열리는 synthetic v4/v6 listener positive control, WSAEACCES, listener에 새 연결 없음 | 실제 DNS, LAN, external egress, SMB, RPC/WFP packet evidence 모두 NOT RUN. 로컬 test PASS를 네트워크 완전 봉쇄라고 표현 금지. |
| S05 | S04_S05_TOKEN, S05_LOCAL_ACL | package SID 전용 fixture ACL, input read, scratch write, private synthetic fixture read/write ACCESS_DENIED | 실제 engine runtime/OS·COM·다른 job·계정·AI 자료 접근은 미검증이며 접근 시도 금지. |
| S06 | S06_PROFILE_CLEANUP, S06_SYNTHETIC_CLEANUP | ephemeral AppContainer profile 제거, fixture 정리, known names만 삭제 | crash/restart janitor·디스크 forensic·backup/pagefile·전원차단은 미검증. |
| S07 | S07_STANDARD_USER | TokenElevation/Type, Administrators membership, Integrity RID; nonadmin medium/default 토큰 | admin runner는 BLOCKED. 서명/실제 학교 정책/일반 사용자 설치·실행은 추가 검증. |
| S08 | S08_STAGING_CAP | 10 GiB 사전 guard 및 제한된 fixture만 수행 | 디스크 hard quota / scratch exhaustion adversarial test는 NOT RUN. |
| S09 | S09_FUTURE_HARDENING | — | exploit mitigations/취약점 자동 검수는 NOT RUN. |
| S10 | S10_ELECTRON_ENGINE | — | Electron run-as-node + CLI/WASM parity, Win10/11 client/EDR/GPO/ARM64/NSIS/portable 설치, updater rollback 미검증. |

명령 예:

```powershell
pwsh -NoProfile -File ./poc/desk22-win-isolation-poc-01/run-windows-isolation-poc.ps1 -WorkRoot $env:RUNNER_TEMP -JsonOutput ./WINDOWS-ISOLATION-QA.actual.json
```

Worker source `windows-isolation-poc.cpp` 및 shell-free engine/test child process creation, explicit job attribute list, bounded memory, file reads 1 MiB/실행 파일 copy cap 32 MiB, no external network. Build wrapper 90초 deadline; timeout은 cleanup 보장으로 계산하지 않는다. Native JSON과 stdout SHA, 실제 run ID/commit/source SHA, OS build 및 token·Job·File ID 기반 assertion을 보존한다. `POC_PASS_SCOPE_ONLY`는 각 합성 시험 범위에만 해당한다.

## 3. POC 구현 → 실제 제품 native 경계

1. **NATIVE-BROKER-01**: 실제 표준 사용자 OS matrix 확보, launcher + typed protocol 신뢰모델 설계. C++ source를 별도 서명할 최소 Win32 helper로 분리(실험 executable은 production용으로 사용 금지). Main이 helper/엔진 버전·SHA·서명을 pinning하고 Main 전용 익명 pipe·고정 operations 및 bounded message를 전달. Renderer나 child가 임의 argv/경로/환경·토큰을 구성할 수 없게 한다. Main의 feature-config는 기본 off를 유지하고 product file 선택 계약을 임의 확대하지 않는다.
2. **NATIVE-BROKER-02**: creation-time Job assignment, CREATE_SUSPENDED, token/readback, no-breakaway, inherited handles 명시제한, Main/controller liveness(실제 process handle + pipe EOF) 연결. 정상 완료/cancel/timeout/앱 종료/renderer gone/Fatal/near-complete race에서 OS 종료 및 job count=0 확인 후 publish. 정상 엔진 합성 문서 corpus로 commit peak 및 최소 hard cap 산정. 기존 timeout 30초 및 입출력/ZIP 정책 보존. 테스트 실패시 feature unavailable; taskkill-only runtime로 자동 fallback 금지.
3. **NATIVE-BROKER-03**: grant-store 내부를 pinned native directory/file identity handle로 연결, 검증된 root 하위 단일 component 단위 해석, Windows API 조합 보장 범위, all-tag deny 및 unknown-tag refuse. same-handle snapshot+input SHA, output create-only+rename-no-replace·flush, output identity 기반 rollback cleanup. Root·부모 경합에서 오류 발생 시 원본과 기존 출력 불변. Local NTFS 범위의 안정성 입증 전 다른 filesystem/remote/root 확장 금지.
4. **NATIVE-BROKER-04**: AppContainer/LPAC zero network caps와 private staging ACL/MIC. engine용 runtime handle/path closure와 immutable signed files만 RX, 원본은 snapshot만 R, output sandbox만 RW. 핵심은 실제 Electron Node mode와 IeumOffice CLI/WASM이 이 권한에서도 실행되는가이다. 실제 엔진을 반입하기 전에 L-track 재배포 Gate와 manifest 검증 승인을 받는다. HWP/HWPX synthetic fixtures만 사용하며 no AI. Loopback 허용이나 COM capability 부여, 전체 앱 설치 디렉터리 broad ACL, 별도 Node 임의 재배포를 해법으로 사용 금지. 실제 DNS/SMB/LAN egress proof가 필요한 후속 시험은 설계 및 사용자 승인 전 실행하지 않는다.
5. **NATIVE-BROKER-05**: normal cleanup 외 crash/restart janitor, other-job read/write denial, mandatory label 확인, disk staging 과다 쓰기 처리. 제품의 no log path/content 및 기존 result scrub/TTL 유지. 손상된 ACL, profile, missing helper, signer/hash mismatch, 미지원 OS에서 existing app은 정상, 엔진만 unavailable.
6. **NATIVE-BROKER-06**: 위 증거 통과 뒤 승인된 실제 Windows 표준 사용자 클라이언트(Windows 11 학교 장치 지원 빌드, 필요한 Windows 10 지원 여부 별도 명시)에서 기존 consumer UI·IPC focused regression. 기준선 비교·전체 회귀·실제 NSIS/Portable 설치·서명·Updater rollback·최종 위험수용은 전체 통합 설계방 승인에 따라 다음 Gate로 실행.

## 4. 비용 / 운영

새 유료 sandbox, 외부 서비스, 추가 구독, 테스트 계정/권한 생성이 필요하지 않도록 Windows 기본 API 및 기존 toolchain을 사용한다. 이미 발급된 코드서명 인증서 사용 가능 여부는 별도이며, 미보유 시 비용 발생 가능성은 사용자 승인 전 HOLD. 신규 native helper 배포 및 LPAC 호환성·실제 엔진 egress 검증 실패 시 해결안을 재설계하되 기존 문서 기능을 제거하지 않는다. 현재 POC 구현은 Windows 테스트 환경의 실행, 실제 engine parity, 성능, 생산 코드 보안 감사를 완료하지 않았다.

## 5. 공식 근거

- Job Object: https://learn.microsoft.com/windows/win32/procthread/job-objects
- Creation attributes: https://learn.microsoft.com/windows/win32/api/processthreadsapi/nf-processthreadsapi-updateprocthreadattribute
- Extended limits: https://learn.microsoft.com/windows/win32/api/winnt/ns-winnt-jobobject_extended_limit_information
- Query job: https://learn.microsoft.com/windows/win32/api/jobapi2/nf-jobapi2-queryinformationjobobject
- Token information: https://learn.microsoft.com/windows/win32/api/winnt/ne-winnt-token_information_class
- LPAC launch: https://learn.microsoft.com/windows/win32/secauthz/implementing-an-appcontainer
- AppContainer profile: https://learn.microsoft.com/windows/win32/api/userenv/nf-userenv-createappcontainerprofile
- MIC: https://learn.microsoft.com/windows/win32/secauthz/mandatory-integrity-control
- User-mode NtCreateFile: https://learn.microsoft.com/windows/win32/api/winternl/nf-winternl-ntcreatefile
- File handle information: https://learn.microsoft.com/windows/win32/api/winbase/nf-winbase-getfileinformationbyhandleex
- File rename: https://learn.microsoft.com/windows/win32/api/winbase/ns-winbase-file_rename_info
- Reparse operations: https://learn.microsoft.com/windows/win32/fileio/reparse-points-and-file-operations

공식 API 문서는 각각의 primitive가 제공하는 기능을 확인하는 근거이며, 그 조합에 대한 실제 학교 Windows 환경 전체의 보장을 대체하지 않는다.

## 6. R1 실제 실행에서 드러난 우선순위와 R2 수정

[Actions Run 49944611179](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49944611179), source `9dd0fa80d2b18e99d20d0437e1df3efac8d65e1d`에서 MSVC compile+run 완료. Elevated administrative runner, S07 BLOCKED. S02/S06 synthetic 좁은 PASS. S01/S03 FAIL, S04/S05 BLOCKED. 실제 Electron/engine, 외부 네트워크 NOT RUN. 원본 JSON 및 SHA를 보존한다.

- S01 R2는 성공한 allocation과 거부된 allocation 사이의 private committed memory 차이를 측정한다. 이전 aggregate peak 103,272,448 bytes >96 MiB cap 100,663,296 bytes인 엄격한 FAIL은 유지한다. 버퍼·측정·오류 진단만 추가, cap 상향이나 PASS 조건 완화 없음. [PrivateUsage](https://learn.microsoft.com/windows/win32/api/psapi/ns-psapi-process_memory_counters_ex).
- S03 R2는 Win32 rename error 87을 직접 NTSTATUS 단위로 분리. 공식 user-mode 호출명 [NtSetInformationFile](https://learn.microsoft.com/windows-hardware/drivers/ddi/ntifs/nf-ntifs-ntsetinformationfile)과 [FileRenameInformation](https://learn.microsoft.com/windows-hardware/drivers/ddi/ntifs/ns-ntifs-_file_rename_information) 기반 단일 이름, pinned parent, replace=false 및 기존 파일/원본 불변 유지. Native API 가용성·동일 filesystem semantics 및 namespace race 증명은 여전히 required verification.
- S04/S05 R2는 [GetAppContainerFolderPath](https://learn.microsoft.com/windows/win32/api/userenv/nf-userenv-getappcontainerfolderpath)로 container LOCALAPPDATA를 생성된 package SID에서 산출하고, 고정 private TEMP/TMP 및 최소 환경을 보존한다. LPAC/zero caps, sandbox fail-closed 그대로. error 203의 원인 확정 전 최소 진단 변경이다.
- R2 실제 [Run 49945290011](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49945290011), Source `a78bbc1b9ecafc6afe6675c6130a2228a8d41675` 결과를 확보했다. 원본 QA SHA-256 `8e45ee56c3df49a86b3f42c50aaf94e0e4ae1424b03cf915fe88bf15f3c6903d`. 동일 elevated admin runner, S07 BLOCKED 유지.
- S01: 거부 Win32 1455 및 private commit 93,663,232 bytes 전후 동일이라는 narrow allocation PASS; kernel peak 103,268,352 > 100,663,296 bytes strict FAIL 유지. 이후 job completion notification·동시 다중 process aggregation·성공/실패 accounting 증거와 실제 engine corpus limit 산정 필요.
- S03: native handle-relative collision 0xC0000035, 새 이름 성공, output identity/hash 및 기존/원본 보존 PASS. 생산 파일 broker 후보로 채택 검토 가능하지만 full namespace/unknown tag/time-of-check race 품질은 별도 검증.
- S04/S05: R2에서 launch는 통과했으나 suspended token 검증 오류 87로 resume 전 종료. 원인 오인 방지를 위해 이후 각 TokenInformationClass, expected SID, zero capability 및 IL/Job checks를 개별 기록하고 표준 사용자 환경 및 지원 OS에서 재시험. 권한 추가·capability 완화·unrestricted fallback 금지. IPv4/IPv6 negative controls와 local ACL 실제 child access는 NOT RUN으로 유지.
- 세 번째 native run은 수행하지 않았으며 R1과 R2의 실패 원본 모두 보존했다. 실제 Electron Node mode 및 engine runtime, DNS/SMB/외부 egress, 표준 사용자 및 제품 패키징은 NOT RUN/HOLD.
