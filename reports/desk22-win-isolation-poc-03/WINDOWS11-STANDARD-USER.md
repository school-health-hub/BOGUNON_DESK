# Windows 11 표준 사용자 — 독립 POC 실행 지침

승인된 Windows 11 PC와 기존 표준 사용자 계정을 사용한다. PowerShell 7 및 MSVC C++ x64/Windows SDK가 미리 설치된 환경이 필요하다. 기존 권한, OS 정책, 보안 제품 설정을 변경하지 않는다. 파일 두 개를 같은 디렉터리에 둔다.

- windows-isolation-poc.cpp
- run-windows-isolation-poc.ps1

Guardian 기준을 만족하는 로컬 고정 NTFS 사용자 소유 scratch를 사용한다. C: 여유 최소 10 GiB 및 상위 경로에 reparse point가 없는지 wrapper가 검사한다. 시스템 경로와 드라이브 루트는 선택하지 않는다. 일반 세션에서 실행한다.

```powershell
$root = Join-Path $env:LOCALAPPDATA 'DESK22-POC-Scratch'
New-Item -ItemType Directory -Force -Path $root | Out-Null
pwsh -NoProfile -File .\run-windows-isolation-poc.ps1 -WorkRoot $root -JsonOutput (Join-Path $root 'WINDOWS-ISOLATION-QA.json')
Get-FileHash -Algorithm SHA256 (Join-Path $root 'WINDOWS-ISOLATION-QA.json')
```

JSON의 `actual.native.standardUser`가 true인지, 대조군 AAP 허용/대상 AAP 거부, 양쪽 package SID 허용, capability 0 및 Job 검증 결과를 각각 확인한다. 두 child는 resume 없이 정리된다. 실패나 blocking을 그대로 기록한다. 도구 설치나 승격이 필요하면 이 패키지 실행을 중지한다. 엔진·학교 문서·외부 네트워크 없이 실행하며 원본 JSON, SHA-256과 Windows 빌드 정보를 내부 승인 경로로 전달한다.
