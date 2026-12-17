# DESK22-WIN-LOADER-DIAG-01 후속 Native Broker 계획

## (1) POC 해석과 중단 규칙

기존 Job Object, 정확한 AppContainer SID 및 무권한 capability, LPAC opt-out, 생성 중 Job 할당·정지 token 검사, package-specific ACL, root handle 검증, no-clobber, fail-closed 출발점 그대로 유지. POC04 0xC0000142는 DLL 초기화 실패 상태이나 실패 DLL 또는 denied resource가 아직 식별되지 않았다. 신규 원형·최소 CRT·no-CRT 세 이진 파일을 실제 AC 및 LPAC entry sentinel과 static imports로 비교했다. 6/6 모든 entry 실패(0xC0000142), pre-resume token 및 Job/AAP·package DACL 대비는 PASS, 실제 child 접근 NOT RUN, 모든 Job active zero 및 ephemeral profile/fixture cleanup PASS. 최초 wrapper property 오류는 보존했고 한 줄 교정으로 실제 run을 완료했다. 마지막 Run 49951988780, Source e4e36243797ec469b24c185893b2cdd1310e8db1, JSON SHA-256 ad2069f521c91d66c6c534c5c1a544ea1d2d1cfc10ef17e61652d3ac008970cb. 동일 hosted runner의 반복 실행은 중지. 정확한 DLL 및 root cause 미확정. 
- AC와 LPAC 모든 entry 실패: container launch 환경/profile/loader 및 최소 probe 구성 확인 우선; 특정 DLL 확정 금지. 
- AC entry 성공, LPAC 실패: AAP opt-out/LPAC에서만 필요한 loader 의존성 가능성 조사. 파일/레지스트리 broad grant 추가 또는 LPAC을 AC로 교체 금지.
- CRT-free LPAC entry 성공, CRT min LPAC 실패: CRT 초기화 또는 CRT 포함 import/의존성 차이 가설. 순차 minimal API import/startup 단계 진단을 설계. CRT min 성공, 원형 실패: 원형 추가 dependency 또는 초기화 코드 가설. 각각 직접 import graph 좁히기; 원형의 실제 권한 접근 검사를 성공이라고 해석하지 않는다. 
- 최소 binary만 성공: 같은 immutable 정책에 대한 최소 child의 한정된 파일/loopback test를 별도 후속으로 설계. 실제 engine과 동등한 것으로 처리하지 않는다. 이음오피스 재빌드 또는 엔진 교체는 승인 없이 하지 않는다.
- 원형 LPAC sentinel 성공: 사전에 정의한 synthetic ACL read/write, distinct package denial, child restriction denial, 실제 parent-owned IPv4/IPv6 loopback WSAEACCES 및 no pending accept, job active=0 시험으로만 진입.
- Full production launch는 NOT RUN. 기존 strict memory FAIL은 별개의 release blocker.

진단은 오직 공식 API 문서, static import inspection 및 각 binary exact exit stage를 사용한다. GFlags loader snaps는 registry/kernel/image 설정 변경을 요구하므로 제외; 관리자 ProcMon 및 실제 network probes도 제외. 공개 Microsoft Q&A Win32 채널 질문 초안에는 합성 실행 최소 코드, 공개 Windows 버전, exact NTSTATUS, token/ACL 대비 결과, import table, 재현 단계만 포함. 저장소/학교명, 사용자 경로, 토큰, 원본 문서를 공개하지 않는다. 공개 게시 별도 승인, 유료 서비스 없음, 답변 보장 없음. [Official Win32 tag](https://learn.microsoft.com/en-us/answers/tags/224/windows-development-api-win32), [질문 품질](https://learn.microsoft.com/en-us/answers/support/quality-question).

## (2) 실제 표준 사용자 판정·실행 계획

Windows Server 2025 10.0.26100.0 x64 hosted runner의 교정 Run에서 elevated=true, adminMember=true, elevationType=1, integrityRid=12288, standardUser=false 실제 확인되었다. S07 **BLOCKED_NOT_STANDARD_USER**. 별도 로컬 승인 실행 장치/조직 표준 사용자 세션에서 일반 사용자가 직접 일반 권한 PowerShell로 동일 SHA의 좁은 synthetic probe를 실행해야 한다. 
1. 실행 전 NTFS 물리 root, 10GiB 이상 여유, OS 버전/빌드, binary source SHA를 확보. 생성한 고유 scratch만 사용한다. C Guardian 미달 시 중단.
2. 프로세스 token `TokenElevation`, admin membership, elevation type/mandatory integrity를 확인한다. 실제 medium integrity 비관리 사용자와 비상승 권한 조건이 아니면 S07 BLOCKED로 명시. UAC를 끄거나 관리자 계정 생성/가상 standard token을 만들어 대체하지 않는다.
3. 기존 설치된 toolchain으로 소스 비교 진단. 없으면 새 설치 없이 BLOCKED. 소스 hash, MSVC build output, executable hashes/import digests, exact entry exits, job cleanup과 profile cleanup/잔여 known scratch를 JSON으로 보존.
4. Windows 10/11 운영 지원 범위, policy-managed standard user, password/PII 없는 synthetic cases에서 동일 경계 입증. 불가하면 제품 기능 비활성; 사용자 관리자 실행 요구 금지.

## (3) 향후 제품 native broker 구현 후보 (승인 전 구현 금지)

Main-owned opaque grants → handle-relative canonical, no-reparse pinned input/destination → grant 검증 및 source hash → readonly snapshot/private bounded scratch → native broker (signed + manifest pinned) → Job+LPAC engine launch → typed request/reply 및 bounded output result → same-handle validation / no-replace atomic write → revoke grant/consume result/cleanup. 기존 adapter & restricted Main/preload 계약 유지.
- handle-relative open hierarchy의 reparse tag reject, file ID + volume ID 검증, no share-delete pin, hard-link policy, non-clobber actual rename; root DACL은 current standard user + exact package only. OS loader의 system resources 필요와 private document root access 구별. 영구 profile 또는 broad ACL 변경 없음. 
- Job hard cap strict aggregate peak 미해결. configured caps, limit readback, concurrent successful commit/rejected alloc/aggregate peak accounting 원장과 Microsoft 공식 semantics/답변을 별도 기술 Gate에서 대조; strict peak 조건 무근거 변경 금지.
- AppContainer profile exhaustion/abnormal restart, failed start actual cleanup 및 allowlisted handle reset; nonce ACL local channel, job kill-on-close, no unrestricted fallback. 
- Missing broker, unknown binary digest, token or DACL verification fail, loader failure, denied resource: engine unavailable. Existing ODT, PNG/PDF, AI consent and non-engine features remain; no automatic fallback to privileged launch.
- S10 actual Electron run-as-node and approved manifest-pinned IeumOffice version on standard user, newline/paths/table/read/create/edit/file reopen tests. S04/S05 local child isolation+no-network capability actual evidence independent of third-party runner firewall; org-managed LAN/DNS test requires separate safe controlled environment. No public probe.
- Existing product SHA, updater, Release, builder, packaging, actual AI and source changes HOLD. Security and distribution closure not implied by POC-only success.

## (4) 비용

현재 독립 진단은 기존 Windows hosted runner 한정 및 설치된 MSVC, 신규 유료 서비스/지원 없음. 조직 승인 실제 표준 사용자 Windows 검증 환경이 필요하며 그 환경 가용성 및 라이선스 비용 여부는 미확정이다.

**최종 준비 판정: BLOCKED.** S01 strict aggregate peak FAIL, S04/S05 raw FAIL (entry precondition), S07 실제 표준 사용자 BLOCKED, S10 실제 Electron/IeumOffice NOT RUN — production native broker 구현 및 엔진 포함 RC HOLD.
