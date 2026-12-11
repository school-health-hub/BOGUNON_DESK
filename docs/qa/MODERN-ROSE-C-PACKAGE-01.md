# Modern Rose Workspace C — 통합 Windows 후보 패키징
기준일: 2026-12-12 (KST)

사용자 C안 제품 Renderer 시각 검수 승인 이후, 기존 승인 OAuth 패키징 workflow로 Windows x64 NSIS·Portable 최종 검수 세트를 생성하는 작업입니다. 제품 코드·디자인·설정 계약을 추가 변경하지 않았습니다.

## 고정 기준
- 제품 Source: `72c000fdabdf5ef6d243247a041d3b6b78413bdb`
- 시각 검수/증거 HEAD: `7cd18b87bf1142e00a1ad142270b684dc899e893`
- 학교 주소 자동 설정: `479f086ee08df64c43bc7d116e8c577bff214a61`
- 작업 브랜치: `codex/desktop-widget-design-refinement`

제품 Source→증거 HEAD는 Renderer 검증 workflow와 문서/합성 캡처만 차이 나며 제품 코드가 동일합니다. 주소 자동 설정 SHA는 제품 Source의 조상이며 학교 관련 구현을 이후 디자인 변경이 수정하지 않았습니다.

기존 102 PASS·Cloud Renderer 9 PASS는 [제품 적용 보고서](MODERN-ROSE-C-PRODUCT-01.md)를 재사용했습니다. 별도 Vitest/Playwright/DB/운영 API·인증 검사를 반복하지 않았습니다. Production 빌드가 수행하는 타입 검사는 빌드 과정에 포함합니다.

## 구현/실행 경로
- 기존 `.github/workflows/windows-product-qa-01.yml`의 `google-oauth-contract`·`google-oauth-package` 경로를 재사용합니다. 승인 브랜치·명시적 실행 marker에만 새 고정 Source 경로를 추가했습니다.
- 기존 `google-oauth-product-final-01.mjs`의 Desktop JSON 형식·Client ID 지문 대조·제품 파서, 제품 설정 경로 공급, ASAR 확인, BOGC01 AES-256-GCM seal/복호화 roundtrip을 재사용합니다.
- 기존 Secret 3개를 job 내부에서만 사용합니다. 설정 원문·Client ID·지문·암호·토큰을 보고서/Git/로그에 출력하지 않습니다.
- 원본 npm lock 및 SheetJS0.20.3/SHA512 provenance를 유지합니다. 기존 native5 재사용 도구로 암호화 이전 후보의 봉투/암호문/ZIP/Portable 해시 및 2-pass GCM 인증, native source/manifest/executable provenance를 확인합니다. Rust/네이티브 도구를 불필요하게 다시 빌드하지 않습니다.
- GitHub-hosted Windows runner에서만 실행합니다. Guardian RAM4GiB·작업 디스크10GiB 이상과 clean Source·학교 주소 SHA 조상을 확인합니다. CI는 기존 경로를 사용하며 학교 PC C:/F: 또는 기존 사용자 프로필에 접근하지 않습니다.
- `npm run electron:p0:build` 후 기존 builder 설정으로 `--win nsis portable --x64 --publish never`를 실행합니다.
- 두 EXE를 실행/설치하지 않고 각각 내장7z→ASAR를 추출합니다. staged ASAR와 완전한 파일 해시 일치, build-meta Source/dirty=false, beta.16, 승인 제품 OAuth 설정과의 일치 및 QA 설정 제외, 기존 계정 설정과 Workspace Gate/업데이트 설정 일치를 검사합니다.
- C Renderer 클래스/스타일, C 신규 프로필 seed, 학교 주소 자동 설정 모듈과 원본 빌드 모듈의 바이트 일치, Launcher/업무 도구, Finance, native5/OCR 포함을 확인합니다.
- 평문 EXE·ZIP·OAuth 설정·이전 후보 프로필을 Artifact에 업로드하지 않습니다. 두 EXE ZIP은 기존 BOGC01 AES-256-GCM 포맷으로 암호화하며 공개 export 디렉터리에는 암호문 및 비식별 검증 결과/해시만 둡니다. 기존 2-pass 스트리밍 복호화 도구와 호환됩니다.
- 새로 만든 CI 임시 private 경로와 임시 OAuth 파일은 기존 cleanup 단계로 정리합니다. 기존 Artifact·QA 증거·캐시·설치본·자료는 삭제하지 않습니다.

## 검증 경계
패키지 포함 및 무결성 PASS와 실제 실행/설치 PASS는 다릅니다.

- 실제 Windows Electron 실행/투명 합성/업무 GUI: NOT RUN, 로컬 Codex 후속.
- 실제 OS DPI125%/150%·다중 모니터: NOT RUN.
- 새 후보의 실제 Google 로그인·CRUD·계정 복원·BOGUNON/우리 보건실 서버 연동: NOT RUN. 이전 PASS는 과거 Source의 증거로 보존합니다.
- 학교 주소 적용·재적용·custom 주소 보존의 새 실행본 확인: NOT RUN, 실제 네트워크/Windows 후속.
- NSIS 설치·업데이트·재설치·데이터 호환성: NOT RUN. Portable과 NSIS 모두 이번 단계에서는 실행하지 않습니다.
- 기존 사용자 geometry·업무 자료를 변경/이전/초기화하지 않습니다.
- 공개 출시·main 병합·기존 Draft/latest/자동 업데이트 송출·Google OAuth 프로젝트/Client/Scope 설정 변경 없음. SIGNAGE 별도 트랙 유지.

## 실행 중 수정
첫 실행 run48840860560은 OAuth 형식/지문/제품 파서와 native provenance까지 PASS했으나, child PowerShell이 설정한 환경변수를 부모 단계에서 즉시 읽어 증거 복사 경로가 비어 중단됐습니다. 제품 빌드·electron-builder 실행 전 실패입니다. 지원 workflow에서 해당 run의 알려진 격리 evidence 경로를 명시적으로 참조하도록 수정했습니다. 제품 코드·검증 기준은 변경하지 않았습니다. 실패 증거는 원래 run에 보존합니다.

추가 실행 run48841473800에서는 실제 두 EXE 생성과 기본 ASAR OAuth/Source 검증이 완료됐으나, 독립 검사 도구가 `@electron/asar`에 중첩 POSIX 경로를 전달하여 Win32 lookup에서 실패했습니다. 기존 runtime-package 회귀에는 이미 이 Win32 경로 차이에 대한 검사와 `normalize` 사용이 있었습니다. 제품 누락으로 판정하지 않았으며 새 검사도 동일한 native path 정규화를 적용했습니다.

당시 암호화 업로드 단계가 앞선 검사 실패로 skip되어 원본 실행본은 일회성 runner 종료 후 회수할 수 없었습니다. 따라서 제품 코드 변경 없이 한 번 추가 생성이 필요했습니다. **실제 electron-builder 실행은 총2회(독립 검사 실패 세트1회 + 최종 검수 세트1회)**이며, 처음부터 단 한 번 생성했다고 표시하지 않습니다. 실패한 세트의 로그/해시는 원래 Actions에 보존하고 배포 후보로 제공하지 않습니다. 후속 검사 오류가 있더라도 기본 Source/OAuth 확인이 끝난 후보 ZIP만 기존 방식으로 암호화해 `NOT VERIFIED` 상태로 보존하도록 workflow를 보완했습니다. 독립 검사 PASS 전에는 실행 승인으로 취급하지 않습니다.

## 최종 결과 — 패키징 PASS / 실제 실행·설치 NOT RUN
- 최종 [Actions run48843176181](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48843176181): SUCCESS.
- 실제 package job: `150188673936` — SUCCESS.
- 패키징 controller SHA: `27df02f9323bbaef689cc5a666f119dd722775cf`.
- 제품 Source SHA: `72c000fdabdf5ef6d243247a041d3b6b78413bdb`.
- Windows2025 disposable runner, Node24. 초기 가용 RAM13.32GiB, Guardian4GiB/디스크 검사 PASS.
- 제품 빌드·내장 Source·설정·양쪽 payload 검증·암호화·업로드·임시 private cleanup 단계 PASS.
- 원본 lockfile/SheetJS0.20.3 무결성과 native5 provenance PASS. 기존 runtime-package beforePack hook의 필수4개 검사는 패키징 절차상 실행됐습니다. 102건 집중 테스트와 Cloud 시나리오9건은 재실행하지 않았습니다.

| 포함/설정 검사 | Portable | NSIS | 범위 |
|---|---|---|---|
| C안 Modern Rose Workspace | PASS | PASS | 실제 내장 Renderer/CSS/기본배치 모듈 |
| 학교 주소 자동 설정 | PASS | PASS | 기준 SHA 조상·Main 모듈·compiled bytes 일치 |
| Compact Launcher·Dock | PASS | PASS | 동일 제품 Renderer·기존 Source 유지 |
| 승인 Google 제품 OAuth 설정 | PASS | PASS | GC-09 Client 지문과 제품 파서·설정 일치, 값 비노출 |
| Google Calendar 활성화 | PASS | PASS | capability=true·기존 Main/Preload 모듈, QA OAuth 제외 |
| BOGUNON 연결 | PASS | PASS | 승인 origin의 public 설정, 관리자/service-role 키 거부 |
| 우리 보건실·기존 업무 도구·Finance | PASS | PASS | 실제 ASAR/runtime·native5·OCR 포함 |
| 기존 업데이트 설정 | PASS | PASS | 원본 config와 동일, 피드 송출 없음 |
| 내장 build-meta | PASS | PASS | Source 일치·dirty=false·beta.16 |
| 실제 앱 실행·로그인·설치·업데이트 | NOT RUN | NOT RUN | 로컬 후속 검증 |

학교 주소는 공식 출처 확인 매핑의 **빈 주소만** 채우는 기존 계약입니다. 모든 교육청/학교의 주소가 검증됐거나 새 실행본에서 실제 자동 설정 동작을 확인했다고 표시하지 않습니다.

두 파일에서 독립 추출한 ASAR가 staged ASAR와 같은 해시입니다:
`45e96aa7efa9ca3a324857a064e6799c23b7f1f2b68244a5ed6f3c9e92b406be`

## 최종 후보 파일 및 SHA-256
이 표는 성공 run의 새 파일입니다. 앞서 실패한 run의 해시는 사용하지 않습니다.

| 종류 | 파일명 | bytes | SHA-256 |
|---|---|---:|---|
| Portable | `BOGUNON-DESK-2.0.0-beta.16-win-x64.exe` | 196243187 | `1754D900839815453A62F63D960174F5308E4F964B88A0DABA3C472B6E7ACDDC` |
| NSIS | `BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe` | 215243087 | `6BF23624E26C9D62A84776F96F912DA591D91D90570E1F5B764CAF1F837FB69C` |

[SHA256SUMS.txt](modern-rose-c-package/SHA256SUMS.txt) · [후보 메타데이터](modern-rose-c-package/CANDIDATES.json) · [내장 검증 결과](modern-rose-c-package/PACKAGE-INSPECTION.json)

Windows Authenticode는 두 파일 모두 `NotSigned`입니다. 공개 배포 승인이 아니며, 실제 Windows 실행·설치 결과로 간주하지 않습니다. 유료/자체 서명 인증서 생성이나 신뢰 저장소 변경은 하지 않았습니다.

## 암호화 Artifact 다운로드
[google-oauth-product-private-48843176181](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48843176181/artifacts/16555735827)

- Artifact ID: `16555735827`
- 다운로드 ZIP 크기: **411665562 bytes**
- 다운로드 Artifact ZIP SHA-256: `8accfde6d9d9e669b26a2ed1646884817400b01d06681c492dac5f5a1e971c72`
- API digest와 실제 업로드 로그 digest가 일치합니다.
- 만료: **2027-01-11 03:13:29 KST** (`2027-01-10T18:13:29Z`)
- 업로드10개 파일: `candidates.zip.bogc`, `ENCRYPTED-SHA256SUMS.txt`, `SHA256SUMS.txt`, `CANDIDATES.json`, `PRODUCT-CONFIG-RESULT.json`, `MODERN-ROSE-PACKAGE.json`, `AUTHENTICODE.json`, `NATIVE-REUSE.json`, `NATIVE-CHECKOUT.json`, `NATIVE-SHA256SUMS.txt`.
- 실제 installer/Portable은 `candidates.zip.bogc` 내부에서만 제공합니다. 평문 EXE/ZIP 또는 설정 JSON은 업로드하지 않습니다.
- 암호문 자체 해시는 Artifact 내부 `ENCRYPTED-SHA256SUMS.txt`에 있습니다. 다운로드 ZIP, 내부 암호문, 복호화된 각 EXE 해시는 서로 다른 대상입니다.
- AES-256-GCM 기존 포맷 및 roundtrip 검증 PASS. 기존 비밀번호와 기존 검증된2-pass 스트리밍 도구를 사용합니다. 과거 Artifact 고정 해시 wrapper를 새 파일에 적용하지 않습니다.
- Actions는 만료형 보관처입니다. 장기 보관 시 암호문을 기존 승인된 비공개 보관처에 보존하고 키는 기존 별도 경로를 유지합니다.

[Artifact API 메타데이터](modern-rose-c-package/ARTIFACT.json) · [Authenticode 결과](modern-rose-c-package/AUTHENTICODE.json)

## 보안·원격 보존
완료 job 로그에서 Google Client ID 형식, GOCSPX Client Secret 형식, Google access/refresh token 및 private-key PEM 패턴은 검출되지 않았습니다. 제한된 패턴 검사이며 모든 종류의 비밀정보 탐지를 보증하지 않습니다. 값 자체를 조회/출력하여 대조하지 않았습니다. 보고서와 Git에는 비식별 결과만 보존합니다.

변경 파일은 기존 패키징 workflow·QA 검사 스크립트와 이 보고서/검증 요약뿐입니다. 검증 Source 대비 제품 파일 변경은 없습니다. main·다른 출시 후보·Google OAuth 심사 대상·운영 설정·SIGNAGE는 변경하지 않았습니다. 최종 문서 commit 후 원격 ref를 다시 읽고 제출 SHA 일치를 확인합니다.

## 로컬 Codex 후속 범위
새 후보의 실제 Windows Electron, OS DPI125%/150%, 다중 모니터, 설치/업데이트는 **NOT RUN**입니다. Cloud 패키징 PASS를 이 항목의 PASS로 승계하지 않습니다.

기존 승인 QA 경로·프로필·Windows 사용자·DPAPI Vault를 보존하고, 새 Artifact/암호문/Portable 해시를 확인한 뒤 기존 Guardian의 단순 앱 실행 기준(가용 RAM0.75GiB와 시스템 안정성)으로 한 개만 실행합니다. 로컬 빌드나 재패키징은 하지 않습니다. 기존 사용자 배치·인증 복원, C안 실제 합성/작업영역, 학교 적용·재적용과 custom 주소 보존을 확인합니다. NSIS 설치/업데이트는 별도 승인된 격리 검증에서만 수행합니다. 사용자 비밀번호/MFA 입력은 사용자 보안 화면에 한정하며 토큰/Vault를 복사하거나 업로드하지 않습니다.

