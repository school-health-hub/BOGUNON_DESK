# DLL 초기화 장애 원인 범위 — DESK22-WIN-LOADER-DIAG-01

**확정: 6/6 실제 AC 및 LPAC entry FAIL, 0xC0000142. 원인 DLL 미확정.** 
POC04 frozen HEAD `209dd1c92cb8659f1ea3539cc3eac74c38c375e4`의 prior source와 실패 보고서를 재사용했다. 이전 LPAC 원형의 파일 단계 마커 부재와 DLL init 실패를 재검증만 하는 대신 3종 binary, 2종 AppContainer token 대조로 새로운 범위 축소를 수행했다.

| 가설 | 대조 | 실제 결과/한계 |
|---|---|---|
| LPAC opt-out에서만 발생 | AC / LPAC | 6/6 실패; AAP 차이 검증 PASS. LPAC opt-out 필요조건 아님. |
| C++ 추가 DLL 초기화에서만 발생 | original(6 DLL,145 API) / 최소 CRT(1 DLL,70 API) | 모두 실패. 원형 추가 DLL 필요조건 아님. |
| CRT startup에서만 발생 | 최소 CRT / CRT-free (kernel32, ExitProcess 1 import) | 모두 실패. CRT startup 필요조건 아님. |
| Winsock eagerly loaded가 유일 원인 | original에는 ws2_32, 두 최소 binary는 없음 | 모두 실패. Winsock 직접 import 필요조건 아님. |
| Job 또는 token/DACL 설정 직후 launch 불가 | 각 suspended launch, token, Job membership, exact AAP/Package SID AccessCheck | 모두 PASS; resume 이후 실제 entry sentinel 없음. |
| OS 공통 loader/전이 의존성/공통 launch 환경 | AC/LPAC에 공통되는 조건 | 여전히 가능성; DLL/API/resource 확인 불충분. OS 결함이라고 단정 불가. |
| 표준 사용자 운영 환경도 동일 | hosted runner는 high integrity/elevated admin | NOT RUN, S07 BLOCKED. |
| 원형 실제 child ACL/loopback 차단이 성공 | sentinel 조건 미충족으로 실제 access stage 미실행 | NOT RUN, pre-resume AccessCheck로 대체할 수 없음. |

MSVC 빌드 2회 성공. 최초 `49951765859`, Source `cdcc29053fbee1e9d126b30963e630e0705eb775`, SHA-256 `c3ee436e566534c344163890daf4ec46b25423402df871fac766020c5a7cf856`: import 검사 wrapper property 오타 때문에 child 시작 전 BLOCKED. 수정은 실제 기록 이름으로 교정하는 한 줄만. 최종 `49951988780`, Source `e4e36243797ec469b24c185893b2cdd1310e8db1`, SHA-256 `ad2069f521c91d66c6c534c5c1a544ea1d2d1cfc10ef17e61652d3ac008970cb`: 통제된 실제 실패. 원형의 linker `LNK4229`는 delay-load pragma 무시; 실제 import heading은 false. 두 최소 파일은 Winsock 직접 import 자체가 없어 이 조건에 대한 추가 대비가 성립한다.

### 허용 범위의 다음 원인 분리 (미실행)
- 실제 비관리자 표준 사용자의 OS/host에서 동일 synthetic matrix, 일반 권한의 **별도 entry-only control**로 binary 자체 시작 가능 여부 확인(생산 fallback 아님). 현재 non-AC control은 NOT RUN이라는 한계를 보존.
- 성공하는 minimal child가 확보될 때만 동일 LPAC DACL/token/Job을 유지한 별도 minimal synthetic file 및 parent loopback access 테스트 설계. 실제 엔진으로 승격 금지.
- 공식 [MS-ERREF](https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-erref/596a1078-e883-4972-9bbc-49e60bebca55)는 이 NTSTATUS가 DLL 초기화 실패임을 나타낸다. [DUMPBIN](https://learn.microsoft.com/en-us/cpp/build/reference/imports-dumpbin)은 직접/지연 import 확인 수단; 이 자료로 전이적 DLL 또는 실제 loader 실패 지점을 확정할 수 없다.
- [Loader snaps](https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/show-loader-snaps)의 registry/kernel/image 정책 변경 및 elevated diagnostics, 광범위 ACL 수정, capability 추가, AC fallback, 외부 네트워크는 금지. 
- 무료 Microsoft Q&A Win32 질문 자료는 별도 공개 승인 전 송신하지 않는다. 실제 코드 · 개인 자료 · 저장소명 · 사용자 경로 · 토큰 공개 없음. 답변/원인 해결 보장 아님. [Win32 channel](https://learn.microsoft.com/en-us/answers/tags/224/windows-development-api-win32), [quality questions](https://learn.microsoft.com/en-us/answers/support/quality-question).

**S04/S05 전체 raw FAIL**, 세부 pre-resume 검증 PASS, 실제 child file/network NOT RUN. 
