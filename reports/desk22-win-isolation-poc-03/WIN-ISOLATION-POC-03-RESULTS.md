# DESK22-WIN-ISOLATION-POC-03 — BLOCKED

새 시험은 실제 suspended child의 identification token과 메모리 내 DACL 두 개를 비교한다. 두 descriptor 모두 Everyone ACE를 포함하고, 두 번째 ACE만 ALL_APPLICATION_PACKAGES 또는 package SID로 바꿨다. API 호출의 성공과 접근 허용 판정을 각각 기록했다. 일반 AppContainer와 opt-out 대상을 같은 조건에서 실행 준비했으며 두 child 모두 resume 없이 종료했다.

| Windows 10.0.26100 x64 | ALL_APPLICATION_PACKAGES | 자신의 package SID |
|---|---|---|
| 일반 AppContainer 대조군 | 허용 | 허용 |
| opt-out 대상 | 거부 | 허용 |

두 토큰은 AppContainer, 예상 package SID, capabilities 0개, low integrity RID 4096 및 suspended Job 소속/한도 검증을 통과했다. 두 child 종료와 합성 정리도 통과했다. 이 결과는 해당 호스트의 **AccessCheck 동작 차이 PASS**다. Q&A의 제안은 공식 LPAC 판별 API 보증으로 취급하지 않는다. POC-02의 TokenIsLessPrivilegedAppContainer 오류 87을 원본 그대로 유지한다. 실제 child ACL·IPv4/IPv6·작업 간 격리는 **NOT RUN**이며, 동등성 채택 검토 전에는 child resume을 허용하지 않는다.

- [Windows Run 49948508151](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49948508151) 성공은 진단 실행 완료다. 실측 Source `5d023531434a842d3da58d3f3ed3721c59bea8d9`.
- 원본 JSON SHA-256 `004d678e7d037879d9999ab6cd94f44f761911d35d095ce6181cb9e263596b4c`. Raw CRLF 바이트를 유지했다.
- S07 표준 사용자 **BLOCKED**. 새 run은 elevated 관리자 runner였다.
- S01은 이 실행에서 **NOT RUN**이다. 통합 판정에서는 POC-02 strict **FAIL** 유지. S02/S03의 이전 좁은 POC PASS는 재사용하며 이 run에서 재검증하지 않았다. Raw wrapper의 BLOCKED 표시는 해당 run에 기존 assertion이 없음을 뜻한다.

## Job memory 후속 판단

[Microsoft Extended Limit](https://learn.microsoft.com/en-us/windows/win32/api/winnt/ns-winnt-jobobject_extended_limit_information)는 `JobMemoryLimit`을 Job 전체의 committed virtual memory 제한으로, `PeakJobMemoryUsed`를 Job 소속 프로세스 전체의 peak memory usage로 설명한다. [Process PrivateUsage](https://learn.microsoft.com/en-us/windows/win32/api/psapi/ns-psapi-process_memory_counters_ex)는 프로세스별 commit이며, POC의 두 샘플 합은 커널의 시간 연속 Job peak와 직접 대조할 수 없다. 문서에서 거부된 allocation의 commit charge가 peak에 반영되는지 확인되지 않았다.

기존 cap 100,663,296, kernel peak 105,607,168, live private samples 합 94,818,304 bytes, 거부와 active zero를 유지했다. 새 stress 실행은 하지 않았다. 엄격한 판정을 변경하기 위한 다음 증거는 Windows 담당자가 제공하는 거부 경로의 accounting 계약 또는 동일 Job의 commit charge/rollback을 성공·실패 호출과 시간상 결속할 수 있는 지원된 추적이다. 그 경로가 확보될 때만 고정 cap에서 단일 차등 실험을 승인한다.

## 동등성 승인에 필요한 자료

Windows 11 표준 사용자에서 같은 descriptor positive control과 opt-out 차등 결과를 확보하고, 대상의 예상 package SID·capabilities·무결성·Job 검증을 함께 확인한다. 보안 검토자가 DACL 비교가 해당 실행 계약에 충분한지 판단한다. 승인된 별도 후속 시험에서만 합성 I/O, 범위 밖·다른 작업 접근 거부, 로컬 IPv4/IPv6 deny와 positive control을 검증한다. [Microsoft Q&A 대체 관측](https://learn.microsoft.com/en-us/answers/questions/6076996/gettokeninformation-tokenislessprivilegedappcontai) · [AppContainer](https://learn.microsoft.com/en-us/windows/win32/secauthz/implementing-an-appcontainer) · [DACL 방식](https://learn.microsoft.com/en-us/windows/win32/secauthz/how-dacls-control-access-to-an-object)
