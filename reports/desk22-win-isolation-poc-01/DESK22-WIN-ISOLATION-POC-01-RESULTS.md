# DESK22-WIN-ISOLATION-POC-01 — 독립 Windows native isolation POC 결과

## 최종 판정 (R1 + R2 실제 실행)

**BLOCKED — Windows 실제 native POC build 및 실행 완료, 일부 보안 조건 실패/차단.** 제품 자체의 OS 보안 Gate는 해결되지 않았다. 개발 가능성의 증거와 실패 원인을 분리한다.

고정 Source: R5 `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be`, beta.25 `d231581a0072cc047e156544912ccbca40f967e2`, integration QA `2db12ff331c6d87442f9d9328e1490eb517c8559`. 기존 제품·동결 기록은 변경하지 않았다.

## 1. 실제 Windows 증거

- [Actions Run 49944611179](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49944611179), 실행 Source `9dd0fa80d2b18e99d20d0437e1df3efac8d65e1d`. GitHub 고정 POC 파일 조회 성공.
- 원본 JSON: `WINDOWS-ISOLATION-QA.run-49944611179.json`, 원본 SHA-256 `b0b18ebb947948617c0d95e4d76c9f565aa116943d53733cf08b4f881d286bae` 재계산 일치. 별도 원본 그대로 보존.
- Windows Server runner 빌드 `10.0.26100.0`, 64-bit OS·프로세스, NTFS, free 236,096,806,912 bytes, 10 GiB C Guardian PASS.
- 실제 MSVC compile exit 0, probe exit 0(진단 프로세스 실행 완료의 의미일 뿐 전체 Gate PASS 아님), stderr 0, build dir 잔류 0.
- 실제 native 소스 SHA-256(Windows CRLF checkout) `1f0fdba4e084168519242d4497898fbc8b6b60e93338a1531d9229c6ef47e430`; 로컬 LF source SHA `8d572e06f9d6c8b649c3609893384df0cc9039d1982b2732033b0bb502c8762d` LF→CRLF 변환 재계산으로 일치 확인. Probe.exe SHA-256 `b1a6d79cff70d51ad4b0cada5f4fddef83c41956b30bdd35e069f37048c23549`.
- **관리자/elevated runner**: standardUser=false, elevated=true, adminMember=true, elevationType=1, integrityRid=12288(high). 실제 표준 사용자 검증 아님. 사용 중 권한 상승, 계정·OS 정책·firewall 변경은 없었다. S07 BLOCKED는 그대로 유지한다.
- 23개 고유 native 결과: PASS 13 / FAIL 2 / BLOCKED 2 / NOT_RUN 6. 이 개수는 실제 합성 native test identity 기준이며 기존 17/17·101/101 제품 검증과 다른 QA 범위.

## 2. S01~S10 실제 결과 및 출시 전 차단

| Gate | 실제 R1 결과 | 근거와 잔여 위험 |
|---|---|---|
| S01 | **FAIL** | creation-time Job assignment, per-process 96 MiB limit 및 active cap 1 vs positive cap 2 PASS. **job-wide 96 MiB peak bound FAIL**, 아래 상세. |
| S02 | POC PASS scope only | Job 마지막 handle 종료와 소유 controller 강제종료에서 안정 process handle로 child 종료 실증. 실제 앱 Main·renderer·engine·후손 경합은 미검증. |
| S03 | **FAIL** | handle snapshot·parent/leaf rename deny·junction tag PASS. **handle-relative final no-clobber publication FAIL(error 87)**. 모든 reparse·TOCTOU 미해결. |
| S04 | **BLOCKED** | zero-network cap LPAC profile 및 fixture 준비 후 launch/attribute 처리 error 203. 실제 token/loopback denial NOT RUN. DNS/LAN/SMB 별도 NOT RUN. |
| S05 | **BLOCKED** | LPAC child code 미실행: 실제 ACL deny/allow 증거 없음. |
| S06 | POC PASS scope only | ephemeral profile removal 및 known synthetic fixture cleanup, build-dir residual 0. crash/restart janitor, 실제 engine scratch는 미검증. |
| S07 | **BLOCKED_NOT_STANDARD_USER** | 실제 elevated admin/high IL runner. 표준 사용자·학교 GPO 및 설치 검증 미실시. |
| S08 | NOT RUN | 10 GiB free precheck만 PASS. disk hard quota 및 exhaustion 미실시. |
| S09 | NOT RUN | 추가 exploit mitigations. |
| S10 | NOT RUN | **실제 Electron run-as-node/IeumOffice engine은 일절 실행·다운로드하지 않음**, OS/SKU/client matrix 및 패키징 미검증. |

## 3. 정확한 R1 실패 원인 분리

### S01: OS aggregate job memory cap 검증 실패

| Native test | 설정 (process/job MiB) | 결과/성공 할당 | PeakProcessCommit | PeakJobCommit |
|---|---:|---|---:|---:|
| positive control | 256/320 | PASS, exit 200 = 20×8 MiB 성공 | 169,299,968 | 170,491,904 |
| process cap | 96/128 | PASS, exit 111 = 11×8 MiB 후 다음 할당 거부 | 93,655,040 | 94,851,072 |
| job cap | 128/96 | **FAIL**, exit 111 = 11×8 MiB 후 다음 할당 거부 | 102,060,032 | **103,272,448** |

Job cap 100,663,296 bytes보다 peak job counter가 2,609,152 bytes(약 2.49 MiB) 초과했다. 실제 allocation failure가 관측됐고 active count 0이지만, strict peak 조건을 만족하지 않아 **FAIL 그대로**다. 거부된 alloc의 일시 bookkeeping이 peak에 반영됐을 가능성은 가설이며, 공식 Microsoft API 문서는 hard-limit 및 peak 정의를 설명할 뿐 해당 실패 경로의 peak 증가 semantics를 충분히 정립하지 않는다. 따라서 OS hard cap을 실제로 넘긴 successful commit인지, 거부된 request의 counter attribution인지 미확정.

활성 child cap은 1에서 CreateProcess error 1816(ERROR_NOT_ENOUGH_QUOTA), cap 2에서 child 생성 성공, 양쪽 종료 active count zero로 좁은 검증 PASS.

**R2 최소 조사 변경:** 기존 strict peak check 유지. explicit report pipe로 실제 successful allocation 수, `GetProcessMemoryInfo(PROCESS_MEMORY_COUNTERS_EX.PrivateUsage)`를 각 성공 시점 및 거부 직전/직후 기록하고 정확한 Win32 allocation error를 남긴다. 커널 peak overshoot를 별도 표시한다. 단일 프로세스 private usage의 성공적 allocation 경계와 job-wide aggregate semantics를 혼동하지 않는다.

공식 근거: [Job extended limit](https://learn.microsoft.com/windows/win32/api/winnt/ns-winnt-jobobject_extended_limit_information), [process private commit usage](https://learn.microsoft.com/windows/win32/api/psapi/ns-psapi-process_memory_counters_ex). [Microsoft Learn Q&A의 유사 사례](https://learn.microsoft.com/en-us/answers/questions/6054259/windows-job-object-can-a-rejected-memory-commit-in)는 관찰 세부 설명 후보이지 공식 kernel guarantee로 취급하지 않는다.

### S03: handle-relative no-replace rename error 87

handle 기반 원본 snapshot SHA, 부모와 input leaf rename 거부(각 error 32 sharing violation), 실제 NTFS mount-point reparse tag 거부는 PASS. 복합 publication 시험은 error 87(ERROR_INVALID_PARAMETER)로 실패했다. 실패를 "기존 출력 덮어씀" 사건으로 간주할 근거는 없으며, 기존 공개 보호계약의 성공도 증명하지 못한다. 기존 테스트의 여러 하위 assertion이 합쳐져 어떤 조건이 틀렸는지 충분히 분리되지 않았다.

**R2 최소 조사 변경:** 같은 protected synthetic parent handle, 단일 leaf 이름, ReplaceIfExists=FALSE를 유지하며 Win32 wrapper 대신 user-mode `NtSetInformationFile(FileRenameInformation=10)`을 직접 호출하여 collision NTSTATUS 및 새 이름 publish NTSTATUS를 분리. 새 결과 파일 ID·SHA, 기존 파일 바이트와 원본 해시를 별도 기록. Win32/Native API 조합의 지원 범위는 문서만으로 단정하지 않으며 원래 실패는 별도 보존한다. absolute pathname rename, replace=true, 안전조건 완화, 기존 파일 삭제는 금지.

공식 근거: [FILE_RENAME_INFO](https://learn.microsoft.com/windows/win32/api/winbase/ns-winbase-file_rename_info), [NtSetInformationFile user-mode naming](https://learn.microsoft.com/windows-hardware/drivers/ddi/ntifs/nf-ntifs-ntsetinformationfile), [FILE_RENAME_INFORMATION](https://learn.microsoft.com/windows-hardware/drivers/ddi/ntifs/ns-ntifs-_file_rename_information).

### S04/S05: LPAC launch error 203

unique capability-free profile 생성 및 DACL fixture setup과 IPv4/IPv6 positive control 준비는 선행했지만, LPAC job/attribute/CreateProcess 처리에서 error 203(ERROR_ENVVAR_NOT_FOUND). 복합 단계의 어느 attribute/launch가 원인인지 R1 기록만으로 확정 불가. 동작하지 않은 Azure/runner 외부 네트워크나 firewall 우회가 아니라 실제 LPAC probe 미실행이다.

**R2 최소 조사 변경:** `GetAppContainerFolderPath` 공식 API로 해당 ephemeral package SID의 LocalAppData metadata를 얻어 explicit child environment에 컨테이너 자체 LOCALAPPDATA만 추가(사용자 원래 profile/env/token/secret 상속 없음). scratch 전용 TEMP/TMP 유지. Job list, capability zero, LPAC opt-out, child restriction, CreateProcess 각각 실패 stage를 기록한다. zero network caps 및 LPAC 자체 검증, no-fallback 그대로. 권한을 부여하거나 방화벽을 조작하지 않는다.

공식 근거: [Launch an AppContainer](https://learn.microsoft.com/windows/win32/secauthz/implementing-an-appcontainer), [GetAppContainerFolderPath](https://learn.microsoft.com/windows/win32/api/userenv/nf-userenv-getappcontainerfolderpath). [유사 오류 203 Learn Q&A](https://learn.microsoft.com/en-us/answers/questions/6078961/createprocessw-returns-error-203-when-a-standard-u)는 원인 특정의 가설 출처이며 API 계약이나 본 결과 증거는 아님.

## 4. R2 실행 결과 (별도 소스)

- R1 source 및 원본 JSON 변경 금지.
- `poc-r2/windows-isolation-poc.cpp` LF SHA-256 `39bddf4af69458825ff5b83f380a3c4721b1d433056fa055df72c807fe50c417`, 기존 MSVC wrapper 재사용.
- R2는 동일 Windows Server 빌드의 targeted native diagnostic이며 기존 측정 조건/보안 설정을 낮추지 않았다.

### R2 실제 증거

- [Actions Run 49945290011](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49945290011) — workflow FAILURE, 실제 build/diagnostic 수행. 실행 Source `a78bbc1b9ecafc6afe6675c6130a2228a8d41675`.
- 원본 `WINDOWS-ISOLATION-QA.run-49945290011.json`, SHA-256 `8e45ee56c3df49a86b3f42c50aaf94e0e4ae1424b03cf915fe88bf15f3c6903d` 재계산 일치.
- Windows `10.0.26100.0`, x64, NTFS free 157,864,636,416 bytes; 실제 compile exit 0, synthetic native probe exit 0(시험 결과는 FAIL 존재), stderr 0, fixture/build-dir 잔류 0.
- Windows CRLF source SHA `d83b6fb7d7a7fb297f124a9baf203e08e0eb7d101f81ae7b3d6583aaae113b61`, LF→CRLF 재계산 일치. exe SHA `86d746a32e5889746c306f4e438b2e4034dae8b3d5845850b47f02bb007d4c2e`.
- 26개 native identities: PASS 17 / FAIL 2 / BLOCKED 1 / NOT_RUN 6. elevated admin/high IL, standardUser=false, S07 BLOCKED 유지.

| Gate | R1 | R2 | 최종 해석 |
|---|---|---|---|
| S01 | FAIL | FAIL | Strict 96 MiB aggregate peak 위반 103,268,352 bytes 재현. R2 실제 성공 allocation 11개, 거부 전후 PrivateUsage 93,663,232 bytes 동일, Win32 1455(ERROR_COMMITMENT_LIMIT). 성공 commit 한도 검증의 좁은 증거는 PASS, peak overshoot의 공식 semantics와 다중 프로세스 aggregate는 UNRESOLVED. |
| S02 | POC PASS | POC PASS | stable child handle 기반 Job close 및 owner forced exit. |
| S03 | FAIL | POC PASS | 기존 대상 생성 collision, rename collision NTSTATUS 3221225525(0xC0000035), 새 이름 NTSTATUS 0, reopened output identity/hash 및 기존/원본 bytes 모두 1. 단일 synthetic NTFS 경계만 PASS, 원래 Win32 오류87 및 모든 reparse/TOCTOU unresolved. |
| S04/S05 | BLOCKED | FAIL | R2 LPAC suspended CreateProcess 성공, 그러나 복합 token verification 단계 error 87. zero capability groups, LPAC/IL/readback 등 어느 subassertion 실패인지 미분리. Resume 전에 종료했으므로 child network deny/ACL 실제 접근 검증 NOT RUN. No unrestricted fallback. |
| S06 | POC PASS | POC PASS | profile 및 known fixtures cleanup. |
| S07 | BLOCKED | BLOCKED | 동일 관리자 runner, actual standard user 아님. |
| S08/S09/S10 | NOT_RUN | NOT_RUN | 실제 engine 및 release context 검증 없음. |

R2에서 S03의 좁은 구현 대안이 실증되었다. 단일 프로세스의 committed private memory가 거부 전후 동일한 증거도 확보하였다. 그러나 S01 peak 조건을 배제하거나 S04/S05 실패한 LPAC 검증을 약화하지 않는다. R2의 token error87을 원인 특정하기 위해선 다음 승인된 standard-user 환경에서 TokenIsAppContainer, TokenIsLessPrivilegedAppContainer, TokenCapabilities, TokenAppContainerSid, IntegrityLevel 및 Job readback을 각각 오류 및 value와 함께 관측하는 독립 시험이 필요하다. 세 번째 실행은 수행하지 않았다.

## 5. 출시 판단

사용자 승인 기능을 보존할 안전한 구현 방향은 여전히 있다. R2 S03 synthetic publish PASS와 S01 실제 allocation denial 진단 성과를 보존한다. 그러나 S01 strict job peak, S03 production full reparse/TOCTOU, S04/S05 LPAC token verification, 실제 표준 사용자, OS egress·모든 reparse/경합, engine runtime 적용 등 release Gate가 남아 있다. 엔진 포함 RC는 BLOCKED/HOLD, 공개 출시도 HOLD다. 실제 제품 source·패키징·업데이터 및 운영 변경 없음. 추가 구현은 NATIVE-BROKER-IMPLEMENTATION-PLAN.md 범위에서 별도 승인 후 진행한다.
