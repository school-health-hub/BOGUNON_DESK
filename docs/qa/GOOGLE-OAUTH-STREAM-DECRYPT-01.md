# GOOGLE-OAUTH-STREAM-DECRYPT-01

작성일: 2026-12-03 (Asia/Seoul)

**PASS — 실제 411MB 번들의 2패스 스트리밍 복호화, 두 GCM 인증, 해시, 변조/입력 변경 차단, 메모리와 정리를 Windows에서 검증했다.**

제품 빌드·전체 GUI·실제 Google 인증은 실행하지 않았다.

## 기준 및 증거

- Repository/branch: school-health-hub/BOGUNON_DESK / codex/google-oauth-product-final-01.
- 시작 HEAD: f1054a5813cd8136bde3803f6559bac865669f86.
- 검증 controller SHA: **8610b6105f168c28d7fa5329644dc9387e27e65d**.
- 기존 제품 Source: **1d2069bd7d5379e16b2c6305d06d95e5f049dae2** (무변경).
- [Windows run46992998582](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46992998582): **SUCCESS**, Windows2022/Node24.
- [증거 artifact15664629740](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46992998582/artifacts/15664629740): 2,579bytes.
- 증거 ZIP SHA-256: **434605cf9b4f8a8c59e50efe1539d094fcf041d38693349366113b4cd3ff85b2**.
- 증거 만료: **2027-03-03 08:16:03 KST**.
- LARGE-STREAM-RESULT.json, PROCESS-MEMORY.json, CANDIDATE-HASHES.json, CLEANUP.json 및 비식별 stdout/stderr 보존. 평문 ZIP/EXE/설정/암호/token/Vault는 업로드하지 않았다.

## 구현과 형식 호환

신규 [google-oauth-stream-decrypt-01.mjs](../../scripts/qa/google-oauth-stream-decrypt-01.mjs)는 Node built-in만 사용한다. 기존 메모리 복호화/암호화 도구와 제품 코드는 수정하지 않았다.

기존 BOGC01 유지:
- magic6bytes + salt16bytes + IV12bytes + tag16bytes + ciphertext.
- AES-256-GCM.
- scrypt N32768/r8/p1/key32bytes/maxmem64MiB.
- AAD: BOGUNON-OAUTH-PRODUCT-1.
- 기존 암호 그대로 사용. 새 키/IV/번들을 생성하지 않는다.

1. 입력의 regular-file/비심볼릭 링크, 열린 FD와 경로의 동일성, size/mtimeNs/ctimeNs를 고정한다.
2. 64KiB씩 첫 패스 GCM 인증. 평문 청크는 폐기하고 버퍼를 지운다. 평문 파일을 만들지 않는다.
3. 첫 final 인증과 승인 ciphertext SHA-256 일치를 확인한다.
4. 입력/metadata/header를 재검사한 후 비공개 출력 부모 아래 .bogc-auth-* 폴더와 .partial을 생성한다.
5. 새 GCM decipher로 두 번째 독립 인증을 수행하며 청크를 private temporary file에만 기록한다.
6. 두 번째 final 인증, 두 패스 ciphertext/plaintext hash와 byte count, 입력 재검사를 통과한 뒤 fsync/close한다.
7. 같은 볼륨 hardlink로 최종 ZIP을 원자적으로 확정한다. 기존 출력이 있으면 실패하며 overwrite rename으로 우회하지 않는다.
8. 성공/인증 실패/취소 시 이번 호출의 임시 파일/폴더만 정리하고 key buffer를 지운 후 FD를 닫는다.

같은 FD를 유지하면서 경로 교체도 검사한다. 내용 변경은 GCM/두 패스 hash/metadata로 차단한다.
CLI에는 인증 생략이나 테스트 callback 입력 옵션이 없다.
전원 차단/강제 종료처럼 finally를 실행할 수 없는 경우 private partial이 남을 수 있으나 final ZIP으로 취급하거나 실행하지 않는다. 이번 정상/인증 실패/취소 경로는 실제 정리를 확인했다.

## 실제 대용량 검사

[기존 보존 artifact15565247801](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46799667683/artifacts/15565247801)을 실제 다운로드했다.

| 대상 | 크기 또는 SHA-256 |
| --- | --- |
| 외부 보존 ZIP | 3e164c2e64b1e61f49e32fd249383e1c10d8555acaf8d23be7a44e430fa4d24f |
| 내부 원본 envelope ZIP | 13f32077510ec98f2b52b26976589163e1d76eb8af784fdd2d29a057817efb52 |
| 실제 ciphertext | **411,088,472bytes** |
| ciphertext SHA-256 | 4502f191c2819b312e6145ee8528dc130234437b367ed6bae3b5f5d0d4e67482 |
| 인증된 plaintext ZIP | **411,088,422bytes** |
| plaintext ZIP SHA-256 | 7b28202465d960937683c5cc2b130623ce9bb55abb15ea43ad91e8d6b97865cc |

정상 실제 2패스 복호화 시간은 **3.946초**다. 전체 workflow/압축 해제/추가 변조 검사 시간과 구분한다.

| 실제 번들 검사 | 결과 |
| --- | --- |
| 기존 암호/규격 호환, 두 GCM final 인증 | PASS |
| 승인 ciphertext hash 및 실제 디스크 최종 ZIP hash | PASS |
| 사전 ciphertext1byte 변조 | AUTH_FAILED_PASS1, 최종 출력/임시 파일 없음 |
| 첫 인증 후 두 번째 패스 전 입력 변경 | INPUT_CHANGED, 최종 출력/임시 파일 없음 |
| 두 번째 패스 도중 아직 읽지 않은 ciphertext 변조 | AUTH_FAILED_PASS2, 부분 평문 정리/최종 출력 없음 |
| 검사 전/후 원본 ciphertext hash 동일 | PASS |

실패 케이스는 원본이 아닌 QA 사본에서만 수행했다. 실패 출력을 압축 해제/실행하지 않았다.
정상 final ZIP만 풀어 두 EXE의 실제 해시를 확인했다.

| 후보 | 바이트 | SHA-256 |
| --- | ---: | --- |
| Portable | 196,067,068 | 7E619C76350BC2E6345AE5406E1303EFFA389C9184F09B99C9C58F32566CF025 |
| NSIS | 214,972,617 | DFF5C8BCBAC2D8AA593D2EC8FB084613E000656C1C4A013C5A81C17916E50DCA |

## 실제 최대 메모리

| 측정 | 결과 |
| --- | ---: |
| 정상 번들 복호화의 Node OS peak RSS | 82,161,664bytes ≈ **78.4MiB** |
| 정상+실제 변조/변경 케이스 전체 Node OS peak RSS | 102,952,960bytes ≈ **98.2MiB** |
| 검증한 상한 | 256MiB 미만 PASS |
| chunk buffer | 65,536bytes |
| Node old-space 설정 | 96MiB |

process.resourceUsage().maxRSS로 OS peak RSS를 측정했다. heapUsed만으로 대체하지 않았다.
외부 PowerShell supervisor도50ms 간격으로 working set/private bytes를 샘플링해 PROCESS-MEMORY.json에 기록했다. sampled peak와 OS peak는 다른 측정이다.
위98.2MiB는 Node 검사 프로세스 기준이며 PowerShell/압축 해제/Electron/OS file cache의 합계가 아니다. 학교 PC에서도 같은 숫자를 보장하지 않으므로 전후 RAM을 확인한다.

## 집중 검사 및 정리

새 streaming 코드의 집중 **8 PASS / 0 FAIL**:
- legacy 호환/두 패스/hash.
- 첫 인증 실패 시 plaintext/temp 미생성.
- 승인 checksum 불일치 차단.
- 패스 사이 내용 변경 차단.
- 열린 FD가 같아도 경로 교체 차단.
- 두 번째 GCM 독립 실패/partial 정리.
- 두 번째 패스 중 AbortSignal 취소 정리.
- 기존 출력 및 경합 출력 덮어쓰기 차단.

기존 완료 테스트/GUI를 반복한 것이 아니다.
학교 PowerShell 파일의 Windows parser 문법 검사도 PASS다. 실제 학교 F: ACL/스크립트 실행은 접근 불가로 NOT RUN이다.

실제 Windows cleanup:
- .bogc-auth-* 디렉터리0개.
- 소유 복호화 process exited=true/exit0.
- CI private ACL 전후 동일.
- 이번 run의 private generated directory 및 plaintext ZIP/EXE/변조 사본을 정리했다.
- 다른 사용자 파일/프로세스/기존 artifact는 변경하지 않았다.
- 로그의 실제 Google client ID/secret/token/private-key 패턴은 검출되지 않았다. 모든 비밀정보 탐지의 완전한 보증은 아니다.

새 CI private 폴더에만 현재 runner 사용자/SYSTEM/Administrators ACL을 설정했다.
학교 PC의 기존 ACL을 변경하는 코드가 아니다. 학교 스크립트는 ACL을 읽고 전후 SDDL을 비교하며 불일치 시 중단한다.

## 학교 PC 최소 실행

같은 검증 commit의 두 파일을 같은 폴더에 둔다. 기존 작업 트리를 강제 checkout/reset하지 않는다. 기존 QA checkout 또는 별도 승인 tools 폴더를 사용한다.

- [Invoke-GoogleOAuthStreamDecrypt.ps1](../../scripts/qa/Invoke-GoogleOAuthStreamDecrypt.ps1)
- [google-oauth-stream-decrypt-01.mjs](../../scripts/qa/google-oauth-stream-decrypt-01.mjs)

대상 root: **F:\BOGUNON_OAUTH_QA_PRIVATE**.
기존 Node를 사용하고 npm 설치/빌드는 하지 않는다. Node/도구가 없거나 PowerShell 실행 정책에 막히면 임의 전역 설치/정책 우회를 하지 않는다.

~~~powershell
powershell -NoProfile -File .\scripts\qa\Invoke-GoogleOAuthStreamDecrypt.ps1 -ArtifactZip 'F:\BOGUNON_OAUTH_QA_PRIVATE\google-oauth-runtime-preserved-46799667683.zip'
~~~

ArtifactZip은 **보존 artifact15565247801**의 다운로드 ZIP이다. 원본 artifact15565121432 ZIP과 외부 해시가 다르므로 바꿔 넣지 않는다.
기존 artifact 암호를 secure prompt에 직접 입력한다. Google 비밀번호가 아니다. 암호를 인수/환경변수/채팅에 쓸 필요 없다.
stdin을 UTF-8로 전달하고 부모 PowerShell encoding은 복구한다.

스크립트 동작:
1. 기존 F: root가 존재하고 reparse 디렉터리가 아닌지 확인.
2. 기존 ACL inheritance protection과 현재 사용자/SYSTEM/Administrators 외 broad allow가 없는지 읽기 확인. 불일치면 **권한을 수정하지 않고 중단**.
3. RAM1회 사전 확인. 0.75GiB 미만이면 중단. 시스템 응답이 불안정하면 수치와 무관하게 시작하지 않는다.
4. 외부/내부 ZIP 및 ciphertext checksum 확인.
5. secure prompt →2패스 스트리밍 복호화 →프로세스 종료 대기.
6. 두 인증 성공/committed ZIP hash 확인 후에만 압축 해제.
7. 두 EXE 고정 hash, root ACL 동일 여부, 사후 RAM 확인.
8. 이 호출의 scratch만 정리하고 verified-<GUID>/LOCAL-STREAM-RESULT.json 및 검증 Portable 위치를 출력.

Portable을 자동 실행하지 않으며 이전 파일을 덮어쓰지 않는다.
학교 ACL이 이전 근거와 달라졌으면 자동 수정하지 말고 해당 항목을 중단한다. 기존 ACL PASS는 과거 근거로 유지하되 현장 읽기 확인을 생략하지 않는다.

이미 .bogc를 추출한 경우 Node 명령도 가능하지만, 학교에서는 위 wrapper의 ACL/전후 RAM guard를 우선 사용한다.

~~~text
node scripts/qa/google-oauth-stream-decrypt-01.mjs <private-cipher.bogc> <new-private-output.zip> --expected-sha256=4502f191c2819b312e6145ee8528dc130234437b367ed6bae3b5f5d0d4e67482 --password-stdin
~~~

## 복호화 후 단일 Portable 수동 검증

1. 복호화 프로세스 종료와 LOCAL-STREAM-RESULT.json의 hash/RAM 확인. 부족/응답 불안정이면 앱을 실행하지 않는다.
2. Guardian 경량 새 desktop 기준0.75GiB 및 실제 응답성 확인. 지속0.5GiB 미만이면 중단. 4GiB는 full packaging 기준이며 단일 수동 실행에 적용하지 않는다. 학교 Playwright/제품 빌드 금지.
3. 이전 PID39536이 있으면 실행 경로/시작 시각으로 동일 QA 프로세스임을 재식별한 경우에만 정상 종료. 숫자만 보고 종료/강제 종료 금지.
4. verified Portable 한 개만 QA 전용 appData/userData/sessionData/TEMP로 실행. NSIS로 운영 설치본을 교체하지 않는다.
5. [기존 런타임 보고서7.3절](GOOGLE-OAUTH-RUNTIME-QA-01.md)의 격리 환경 사용. QA root/TEST_RUN을 기록하고 재실행 복원 시 **같은 값**을 유지.
6. 사용자가 Google 공식 브라우저에서 기존 QA 계정/MFA/동의 직접 입력. 기존 전용 Calendar만 선택.
7. 기존 QA 일정 조회 →반복/참석자 없는 합성 일정1건 생성 →수정 →그 일정만 삭제. 다른 Calendar/기존 일정을 변경하지 않음.
8. 앱 정상 종료 →같은 프로필 재실행 →계정 복원 확인.

실제 학교 ACL/RAM/Portable/Google 로그인/CRUD/복원은 이번 Cloud 검사에서 **NOT RUN**이다.
Windows 대용량 스트리밍 PASS를 학교 실로그인 PASS로 표시하지 않는다.

## 변경·원격 보존

QA 전용 신규 파일:
- google-oauth-stream-decrypt-01.mjs
- google-oauth-stream-decrypt-01.test.mjs
- google-oauth-stream-large-qa-01.mjs
- Invoke-GoogleOAuthStreamDecrypt.ps1
- 기존 windows-product-qa-01.yml의 stream-only 경로
- 이 보고서

제품/기존 메모리 도구/BOGC01 규격·암호·Google 설정·기존 앱/학교 자료는 무변경.
main/integration 병합·Release·배포·학교 PC 빌드 없음.
실행 controller와 보고서 commit은 구분한다. 원격 HEAD/readback을 확인해 QA 브랜치에 보존한다. 사용할 수 없는 로컬 executor의 clean/upstream0/0을 주장하지 않는다.
