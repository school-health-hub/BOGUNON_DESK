# GOOGLE-OAUTH-PACKAGE-02

검사일: 2026-12-02 (Asia/Seoul)
**현재 최종 판정: BLOCKED — 지문 형식은 통과했으나 실제 Client ID 지문 불일치. 새 제품 빌드/패키징은 NOT RUN.**


## 지문 수정 후 재실행 — 최신 결과

사용자의 “지문 Secret 수정 완료” 후 실제 Windows 재검증을 수행했다.

- [최초 재개 run46790679966](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46790679966): 지문 형식·JSON 존재·암호 길이 모두 true. 제품 설정 검사에서 중단됐으나 당시 오류가 비식별 generic 문구뿐이었다.
- [원인 구분 재실행 run46790952665](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46790952665): controller **31266030f0f1d00c00460cf29bffc05c2fff8606**. 실제 Windows RAM13.49GiB, private 설정 검사 실패 코드 **CLIENT_FINGERPRINT_MISMATCH**.
- JSON 파싱·installed Desktop 형식·client/secret 형식 검사 후, JSON의 installed.client_id를 UTF-8 SHA-256 계산한 결과가 등록된 참조 지문과 달라 차단됐다.
- 실제 값·계산된 지문·등록된 지문은 로그/채팅/보고서에 출력하지 않았다.
- 제품 parser 호출·설정 파일 생성·의존성 설치·native/build·NSIS/Portable은 이 검사 이후이므로 **모두 NOT RUN**. 새 후보와 파일 SHA-256, artifact는 없다.
- 보안 조건을 완화하거나 입력 JSON에서 참조 지문을 자동 생성하여 기존 승인 지문을 덮어쓰지 않았다.
- 현재 문제는 더 이상 “64자리 형식 오류”가 아니다. 아래 최초 진단은 역사 기록으로 유지한다.

### 현재 필요한 최소 조치

기존 GC-09에서 **실제 사용한 승인된 Desktop JSON 파일 하나**를 먼저 선택한다.
그 파일이 참조하는 client가 기존 승인된 BOGUNON DESK Windows client인지 소유자가 확인한 뒤,
동일 파일에서 JSON Secret과 installed.client_id의 UTF-8 SHA-256 Secret을 **한 쌍으로 다시 등록**한다.
전체 파일의 해시·UTF-16 문자열 해시·다른 client의 지문을 사용하지 않는다.
암호화 암호 Secret은 이미 조건을 충족하므로 변경할 필요 없다. 새 Google 리소스를 생성하지 않는다.

기존 GitHub CLI 인증과 repository secret 쓰기 권한이 있는 PC에서만 아래 예시를 실행한다.
private 파일 내용·client ID·지문은 출력하지 않고 stdin으로만 전달한다.
현재 JSON Secret이 이미 올바른 파일이라고 확인됐다면 지문만 같은 방식으로 계산해 교체해도 된다.

```powershell
$clientJsonPath = Read-Host 'GC-09에서 실제 사용한 승인 Desktop JSON 경로'
$raw = Get-Content -LiteralPath $clientJsonPath -Raw
$desktop = $raw | ConvertFrom-Json
if ([string]::IsNullOrWhiteSpace([string]$desktop.installed.client_id)) {
  throw '기존 Desktop JSON 형식을 확인하세요. 내용은 출력하지 마세요.'
}
$hasher = [Security.Cryptography.SHA256]::Create()
try {
  $idHash = [BitConverter]::ToString(
    $hasher.ComputeHash([Text.Encoding]::UTF8.GetBytes([string]$desktop.installed.client_id))
  ).Replace('-', '').ToLowerInvariant()
} finally { $hasher.Dispose() }
$raw | gh secret set BOGUNON_GOOGLE_GC09_DESKTOP_JSON --repo school-health-hub/BOGUNON_DESK
if ($LASTEXITCODE -ne 0) { throw 'JSON Secret 등록 실패' }
$idHash | gh secret set BOGUNON_GOOGLE_GC09_CLIENT_ID_SHA256 --repo school-health-hub/BOGUNON_DESK
if ($LASTEXITCODE -ne 0) { throw '지문 Secret 등록 실패' }
```

채팅에는 “기존 GC-09 JSON과 지문을 같은 파일 기준으로 등록 완료”만 알려주면 된다.
파일·값을 채팅에 보낼 필요 없으며 Google 설정/로그인/Calendar 초기 생성도 반복하지 않는다.

### 이번 재개의 지원 코드 변경

- 입력 미충족을 green 상태로 오해하지 않도록 readiness 실패 시 명시적 오류 처리 추가.
- helper가 오류 값을 노출하지 않으면서 JSON 형식·client 형식·지문 불일치를 구분하는 allowlist 오류 코드만 기록하도록 수정. 기존 검증 조건은 동일하다.
- helper가 변경되어 영향받는 집중4개 테스트만 새 controller에서 재실행했다. **4 PASS / 0 FAIL**. 기존 전체 테스트/GUI/패키징은 반복하지 않았다.
- 향후 패키징 성공 시 비식별 CANDIDATES 해시 요약을 로그에도 출력하도록 보완. OAuth 설정/평문 EXE는 출력/업로드하지 않는다.
- 제품 Source는 **1d2069bd7d5379e16b2c6305d06d95e5f049dae2** 그대로다. 실제 제품 코드·Vault·PKCE·디자인·사용자 데이터 변경 없음.
- 제품 빌드는 아직 **0회**. 보안 입력 오류가 해결된 것으로 주장하지 않고 차단을 유지한다.

## 아래는 최초 형식 오류 진단의 역사 기록

## Git 및 실행 기준

- 저장소: school-health-hub/BOGUNON_DESK.
- 브랜치: codex/google-oauth-product-final-01.
- 시작 HEAD: d14540506489174f270640f07b0e0436adb73d4c.
- 최종 실행 controller SHA: **3bac8a5578d7a185c006a024f5613ec84eb3cba6**.
- 고정 제품 Source SHA: **1d2069bd7d5379e16b2c6305d06d95e5f049dae2**.
- 기존 workflow: .github/workflows/windows-product-qa-01.yml.
- [최종 진단 Windows Actions 46789506722](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46789506722).
- 이전 입력 검사: [46788979245](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46788979245).

## 실제 확인 결과

세 Repository Secret은 모두 러너에 전달되는 것을 확인했다. 값은 출력하지 않았다.
최종 Windows 로그에는 다음 참/거짓 결과만 기록했다.

| 조건 | 실제 결과 | 의미 |
| --- | --- | --- |
| desktopJsonPresent | true | JSON 입력 존재. 내용·Desktop 형식 유효성을 아직 판정한 것은 아님 |
| gc09ClientFingerprintIs64Hex | **false** | 지문 입력이 요구하는 64자리 16진수 형식이 아님 |
| privateArtifactPassphraseAtLeast32 | true | 암호 길이 조건 충족. 암호값 비노출 |
| GC-09 Client ID 지문 일치 | NOT RUN | 형식 검사에서 먼저 차단됨 |
| 비공개 제품 설정 변환 | NOT RUN | 보안 게이트 미통과 |
| 고정 제품 source checkout/build | NOT RUN | packaging job SKIPPED |
| NSIS/Portable 생성 | NOT RUN | 새 후보 없음 |
| ASAR 제품 OAuth 설정 포함 검사 | NOT RUN | 새 ASAR 없음 |
| AES-256-GCM 후보 암호화/upload | NOT RUN | 평문/암호화 산출물 모두 없음 |
| 새 패키지 실제 Google 로그인·Calendar CRUD | NOT RUN | 새 실행본 없음 |

workflow의 입력 검사 job SUCCESS는 패키징 성공을 의미하지 않는다. ready=false여서 google-oauth-package가 SKIPPED되었다.
새 EXE 파일명·크기·SHA-256은 **없음(NOT BUILT)**이다. 이전 beta.16 후보 해시를 새 파일에 재사용하지 않는다.

## 최소 수정 사항 — Secret 하나만 교체

수정할 항목은 **BOGUNON_GOOGLE_GC09_CLIENT_ID_SHA256** 하나다.
다른 두 Secret, 기존 Google 프로젝트/Desktop client/계정/전용 Calendar는 그대로 유지한다.

필요한 값:
- GC-09에서 실제 사용한 기존 Desktop 다운로드 JSON의 **installed.client_id 문자열만** UTF-8로 SHA-256 계산.
- 결과를 소문자 또는 대문자 **64자리 hex**로 입력.
- client ID 원문, 전체 JSON/파일의 해시, sha256: 접두사, 따옴표/설명/개행을 넣지 않는다.
- 현재 잘못된 값의 내용은 읽거나 출력하지 않았으므로 어떤 항목을 넣었는지는 추정하지 않는다.
- 형식 수정 후에도 실제 client ID와 지문이 다르면 기존 비교가 계속 차단한다. 형식 조건을 완화하거나 자동으로 임의 지문을 생성해 통과시키지 않았다.

권한 있는 기존 PC에서 파일 내용을 화면에 출력하지 않고 교체하는 예시다.
기존 승인된 GitHub CLI 인증이 있을 때만 사용한다. 이 명령은 Codex가 실행하지 않았다.

```powershell
$clientJsonPath = Read-Host '기존 GC-09 Desktop JSON의 비공개 파일 경로'
$desktop = Get-Content -LiteralPath $clientJsonPath -Raw | ConvertFrom-Json
if ([string]::IsNullOrWhiteSpace([string]$desktop.installed.client_id)) {
  throw '기존 Desktop client JSON 형식을 확인하세요. 내용은 출력하지 마세요.'
}
$hasher = [Security.Cryptography.SHA256]::Create()
try {
  $idHash = [BitConverter]::ToString(
    $hasher.ComputeHash(
      [Text.Encoding]::UTF8.GetBytes([string]$desktop.installed.client_id)
    )
  ).Replace('-', '').ToLowerInvariant()
} finally {
  $hasher.Dispose()
}
$idHash | gh secret set BOGUNON_GOOGLE_GC09_CLIENT_ID_SHA256 --repo school-health-hub/BOGUNON_DESK
if ($LASTEXITCODE -ne 0) { throw 'Secret 교체가 완료되지 않았습니다.' }
```

CLI 인증이 없으면 새 자격증명을 임의 발급하지 않는다. 기존 관리자에게
[Actions secrets](https://github.com/school-health-hub/BOGUNON_DESK/settings/secrets/actions)의 해당 값 하나만 교체하도록 요청한다.
채팅에는 **“지문 Secret 수정 완료”**만 알려준다. JSON·Client ID·지문 원문·암호·토큰을 보낼 필요가 없다.

## 이번 지원 변경 및 검증 효율

- 기존 workflow에서 helper/tests를 cd766624f8e181043773967f95285c7935f3afa2와 diff하여 동일함을 확인했다.
- 기존 Windows run46787329756의 집중4 PASS를 재사용했고 다시 실행하지 않았다.
- Windows packaging용 available RAM 4GiB 게이트를 추가했다. 이번에는 packaging job 자체가 SKIPPED되어 RAM 게이트도 NOT RUN이다.
- 입력 검사의 실패 원인을 값 대신 세 boolean으로만 표시하도록 보완했다.
- 중간 run [46789279912](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46789279912)는 제가 만든 문자열 치환이 PowerShell 정규식 뒤 YAML을 손상시킨 QA 지원 오류로 jobs가 시작되기 전 실패했다. literal 치환 방식을 고쳐 최종 run에서 진단이 정상 실행됨을 확인했다. 이 실패를 제품/인증 결함으로 기록하지 않는다.
- 제품 코드·OAuth parser/비교·Vault·PKCE/state/nonce·암호화 helper·테스트는 변경하지 않았다.
- 실제 빌드/반복 빌드는 **0회**다. 빈 commit 없이 필요한 workflow 변경만 정상 push했다.

## 지문 수정 후 기존 승인 범위에서 이어갈 순서

1. 기존 secret 입력 게이트 → Desktop JSON·GC-09 지문 일치 → 제품 parser 확인.
2. runner 비공개 임시 파일에 제품 설정 변환. BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG에는 경로만 공급.
3. 고정 제품 Source SHA, lockfile, native CLI5개, 기존 Electron build 및 NSIS/Portable 패키징.
4. ASAR 제품 설정/입력 일치, QA 파일 제외, dirty=false와 Source SHA 검사.
5. 새 후보 두 개의 SHA-256 기록. AES-256-GCM 암호화와 메모리 복호화 검증 후 **암호화 파일과 비식별 요약만** artifact upload.
6. 승인 PC에서 암호화 artifact를 비공개 위치에 복호화하고 새 후보 해시 확인. 운영 설치본을 덮어쓰지 않고 QA 프로필 격리.
7. 기존 QA Google 계정·기존 전용 Calendar로 사용자가 Google 공식 브라우저에서 직접 인증. 새 패키지에서 조회/합성 일정 생성·수정·삭제/재실행 복원/오프라인 캐시·온라인 복귀를 검증.
8. GC-09 과거 실제 PASS는 재사용하되 위 새 패키지 경계는 실행 전까지 NOT RUN 유지.

## 보호 및 원격 보존

- Client ID/secret/암호/토큰 값을 채팅·Git·로그에 출력하지 않았다.
- 평문 설치 파일·설정 JSON·Google 토큰·DPAPI Vault artifact는 만들거나 업로드하지 않았다.
- 실제 Google API 호출, 사용자 일정 변경, OAuth 리소스 재생성 없음.
- 학교 PC 빌드, main/integration 변경, 공개 Release, 기존 설치본 교체 없음.
- 이 보고서와 workflow만 기존 후보 브랜치에 정상 fast-forward 보존한다.
- Cloud 로컬 executor는 사용할 수 없으므로 로컬 working tree/upstream 0/0을 주장하지 않는다. GitHub 원격 HEAD와 제출 commit 일치를 별도 확인한다.

**재개에 필요한 사용자 조치는 지문 Secret 하나의 올바른 교체뿐이다.** 보안 검사를 우회하지 않고 그 단계에서 중단했다.
