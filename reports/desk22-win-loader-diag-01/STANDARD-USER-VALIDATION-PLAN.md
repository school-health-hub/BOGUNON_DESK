# 표준 사용자 실제 Windows 검증 계획 — DESK22-WIN-LOADER-DIAG-01

**BLOCKED_NOT_STANDARD_USER / 실행되지 않음**

## (2) 실제 표준 사용자 판정·실행 계획

Windows Server 2025 10.0.26100.0 x64 hosted runner의 교정 Run에서 elevated=true, adminMember=true, elevationType=1, integrityRid=12288, standardUser=false 실제 확인되었다. S07 **BLOCKED_NOT_STANDARD_USER**. 별도 로컬 승인 실행 장치/조직 표준 사용자 세션에서 일반 사용자가 직접 일반 권한 PowerShell로 동일 SHA의 좁은 synthetic probe를 실행해야 한다. 
1. 실행 전 NTFS 물리 root, 10GiB 이상 여유, OS 버전/빌드, binary source SHA를 확보. 생성한 고유 scratch만 사용한다. C Guardian 미달 시 중단.
2. 프로세스 token `TokenElevation`, admin membership, elevation type/mandatory integrity를 확인한다. 실제 medium integrity 비관리 사용자와 비상승 권한 조건이 아니면 S07 BLOCKED로 명시. UAC를 끄거나 관리자 계정 생성/가상 standard token을 만들어 대체하지 않는다.
3. 기존 설치된 toolchain으로 소스 비교 진단. 없으면 새 설치 없이 BLOCKED. 소스 hash, MSVC build output, executable hashes/import digests, exact entry exits, job cleanup과 profile cleanup/잔여 known scratch를 JSON으로 보존.
4. Windows 10/11 운영 지원 범위, policy-managed standard user, password/PII 없는 synthetic cases에서 동일 경계 입증. 불가하면 제품 기능 비활성; 사용자 관리자 실행 요구 금지.


5. 승인된 비관리자 실제 Win10/11 운영 환경에서 일반 권한으로 동일 fixed source 실행; 설치된 MSVC가 없으면 개발 환경에서 build 후 hash 고정된 진단 소스/바이너리 보존 방법과 별도 검증 승인을 마련한다. Standard-user 인증 자체와 관리자 token에서 단순 restricted impersonation은 구분한다.
6. 원형/CRT-min/no-CRT-min의 entry code 비교, 동일 zero-capability AC/LPAC differential, exact job accounting, owner cleanup. 실행 전 root 및 ACL 검증, capability 추가 금지. 실제 original entry sentinel 통과 후만 isolated synthetic file and parent-owned loopback probe. 실패/blocked를 downgrade하지 않는다.
7. 실제 운영 제품, 사용자/학교 자료, 공개 네트워크, 신규 package install, policy 변경, 계정 추가, broad ACL, engine runtime, full regression 모두 이번 검증 범위에서 제외. 사용자 승인된 별도 표준사용자 test 환경 가용성 확인이 실제 다음 실행 조건이다.

## 3. 전달용 소스와 실행 형식 (승인 환경에서만)

POC04 SOURCE ZIP의 안전 운영 지침과 C Guardian 경계를 재사용한다. 새 진단에는 교정 Source `e4e36243797ec469b24c185893b2cdd1310e8db1`의 `poc/desk22-win-loader-diag-01` 세 소스가 필요하다. 통합 인계에는 첫 wrapper(증거 보존)와 교정 wrapper가 모두 있으므로 실제 검증 시 교정본만 같은 이름으로 사용한다. branch HEAD 대신 고정 Source의 파일로 실행한다. 이미 설치된 x64 MSVC만 사용하며 설치나 실행 정책 완화 없음.

기존 승인된 비관리자 Windows11 세션에서, 전용 합성 작업 폴더를 확보하고 아래 형식으로 실행한다. 사용자 자료 폴더 또는 학교 업무 공유 폴더는 사용하지 않는다. 두 placeholder는 승인된 로컬 실제 경로로 대체한다. WorkRoot는 실제 NTFS, reparse ancestor 없음, 10 GiB 이상 free 검사 대상이다. 실행 정책이 스크립트를 차단하면 우회하지 말고 BLOCKED로 남긴다.

```powershell
pwsh -NoProfile -File .\run-windows-loader-diag.ps1 -WorkRoot '<approved-local-scratch-folder>' -JsonOutput '<approved-evidence-json>'
Get-FileHash -Algorithm SHA256 -LiteralPath '<approved-evidence-json>'
```

교정 wrapper LF SHA-256 `c7a7361e9440af2b78eef3478fdd2d77e479941c6063c04e305165fe31f51a86`. Windows checkout의 CRLF 차이는 Git blob 또는 LF 정규화 해시로 별도 확인한다. 승인된 기존 기기 확보 전까지 S07은 BLOCKED다. 실행 결과 JSON은 비공개 검토 경로에 전달하며 개인 자료/절대 경로/환경변수·인증정보 공개 금지.
