# beta.23 RC-01 · 집 PC Local Codex 인계

승인 제품 Source는 `bb1a9cc373c1ed1be5f80d8396653d15173f0586`이다. 검수용 배포물은 Windows x64 NSIS와 Portable이다. 기존 beta.22와 운영 피드는 보호 대상으로 유지한다.

## 확정 파일

[암호화 Artifact 16846648200](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49470348060/artifacts/16846648200) · 만료 2027-01-14 14:32 KST. Packaging SHA는 `d7479f912340c3a4981f614cf4075b579a99195a`다.

| 파일 | SHA-256 | Authenticode |
| --- | --- | --- |
| NSIS `BOGUNON-DESK-Setup-2.0.0-beta.23-x64.exe` | `2f1861e1adaa928ed8d7156e5319376b40f2a603e465cb8e70eba5157ef3b06e` | NotSigned |
| Portable `BOGUNON-DESK-2.0.0-beta.23-win-x64.exe` | `59aba1addda4c56328565ee60e7facb316cdcfe3e7ca6f4fb0c06233e5e01976` | NotSigned |
| GitHub Artifact ZIP | `cb02f1088d3b4229fa1504ec5def3bd7da0bde2bd3fd9df200177315cd230cca` | 해당 없음 |
| `candidates.zip.bogc` | `2c18ddc39964826880c3883811de6a8d20cec566a0f79503c3310ed62f1512c4` | 해당 없음 |

## 파일 확인과 복호화

1. 승인된 GitHub 접근 경로에서 RC Artifact를 다운로드한다. `ENCRYPTED-SHA256SUMS.txt`와 `CANDIDATES.json`을 함께 보관한다.
2. C: 10 GiB 및 F: 30 GiB 여유 공간과 Windows 검수에 필요한 가용 RAM 4 GiB를 확보할 수 있는지 확인한다. 독립 F: 작업 경로를 사용한다.
3. `Get-FileHash`로 암호문 해시를 확인한다. Node.js로 동봉된 BOGC 복호화 스크립트를 실행하고, 기존 전달 비밀값은 로컬에서만 입력한다. 비밀값은 대화, 명령 기록 또는 로그에 남기지 않는다.

   ```powershell
   $sha = ((Get-Content .\ENCRYPTED-SHA256SUMS.txt -Raw).Trim() -split '\s+')[0]
   if ($sha -ine '2c18ddc39964826880c3883811de6a8d20cec566a0f79503c3310ed62f1512c4' -or
       (Get-FileHash .\candidates.zip.bogc).Hash -ine $sha) { throw '암호문 해시 불일치' }
   $password = Read-Host '기존 Artifact 복호화 암호' -AsSecureString
   $buffer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
   try {
     [Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer) |
       node .\google-oauth-stream-decrypt-01.mjs .\candidates.zip.bogc .\candidates.zip "--expected-sha256=$sha" --password-stdin
     if ($LASTEXITCODE) { throw '복호화 또는 인증 실패' }
   } finally {
     [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer)
     $password.Dispose()
   }
   ```

4. 별도 디렉터리에 압축을 해제한다. 두 EXE의 해시를 표 및 `CANDIDATES.json`과 대조하고 실제 게시자 서명 상태를 확인한다.

   ```powershell
   Expand-Archive .\candidates.zip -DestinationPath .\beta23-rc01
   foreach ($entry in (Get-Content .\CANDIDATES.json -Raw | ConvertFrom-Json)) {
     $path = Join-Path .\beta23-rc01 $entry.file
     if ((Get-FileHash $path).Hash -ine $entry.sha256) { throw "EXE 해시 불일치 $($entry.file)" }
     Get-AuthenticodeSignature $path
   }
   ```

   호스트의 실행 정책이 차단하면 해당 상태를 기록한다.

## 격리 설치 및 확인

Windows Sandbox 또는 별도의 Windows 검수 계정을 사용한다. 기존 설치를 보유한 Windows 계정에서 NSIS를 실행하면 설치 경로를 달리해도 사용자별 설치 기록과 앱 설정이 공유될 수 있다. 검수 계정이나 일회용 Sandbox에서만 NSIS를 설치하며 기존 사용자 프로필과 인증정보를 옮기지 않는다.

설치가 끝나면 제품 정보의 `2.0.0-beta.23`을 확인하고, 수다리 제목과 종료 흐름을 확인한다. Portable 실행은 같은 격리 환경에서 별도로 진행한다. 로컬 추가 ChatGPT 호출과 운영 피드 검수는 별도 승인 전 HOLD다. 기존 사용자 설치본 교체, 공개 Release, 운영 업데이트와 홈페이지 Production 변경도 HOLD다.
