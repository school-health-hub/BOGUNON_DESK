# Windows 11 표준 사용자 검증 패키지

승인된 실제 Windows 11 PC의 기존 표준 사용자 세션에서 실행한다. Windows 제품 유형은 client(1), 빌드 번호는 22000 이상이어야 한다. `whoami /groups`에서 Medium Mandatory Level과 BUILTIN\Administrators 비소속(deny-only 관리자도 제외)을 확인한다. 계정 그룹이나 권한을 조정하지 않는다. 기존 설치된 PowerShell 7, MSVC x64 C++ 및 Windows SDK가 필요하다. 학교 또는 기관 정책에 따라 실행이 허용되어야 한다. 누락 사항이 있으면 중지하고 S07을 BLOCKED로 기록한다.

```powershell
Get-CimInstance Win32_OperatingSystem | Select-Object Caption,Version,BuildNumber,ProductType
whoami /groups
Get-PSDrive C | Select-Object Name,Free
```

C 드라이브 Guardian이 요구하는 가용 공간과 조직 guard를 확인한다. 최소 10 GiB 여유인 고정 local NTFS 사용자 scratch 하위 디렉터리만 사용한다. reparse ancestor나 시스템 경로를 허용하지 않는다. 압축에서 꺼낸 C++과 PowerShell 파일을 같은 디렉터리에 둔 다음 실행한다.

```powershell
$scratch = Join-Path $env:LOCALAPPDATA 'DESK22-POC04-Scratch'
New-Item -ItemType Directory -Force -Path $scratch | Out-Null
pwsh -NoProfile -File .\run-windows-isolation-poc.ps1 -WorkRoot $scratch -JsonOutput (Join-Path $scratch 'WINDOWS-ISOLATION-QA.json')
Get-FileHash -Algorithm SHA256 (Join-Path $scratch 'WINDOWS-ISOLATION-QA.json')
```

원본 JSON의 `actual.native.standardUser=true` 및 실제 OS 빌드와 테스트 결과를 확보한다. 작성한 합성 파일, 다른 작업용 합성 SID, 로컬 IPv4/IPv6만 사용한다. 실제 문서, 외부 서버, 방화벽 조작, loopback 예외, 권한 승격은 범위 밖이다. 실패 시 결과를 보존하고 종료한다. 보관 자료에는 JSON과 digest, 환경의 비식별 버전만 포함한다.
