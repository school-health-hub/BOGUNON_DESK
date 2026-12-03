# STORE-MSIX-INSTALL-QA-01

검증일: 2026-12-03 KST. **최종 판정 HOLD — 기존 MSIX의 서명 신뢰 게이트가 충족되지 않아 실제 등록/설치는 NOT RUN.**
Windows QA 절차 자체의 성공과 앱 설치 성공을 구분한다.

## 기준·실제 실행

- 시작 브랜치/HEAD: feature/msix-store-no-finance-01 / 13f3038146ba8df941a088a30710e36de34c2972. 시작 시 원격 일치 확인.
- 고정 제품 Source: 19816a6f13ff3e0659b0ce8f301ee0f93a5ce522.
- 이번 QA controller: 362b578207cde35400c07bb8c41611f59474d632. 제품 Source를 변경하지 않는다.
- [이번 Windows Actions47052747514](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47052747514) completed/success. **이 success는 무결성/분석/서명 게이트 검사를 끝냈다는 뜻이며 설치 PASS가 아니다.**
- 실행 환경: 새로운 GitHub hosted windows-2022 runner, Microsoft Windows Server2022 Datacenter10.0.20348, runner image20261123.376.1.
- runner 전용 임시 root와 상속 차단 private ACL을 구성하고 합성/패키지 분석 파일만 사용했다. 학교 PC·실사용 Windows 프로필·운영 앱에 접근하지 않았다.
- 실제 Windows에서 원본 Artifact 다운로드, 체크섬, 2-pass GCM 인증 복호화, MSIX 해시 대조, SDK unpack, Authenticode/SignTool, AppX 읽기 전용 환경 조회, 실제 내부 Source/채널 분석을 연속 수행했다.
- 재빌드·재패키징·재서명·Store 계정/인증서 구매·제출·기존 PASS 테스트 재실행 없음.

## 1. 기존 Artifact·해시 확인 — PASS

[원본 Artifact15693275189](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47050056422/artifacts/15693275189)는 원본 Source19816a6…의 후보이며 조회 당시 expired=false였다.
[기존 보고서](MSIX-STORE-NO-FINANCE-01.md)와 대조했다.

| 항목 | 승인값/결과 |
| --- | --- |
| Artifact ZIP 크기 | 264805925bytes |
| Artifact ZIP SHA-256 | A74160D057B9FCD6BF4287140AB0D145E8F91169672EDF98F129C08CBFF2FCE9 |
| 내부 암호문 | ENCRYPTED-SHA256SUMS와 일치 |
| 복호화 | 기존 스트리밍 CLI로 두 번 GCM 인증 성공, inputUnchanged/committed 확인 |
| MSIX 크기 | 264491179bytes |
| MSIX SHA-256 | **AE4800486E586A0620577A7D674AD49D4FCE69F656241F3A33F569BE0674C268** |
| 내부 build-meta | Source19816a6f13ff3e0659b0ce8f301ee0f93a5ce522, dirty=false |
| 패키지 변경 | 없음. 원본과 같은 바이트를 분석 |

암호화 키·OAuth JSON·토큰·Vault를 출력하지 않았다. 복호화된 패키지는 이 runner의 비공개 임시 경로에서만 처리하고 종료 시 제거했다. 원본 GitHub Artifact와 기존 NSIS/Portable·QA 증거는 보존했다.

## 2. 실제 Windows 서명·신원 판정

| 검사 | 실제 결과 |
| --- | --- |
| Authenticode | **NotSigned** |
| AppxSignature.p7x | **없음** |
| SignTool verify /pa /all | **exit code1 — 신뢰 검증 미통과** |
| Package Name | BogunonDesk.StoreNoFinanceTrial |
| Publisher | CN=BOGUNON-PRIVATE-QA |
| Package Version / Architecture | 2.0.16.0 / x64 |
| Store 할당 신원 | 아님. 이전 실험의 placeholder |

직접적인 설치 차단 원인은 **현재 패키지에 신뢰할 수 있는 서명이 없다는 것**이다. placeholder 신원은 Store 제출 준비 조건도 충족하지 않지만, placeholder라는 이유만으로 모든 로컬 개발 설치가 불가능하다는 뜻은 아니다. 같은 Publisher에 맞는 승인된 테스트 서명과 신뢰 환경이 별도로 있다면 로컬 QA 경로를 마련할 수 있다. 이번에는 그런 승인된 서명/신뢰 구성이 제공되지 않았고 임의 생성·추가하지 않았다.

[Microsoft 서명 안내](https://learn.microsoft.com/en-us/windows/msix/package/signing-package-overview)는 일반 설치에서 서명과 대상 장치의 신뢰를 구분한다. [서명 오류 문서](https://learn.microsoft.com/en-us/windows/win32/appxpkg/how-to-troubleshoot-app-package-signature-errors)는 unsigned 패키지를 TRUST_E_NOSIGNATURE와 연결한다. 이번에 실제 관측한 값은 NotSigned/서명 footprint 없음/SignTool1이다. **Add-AppxPackage를 호출하지 않았으므로 배포 API가 특정 HRESULT를 반환했다고 꾸미지 않는다.**

AppX cmdlet/서비스/기존 동일 trial 등록 조회 결과는 APPX-ENVIRONMENT.json에 보존했다. 서명 게이트가 실패하여 이 Server runner가 실제 Windows client 설치·실행 환경을 완전히 충족한다고 판정하지 않았다. 서비스 시작/중지나 시스템 설정 변경은 하지 않았다.

## 3. 실제 설치·실행·제거 구분

| 요청 항목 | 현재 판정 | 설명 |
| --- | --- | --- |
| 원본 패키지 무결성/Source | PASS | 실제 Windows에서 해시/메타데이터 일치 |
| 서명 신뢰 검증 | FAIL | NotSigned, signature footprint 없음, SignTool1 |
| 실제 MSIX 등록/설치 | **NOT RUN** | 신뢰 게이트 미충족. 설치 시도 자체 없음 |
| 설치된 MSIX 실행 | NOT RUN | 등록되지 않은 상태에서 실행 PASS를 주장하지 않음 |
| 설치 후 Finance 메뉴·검색·직접 진입·API·IPC | NOT RUN | 내부 코드 제외 분석과 설치 후 동작 검증은 다름 |
| 설치 후 Google/BOGUNON·업무 폴더·Dock 기본 실행 | NOT RUN | 이전 unpacked 결과로 대체하지 않음 |
| 실제 Store 전용 저장/일반판 비접근 | NOT RUN | 패키지 정책 확인만 완료; 설치 후 실제 경로 검증 아님 |
| 합성 데이터 종료·재실행 | NOT RUN | 새 앱 실행 없음 |
| 제거 | NOT RUN | 운영 앱이나 기존 trial을 제거하지 않음 |
| 동일 패키지 재설치/복원 | NOT RUN | 설치 단계 차단 |
| 실제 버전 업데이트 | **NOT RUN** | 서명 외에도 적법한 이전 버전 쌍이 준비되지 않음 |

이번 Windows QA에서 앱 창을 실행하지 않았으므로 새 GUI 스크린샷도 없다. [이전 Windows47050056422](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47050056422)의 **unpacked Store 코드** Finance 경계/DPAPI/정상 종료 PASS는 역사적 증거로 재사용하지만, 설치된 MSIX GUI PASS로 승격하지 않는다.

### 같은 패키지 재설치는 버전 업데이트가 아니다

현재 원본은2.0.16.0이다. 앞선 feasibility 패키지는 다른 trial identity이고, 앞선 no-Finance 후보도 같은 버전의 후보여서 정상적인 낮은 버전→높은 버전 업데이트 쌍으로 사용하지 않는다.
업데이트 시험을 만들기 위해 버전을 임의 변경하거나 패키지를 다시 생성하지 않았다. 향후 같은 신원/정상 버전 순서/승인 서명으로 준비된 두 패키지에서 별도 검증해야 한다.

## 4. 설치 차단과 독립적으로 끝낸 내부 분석 — PASS

실제 MSIX를 Windows SDK MakeAppx로 **unpack만** 했다. pack/repack/validation skip은 실행하지 않았다.

- Finance 기능 파일0개, Preload p2:finance: 참조0개, my-finance-cli 미포함.
- native CLI4와 OCR 포함.
- distribution.channel=store, finance=false, profileSuffix=-STORE, automaticMigration=false.
- update-config.enabled=false. 기존 NSIS feed 활성화 설정이 아님.
- 제품 Google OAuth/BOGUNON 설정 파일 존재, QA OAuth 파일 제외. 설정값은 추출하여 공개하지 않음.
- 이 결과는 패키지 내용 분석이며 실제 로그인·CRUD·설치 후 IPC 테스트가 아니다.

이전의29/3/4 PASS 테스트나 전체 빌드를 반복하지 않았다. 이번 분석은 정확히 승인된 기존 MSIX의 Source/설치 신뢰 여부를 확인하는 작업이었다.

## 5. 보호·정리

- AppX 등록·제거, 느슨한 manifest 등록, unsigned 허용 플래그, Developer Mode·인증서 저장소·신뢰 정책 변경 없음.
- 새 Microsoft 계정·서명키/인증서 생성 또는 구매, Store 제출 없음.
- 표준 NSIS/Portable 앱 및 Finance 파일·키·백업·프로필 조회/변경 없음. 일반판 데이터 비간섭의 설치 후 실증으로는 표시하지 않음.
- 원본 패키지·운영 앱·사용자 폴더를 삭제하지 않음. 이 run에서 만든 private 복호화/검사 복사본만 제거.
- 앱 자체 미실행, 해당 private payload 경로를 사용하는 프로세스0개. 이것을 앱 정상 종료/자식 프로세스 수명주기 PASS로 바꾸지 않음.
- CLEANUP.json으로 private 생성 파일 제거 결과 보존. 비밀값·개인정보·프로필 DB·평문 실행본을 새 Artifact에 업로드하지 않음.
- main/integration 병합, 운영 DB/Auth, 공개 Release/운영 배포, 학교 PC 작업 없음.

## 6. 설치 가능한 QA 후보의 최소 조건

유료 인증서 구매를 요구하지 않는다. 다음 중 승인된 한 경로가 필요하다.

1. **정식 Store 경로:** 사용자 승인 후 개발자 신원/예약 정보를 확정하고, Store가 서명·배포한 대상 패키지를 받아 지원되는 Windows client 격리 환경에서 시험. [Store의 MSIX 서명은 무료](https://learn.microsoft.com/en-us/windows/apps/publish/get-started)이며 이번에는 계정 등록/제출을 하지 않았다.
2. **개발용 QA 경로:** 별도 승인된 테스트 서명 신원·키와 사전 승인된 신뢰 환경이 필요. manifest Publisher와 인증서 Subject가 맞아야 한다. 무료 개발용 테스트 서명은 공개 배포 서명과 다르다. 서명한 QA 사본은 원본과 해시가 달라지므로 새 해시/서명/출처를 기록하고 원본은 보존해야 한다. 인증서 설치·신뢰 추가·재서명은 현재 작업에서 하지 않았다.

현재 시험 identity에 맞는 승인된 테스트 인증서/신뢰 환경이 없는데 임의 인증서 탐색·발급·신뢰 추가로 우회하지 않는다. [특수 unsigned 개발 설치](https://learn.microsoft.com/en-us/windows/msix/package/unsigned-package)도 현재 unsigned 원본을 일반 신뢰 설치로 취급하는 대안이 아니므로 사용하지 않았다.

이후 필요한 실제 QA는 설치→합성 자료→동일 프로필 재실행→지원되는 export/백업→제거→동일 패키지 재설치→명시적 복원이다. 업그레이드는 별도 버전 쌍으로 한다. 표준 합성 프로필·Finance 원본의 비간섭을 비교하고, 운영 자료는 사용하지 않는다.

## 7. Store 제출 전 남은 작업

- 개인 개발자 적합성/게시자·runFullTrust 사유 확인. Finance 제외만으로 정책 승인이 보장되지 않음.
- 실제 Store Identity/Publisher/AUMID 및 선택적 startupTask 정합성.
- 신뢰 가능한 설치 후보에서 Windows client의 실제 설치·GUI·프로필·DPAPI·수명주기·데이터 복원 검증.
- 적법한 이전 버전이 준비된 뒤 Store 업데이트 검증. 동일 버전 재설치와 구분.
- 개인정보처리방침·지원 연락처·라이선스·WACK/심사 자료 및 공개 Google OAuth 조건. 운영 OAuth·Store 설정은 변경하지 않음.

## 8. 증거와 Git

[이번 증거 Artifact15693936810](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47052747514/artifacts/15693936810)
- ZIP 3570bytes
- digest: `sha256:760900a75252959150a3aa25d43316223d3a2d7468a9ef1a1ad91e5a924140a3`
- 만료: 2027-03-03 15:47:32 KST (2027-03-03T06:47:32Z)
- ENVIRONMENT.json, HASH-VERIFY.json, ORIGINAL-AppxManifest.xml, APPX-ENVIRONMENT.json, PACKAGE-INSPECTION.json, TRUST-IDENTITY.json, RESULT.json, CLEANUP.json.
- 평문 MSIX/EXE/ASAR·OAuth 설정·토큰·Vault는 포함하지 않음.

지원 파일: store-msix-install-qa-01.yml, scripts/qa/store-msix-install-qa-01.ps1, store-msix-install-inspect.mjs 및 이 보고서만 추가했다. 기존 제품과 빌드 workflow는 변경하지 않아 새 제품 빌드가 자동 실행되지 않았다.
동일 기능 브랜치에 forward-only commit/push하고 원격 SHA/보고서 readback을 확인한다. 이 보고서 이후 HEAD와 제품 Source19816a6…는 다르다.

**결론: 클라우드 Windows에서 가능한 무결성·신뢰·패키지 분석은 완료. 실제 설치는 NOT RUN, 신뢰 게이트 FAIL로 전체 판정 HOLD.**
