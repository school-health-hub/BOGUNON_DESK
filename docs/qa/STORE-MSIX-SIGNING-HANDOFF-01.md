# STORE-MSIX-SIGNING-HANDOFF-01

2026-12-04 KST. **준비 검토 완료 / 실제 학교 PC 설치 HOLD**. 이번 작업에서는 인증서 생성·등록, 관리자 실행, 설치, 재빌드 및 기존 PASS QA 재실행을 하지 않았다.

## 기준과 비파괴 확인

- 브랜치: feature/msix-store-no-finance-01
- 시작 HEAD: d76265e59c8d172f70df5f907a8b8f060b08de7d
- 제품 Source: ff507430f757164c95d65ea765d406b419de0eca
- 원본 MSIX SHA-256: B4C01F776BBDB8801D95816972C44CF785C0AB49AF99DE2F1549181279908F00
- Identity: BogunonDesk.StoreNoFinanceTrial / Publisher CN=BOGUNON-PRIVATE-QA / version 2.0.16.0 / x64.
- [학교 PC 복원 기록](SCHOOL-STORE-QA-RESTORE-01.md)을 검토했다. Windows 11 x64에서 원본 해시 확인 완료, unsigned, 당시 현재 사용자 QA AppX 및 조회한 TrustedPeople QA Subject 항목 없음. 이는 과거 조회이며 향후 실행 전 재확인해야 한다.
- 원격 HEAD는 지정 SHA와 일치했다. GitHub 파일/API 및 Microsoft 공식 문서만 조회했다. 학교 PC 접속·저장소 변경은 하지 않았다.

## 기존 Actions 서명 방식과 재사용 여부

검토: scripts/qa/store-backup-installed.ps1, scripts/qa/store-backup-recheck.ps1, .github/workflows/store-backup-recheck.yml, [성공 run 47071236306](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47071236306).

기존 controller는 github-hosted·AMD64·interactive 환경만 허용한다. 원본 복사본을 대상으로 RSA2048/SHA256, DigitalSignature, CodeSigning EKU, CA=false, 유효기간 1일, CurrentUser/My의 **NonExportable 개인키**로 자체 서명했다. 공개 CER만 일회성 VM의 LocalMachine/TrustedPeople에 등록하고 SignTool /pa /all 및 Authenticode Valid/Subject/thumbprint를 검사했다.

실행 후 앱 등록·인증서·개인키·신뢰를 제거했고, 외부 wrapper가 private 작업 폴더까지 삭제했다. 증거에는 정리 성공 및 ownedProcesses=0이 기록되어 있다. **기존 private key/인증서 서명 능력 및 signed MSIX 사본은 재사용 불가**다. 과거 signed copy hash는 관계 증거이지 다운로드 가능한 후보가 아니다:
4B662046E76BD5B39F6EF40D42356EE64DF1311E3B283429F6FA5510823F5922.

2026-12-04 API 조회:
- [증거 artifact 15702176686](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47071236306/artifacts/15702176686): expired=false, 320431 bytes, digest 2fc5252352145bf2cdd389dcb0a55755c8c51e6db4733e9302c91ad02b98a9bc. 결과/화면 증거이며 signed package/PFX 보관소가 아니다.
- [기존 encrypted 원본 15701181049](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47068612668/artifacts/15701181049): expired=false, 264583757 bytes, digest c322c903866968ba18c6c3ee271c62eac1606c1dbcaf5b348b52dbac6c12913a, 만료 2027-01-02 17:44:15 KST. **unsigned 원본**이므로 이 파일만으로 설치할 수 없다.
- 이번에는 대용량 다운로드/복호화 또는 과거 QA를 반복하지 않았다. artifact 존재/해시는 API 메타데이터와 기존 실행 증거 확인이며 새 파일 내용 재검증으로 표시하지 않는다.

## 확보 가능한 새 QA 서명 사본 — 후속 승인 후 실행할 작업

무료 자체 서명을 사용할 수 있다. 새 제품 빌드는 필요 없다. 기존 원본을 복사한 뒤 서명만 추가한다. 현재 인계에는 새 signed package/CER가 없고 그 hash/thumbprint도 미확정이다. 임의 값으로 채우지 않는다.

우선 선택은 **개인/학교 운영 환경과 분리된 Windows 11 x64 QA VM**이다. 학교 PC는 공동 사용/관리형 운영 기기일 수 있으므로 개발 인증서 신뢰를 기본 권고하지 않는다. Microsoft도 의존 사용자가 있는 공유·운영 기기에 개발 인증서를 등록하지 않도록 안내한다.

후속 cloud signing 작업은 기존 controller 전체를 학교 PC에서 실행하는 방식이 아니다. 해당 controller는 설치·제거까지 실행하고 private 파일을 모두 정리하므로 그대로 재사용할 수 없다. 기존 서명 부분만 분리하여:
1. 고정 unsigned hash 및 manifest 확인 후 비공개 새 하위 폴더의 QA 사본에만 서명.
2. 짧고 명시적인 QA 기간의 새 비내보내기 코드서명 키 사용. 기존 1일 인증서를 그대로 배포하면 전송/승인 지연으로 만료될 수 있으므로 실행 시점과 설치·정리 기한을 확정한다. timestamp 서비스는 기존 흐름에 없으며 만료 후 설치를 보장하지 않는다.
3. 새 signed MSIX, **public-only CER**, 검증 manifest를 비공개 암호화 bundle로 제공. PFX/개인키/암호는 upload하지 않는다. 발급 VM의 개인키는 검증 후 삭제한다.
4. 신뢰 등록 전 증거를 만들기 위해 발급 VM에 신뢰를 잠깐 추가했다면 정확히 해당 thumbprint만 제거한다. 이번 준비 단계에서는 실행하지 않았다.

### 원본과 사본의 관계 검증

- 새 디렉터리/파일명으로 생성하고 원본을 덮어쓰지 않는다. 원본 pre/post SHA-256은 승인값과 일치해야 한다.
- unsigned/signed ZIP entry 목록을 비교하여 AppxManifest.xml, app payload, ASAR 및 모든 기존 entry의 비압축 bytes SHA-256이 동일한지 확인한다. 허용되는 서명 footprint 추가/변경은 명시적으로 열거하고, payload/identity 차이가 있으면 중단한다. 단순 파일 크기 비교로 관계를 판정하지 않는다.
- signed 전체 파일 SHA-256/size, public CER SHA-256, signer thumbprint, 유효기간, Subject/EKU/KeyUsage/CA=false, Product Source 및 unsigned hash를 manifest에 기록한다.
- 신뢰 전 chain 불신은 예상될 수 있으나 이를 서명 자체 무결성 PASS로 바꾸지 않는다. target 신뢰 등록 후 SignTool /pa /all 및 Authenticode Valid, signer certificate와 CER 동일성까지 모두 통과해야 설치한다.
- 같은 Subject 문자열만으로 신뢰하지 않는다. 검토된 run/commit/비공개 전달 경로와 manifest를 독립 대조한다.

## Windows 11 최소 신뢰 범위와 관리자 승인

[Microsoft 인증서 문서](https://learn.microsoft.com/en-us/windows/msix/package/create-certificate-package-signing)와 [보안 지침](https://learn.microsoft.com/en-us/windows/apps/dev-tools/winapp-cli/security)에 따르면 자체서명 MSIX 설치에는 **Local Computer → Trusted People**의 해당 공개 인증서 신뢰가 필요하다. CurrentUser/TrustedPeople만으로 충분하다고 안내하지 않는다.

- 신뢰 변경은 LocalMachine/TrustedPeople의 **정확히 승인된 end-entity CER 1개**만 대상. Trusted Root Certification Authorities/전체 체인/다른 QA Subject 인증서를 추가하지 않는다.
- **관리자 권한 및 기기 관리자 승인 필요**. 컴퓨터의 모든 사용자에게 영향을 준다. 이 인증서가 서명한 다른 패키지에도 신뢰가 적용되며 앱 하나만으로 제한되지 않는다.
- 학교 PC에는 승인 전 어떤 등록도 하지 않는다. 사용자 승인과 별개로 학교/기관 관리 정책상 권한이 없다면 HOLD한다.
- Developer Mode 활성화, 인증서 검사 무시, Appx 정책/그룹 정책/보안 프로그램 변경으로 우회하지 않는다.
- 앱 설치는 원래 QA Windows 사용자의 현재 사용자 등록으로 수행한다. 인증서 등록을 위한 별도 관리자 계정의 앱 프로필에 설치하지 않는다. 설치 정책상 추가 관리자 작업이 필요하면 다시 중단한다.

## 로컬 Codex 실행 지시 — 아직 실행 승인 아님

사용자에게 PowerShell 명령을 실행하도록 요청하지 않는다. 승인 후 로컬 Codex가 아래 순서를 직접 수행한다. 사용자 직접 작업은 기기 관리자/UAC 승인, 암호 보안 입력 및 최종 화면 확인만이다.

### 사전 기록과 충돌 방지
- 기존 F:/BOGUNON_OAUTH_QA_PRIVATE/school-store-qa-restore-01 원본/프로필/증거를 보존한다. 별도 signing-handoff 하위 디렉터리를 독점 생성하며 이미 있으면 덮어쓰지 않는다.
- 재식별된 QA 프로세스만 정상 종료 요청. 강제 종료/운영 앱 종료 금지.
- LocalMachine/TrustedPeople와 관련 CurrentUser/My의 thumbprint 기준 상태, 기존 QA package identity/fullname/version, 실제 데이터 유무를 읽기 전용 기록한다. 개인정보/인증서 private key는 수집하지 않는다.
- 기존 package 또는 기존 Store 데이터가 있으면 자동 제거/초기화하지 않는다. 앱 외부 encrypted backup과 보존 승인이 먼저다. 일반판 Finance/DPAPI 저장소는 읽지 않는다.
- signed copy/CER/manifest의 hash·identity·유효기간·원본 관계 검사. 동일 thumbprint가 사전 존재하면 소유 항목으로 간주하거나 정리 대상에 넣지 않는다.

### 승인 후 한정 실행
- 승인된 정확한 CER만 LocalMachine/TrustedPeople에 추가하고 전후 thumbprint 차이가 그것 하나인지 비교한다. 예상 외 추가/변경이 있으면 설치하지 않는다.
- 원본 hash 불변·서명 Valid 확인 후 현재 QA 사용자에게 signed copy 등록한다. 실제 등록 identity/version/InstallLocation을 기록한다.
- 승인된 합성 데이터로 단일 앱만 실행한다. 원본 unsigned 파일은 실행/설치 대상으로 바꾸지 않는다.
- 백업/복원 UI 확인은 새 학교 PC 결과로 기록하며 기존 Server PASS를 재표기하지 않는다.

### 종료와 원상 복구
- 정상 종료 후 정확한 QA 실행 경로/시작 시각/PID tree의 잔여를 확인한다. 타 사용자 프로세스는 종료하지 않는다.
- **앱 제거는 데이터 삭제 작업**이다. 합성 신규 QA 등록인 경우와 외부 백업 보존이 확인된 경우에만 별도 승인 범위에서 exact PackageFullName을 제거한다. 기존 사용자 등록/데이터가 있으면 자동 제거하지 않는다.
- 이번 실행에서 추가한 thumbprint만 LocalMachine/TrustedPeople에서 제거한다. Subject 기반 일괄 삭제 금지. 사전 존재 항목은 그대로 둔다.
- 개인키는 발급 VM에만 존재해야 한다. 학교 PC에는 public CER만 전달한다. 예상 외 private key가 발견되면 노출시키지 말고 중단한다.
- 전후 인증서 목록 대조, 해당 신규 thumbprint 부재, 기존 항목 불변, 원본 hash 불변, 운영 데이터 비간섭을 증거화한다.
- 인증서 제거는 앱 제거/데이터 삭제/바이너리 회수가 아니다. 남겨둔 앱의 실행 가능 여부를 무조건 단정하지 않는다. cleanup 실패는 PASS가 아닌 FAIL/HOLD로 남긴다.

## RAM 및 실제 검증 경계

학교 기록은 최초 RAM 877MiB, 이후 2609MiB였다. 현재 수치는 원격에서 재측정하지 않았다. **4GiB 미만에서 full/자동 GUI QA는 진행하지 않는다.** 단일 경량 수동 실행은 당시 측정 RAM/commit 여유/응답성과 기존 Guardian 정책으로 따로 판단하며 과거 2.6GiB 값을 현재 안전성으로 승계하지 않는다. 불안정하면 앱을 추가 실행하지 않고 Windows 11 QA VM으로 넘긴다. 설치/서명 검토 완료가 GUI 실행 승인이나 RAM PASS는 아니다.

## 판정과 다음 단계

| 항목 | 판정 |
|---|---|
| 기존 서명 코드/cleanup/원본 관계 증거 검토 | PASS (READ-ONLY) |
| 기존 encrypted 원본/증거 artifact 존재 | PASS (API 메타데이터) |
| 과거 private key/서명 사본 재사용 | 불가 — 삭제/정리됨 |
| 새 signed 사본·public CER 확보 | NOT RUN — 승인 후 격리 발급 필요 |
| 학교 PC 인증서/관리자 실행/실제 설치 | NOT RUN / HOLD |
| 학교 PC Windows 11 GUI | NOT RUN |
| 제품 재빌드/과거 QA 반복/Store 제출 | 수행하지 않음 |

다음 실행은 (1) Windows 11 격리 VM 선택 또는 학교 기기 관리자의 명시적 신뢰 변경 승인, (2) 기존 원본으로 새 QA 서명 사본과 public CER를 비공개 생성·검증·전달, (3) 승인된 기기에서 로컬 Codex가 위 한정 신뢰/설치/정리 절차 수행 순서다. 현재 unsigned 원본만으로 설치를 진행하지 않는다.

최종 **CLOUD DONE / LOCAL QA REQUIRED / BLOCKED**: 클라우드 비파괴 검토와 인계 문서는 완료. 실제 서명 사본 공급과 기기 관리자 승인 전 로컬 신뢰/설치는 BLOCKED. 제품/main/integration 및 학교 PC 보안 상태는 변경하지 않았다.
