# Native broker 준비 판정 — BLOCKED

| 후속 승인 경계 | 필요한 증거 |
|---|---|
| Job hard cap | 96 MiB strict 실패와 completion 메시지 보존. 동시에 held allocations의 private samples, OS가 지원하는 Job 전체 commit 관측과 kernel peak accounting을 대응시켜 원인 확정. 관측되지 않은 kernel semantics는 승인 근거에서 제외 |
| LPAC | 승인 Windows 환경에서 호환 가능한 LPAC 조회 계약과 error 87 원인 확인. suspended 상태의 package SID, capability, integrity, Job 한도 및 확정 LPAC 검증 이후에만 resume |
| Child 격리 | LPAC 통과 후 합성 입력, scratch 출력, 다른 작업 fixture 거부, isolated IPv4/IPv6 deny와 positive control. 미검증 외부 경계는 NOT RUN |
| 일반 사용자 | 실제 표준 사용자 토큰으로 run하고 관리자 runner 성공은 별도 기록 |
| 엔진 | 배포 권리·반입이 확인된 독립 승인 환경에서 Electron Node 모드·CLI/WASM·합성 HWP/HWPX·오프라인·정리를 검증 |
| 파일 경계 | reparse point를 기본 거부하고 unknown tag 증거를 별도 확보. handle/reference 고정, same-volume/file identity, 다중 link 거부, no-clobber, 교체 경합 및 전용 scratch crash/restart cleanup을 승인 환경에서 검증 |

상위 단계가 실패하면 기능은 닫힌 상태로 유지한다. POC 결과로 브로커 배포나 Adapter 연결을 승인할 수 없다.
