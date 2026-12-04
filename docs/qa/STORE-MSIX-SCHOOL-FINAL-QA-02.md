# STORE-MSIX-SCHOOL-FINAL-QA-02

2026-12-04 KST. **클라우드 QA 서명 인계 파일 준비 PASS / 학교 PC 실제 설치·GUI NOT RUN / 전체 CONDITIONAL**.

## 기준과 실제 수행 범위

- 브랜치: feature/msix-store-no-finance-01
- 시작 HEAD: 664e73ecd65c80212057f031cf6c0297bcd4efdf
- 성공 signing controller: c10f6ba648ee83048cd7288d699bcf6e686e974e
- 제품 Source: ff507430f757164c95d65ea765d406b419de0eca (변경 없음)
- [성공 Actions 47235324250](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47235324250)
- 환경: GitHub hosted Windows Server 2025 AMD64, Node 24, PowerShell 7. 제품 빌드/MakeAppx 재패키징/npm install/앱 설치/GUI QA를 실행하지 않았다.
- 기존 [Store 백업 QA](STORE-DATA-BACKUP-01.md), [학교 원본 복원](SCHOOL-STORE-QA-RESTORE-01.md), [서명 인계 검토](STORE-MSIX-SIGNING-HANDOFF-01.md)는 그대로 보존한다. 집 PC로 넘기지 않는다.

기존 encrypted artifact 15701181049를 내려받아 고정 ZIP/cipher hash와 기존 2-pass GCM 인증을 확인하고 승인 unsigned 원본을 복원했다. 학교 PC의 이미 복호화된 원본은 접근/변경하지 않았다. 새 작업 폴더의 복사본에만 서명했다.

## 생성된 파일과 고정 검증값

| 파일/항목 | 크기 bytes | SHA-256 |
|---|---:|---|
| 승인 unsigned 원본 | 264498172 | B4C01F776BBDB8801D95816972C44CF785C0AB49AF99DE2F1549181279908F00 |
| BOGUNON-STORE-QA-signed-x64.msix | 264494074 | CECF7C9B6BF0BDA66B815BA70311C6457B2FD0E3AD1694978D396CD3159C4572 |
| BOGUNON-STORE-QA-public.cer | public-only CER | BC14DEF0D4E6590F49ADD29F1D5125A70AA9CDE69223276C1E7DA0E110CBCE32 |
| 복호화 후 school-qa-signed.zip | 264278749 | 61C6310CD46BB6B4CF75D5393768662D5CB358FB6DEAA28DEBB89874D3ED66AF |
| school-qa-signed.zip.bogc | 264278799 | 902850F9B8829B0282133F472E359B279E39BFEE8F0775A18D6AF43890BC6E83 |
| GitHub artifact 외부 ZIP | 264362418 | 7a923036b0a58d297cf028df3b969681bee290ec463ed4c3cf04519489683516 |

**같은 제품이지만 서명된 파일 hash는 unsigned hash와 다르다.** 기존 과거 signed 사본 hash로 대조하지 않는다.

### 인증서와 신원

- Subject / manifest Publisher: CN=BOGUNON-PRIVATE-QA
- Thumbprint: **8686E8C264EE1EE79BEF946B6453C3515102B429**
- Package Name: BogunonDesk.StoreNoFinanceTrial
- Version / Architecture: 2.0.16.0 / x64
- 유효 시작: 2026-12-04 09:10:21 KST
- **만료: 2026-12-11 09:20:21 KST** (UTC 2026-12-11T00:20:21.0000000Z)
- RSA 2048, SHA256, DigitalSignature, CodeSigning EKU 1.3.6.1.5.5.7.3.3, CA=false.
- 개인키는 CurrentUser/My의 NonExportable로 생성했다. PFX/개인키를 export/upload하지 않았다.
- public CER를 발급 VM의 LocalMachine/TrustedPeople에 일시 등록하여 SignTool /pa /all 및 Authenticode Valid·동일 signer 검증 후 해당 trust와 개인키를 제거했다.
- timestamp 서비스는 사용하지 않았다. 기한 내 설치/QA/정리를 계획하며 만료 후 설치를 보장하지 않는다. Artifact 만료보다 인증서 만료가 먼저다.
- 테스트 서명은 정식 Store 서명이 아니다. Publisher 문자열만으로 신뢰하지 말고 위 hash/thumbprint와 공급 경로를 검증한다.

## 원본과 사본 관계 — PASS

- 원본 pre/post 전체 SHA-256 일치.
- 기존 ZIP entry **284개**를 해제 스트림으로 SHA-256/크기 비교하여 동일함을 확인했다. AppxManifest.xml·ASAR·AppxBlockMap.xml 및 기존 payload 모두 동일.
- 추가 entry는 AppxSignature.p7x와 **AppxMetadata/CodeIntegrity.cat**뿐이다.
- Content_Types.xml은 해당 signature/catalog MIME 등록만 허용하고 나머지 항목은 구조적으로 동일함을 검사했다.
- code integrity catalog SHA-256: 2AEF4F6100DC25C02B4A912AF9F1FB4E9CCA58CCCF659F756CBEBD8C337E4F3C.
- SignTool 검증은 해당 서명/코드 무결성 footprint를 포함한다. 앱 payload를 바꾸거나 재빌드한 것이 아니다.
- [Microsoft MSIX 개요](https://learn.microsoft.com/en-gb/windows/msix/overview), [공식 WinApp CLI 설명](https://learn.microsoft.com/en-us/windows/apps/dev-tools/winapp-cli/usage)은 CodeIntegrity.cat을 코드 무결성 footprint 및 SignTool 생성 항목으로 설명한다.

## 암호화 Artifact 인계 — PASS

[다운로드: artifact 15787707719](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47235324250/artifacts/15787707719)

- 이름: store-school-signed-private-47235324250
- API 재확인: expired=false, size/digest 위 외부 ZIP 값과 일치.
- Artifact 만료: **2026-12-18 09:20:39 KST**.
- 내부 실제 전달 묶음은 **school-qa-signed.zip.bogc**다. 기존 BOGC01 AES-256-GCM/scrypt/AAD 계약과 기존 Artifact Secret을 재사용했고 encrypt/decrypt roundtrip PASS.
- 복호화한 ZIP의 정확한 4개 entry:
  - BOGUNON-STORE-QA-signed-x64.msix
  - BOGUNON-STORE-QA-public.cer
  - SIGNING-MANIFEST.json
  - SHA256SUMS.txt
- 외부 artifact에는 cipher와 비민감 SIGNING-MANIFEST/RESULT/CLEANUP/REUSE 및 encrypted checksum만 포함했다. 평문 MSIX·public CER 전달 파일은 encrypted ZIP 내부에 있다. 인증서 공개 hash/thumbprint/유효기간은 비밀키가 아니므로 검증 증거에 기록했다.
- 발급 VM의 개인키/신뢰/평문 private 폴더 제거 모두 true. 학교 PC 변경 false.
- Artifact 저장소 접근권한은 GitHub 저장소 권한을 따른다. 저장소 공개 여부와 관계없이 패키지 payload는 AES 암호문으로만 업로드했다. 비공개 권한이 자동 보장된다고 주장하지 않는다.

## 실행 중 수정과 재시도

총 서명 전용 Actions 3회. 제품 빌드/기존 GUI QA 재실행은 0회다.
1. 47234781075: 기존 검사식이 서명 추가 entry를 signature 1개로만 가정하여 실패. finally의 일반 오류가 원래 검사 위치를 가렸다. 파일/키/trust 정리는 모두 성공.
2. 47235058220: 안전한 오류 위치 기록을 보완하여 line69의 signed entry set 거부가 원인임을 확인. 어떠한 서명 검사도 우회하지 않았고 Artifact를 발행하지 않았다.
3. 47235324250: Microsoft의 SignTool code-integrity footprint만 정확히 열거하여 허용하고 기존 payload/manifest/ASAR/기타 entry 비교는 유지했다. 서명·관계·암호화·cleanup·upload 모두 PASS.

첫 두 번의 후보는 전달하지 않았고 해당 VM 자원은 정리했다. 제품 기능/신뢰 정책 변경은 없다.

## 변경 파일과 Git 경계

- scripts/qa/store-school-sign.ps1: 기존 원본 복호화/서명/관계검증/암호화/발급 자원 정리 전용 지원 코드.
- .github/workflows/store-backup-recheck.yml: 기존 workflow에 commit marker [store-school-sign] 전용 signing job 추가. 기존 gui job은 이번 실행에서 skipped. 제품 빌드 경로를 호출하지 않는다.
- docs/qa/STORE-MSIX-SCHOOL-FINAL-QA-02.md: 본 보고서와 로컬 Codex 지시.

시작 HEAD와 signing controller 비교에서 위 workflow/script 2개만 변경됨을 확인했다. electron-p0 제품 소스·기존 MSIX·main/integration·운영 DB/Finance/Google 설정은 변경하지 않았다. 문서 최종 commit 이후에도 제품 Source는 동일하다.

## 학교 PC 로컬 Codex 인계 (실행 승인과 분리)

사용자에게 PowerShell 명령어 실행을 요청하지 않는다. 로컬 Codex가 기존 F:\BOGUNON_OAUTH_QA_PRIVATE\school-store-qa-restore-01 아래 **새 하위 폴더**를 독점 생성하고 기존 unsigned 원본·증거·일반판·프로필은 보존한다.

1. C:/F: 여유 공간, 현재 RAM/commit 여유/응답성, Windows 11 x64, 현재 사용자와 관리자 elevation 가능 여부·학교 관리 정책을 읽기 전용 확인한다. 이전 측정값을 현재값으로 쓰지 않는다. QA PackageFullName과 기존 Store/일반판 데이터 유무 및 관련 인증서 thumbprint 목록도 읽기 전용 확인한다. 기존 데이터가 있으면 자동 삭제·제거하지 않는다.
2. 보고서의 새 artifact ID·ZIP hash를 사용해 다운로드한다. 과거 artifact 전용 wrapper는 사용하지 않는다. 내부 암호문 SHA를 승인값과 비교하고, 기존 검증된 2-pass streaming CLI를 사용한다. **기존 artifact 암호는 사용자 보안 입력→stdin으로만 공급**하며 인자/파일/로그/채팅에 남기지 않는다. 두 번의 GCM 인증·inputUnchanged·committed를 확인하고 plaintext ZIP hash를 보고서와 대조한다.
3. ZIP entry가 signed MSIX/public CER/SIGNING-MANIFEST.json/SHA256SUMS.txt의 정확한 4개이며 절대/상위 경로·중복·재분석 지점이 없는지 확인한 뒤 새 비공개 하위 폴더에만 해제한다. signed hash, CER hash, thumbprint, Subject/Publisher, EKU CodeSigning, CA=false, 유효기간 및 package identity/version을 대조한다. CER에 private key가 없어야 한다.
4. 학교 PC 기존 unsigned 승인 원본과 signed 사본의 모든 기존 ZIP payload entry hash를 비교한다. 허용 차이는 AppxSignature.p7x 및 SignTool 생성 AppxMetadata/CodeIntegrity.cat 추가와 Content_Types의 해당 signature/catalog 등록뿐이다. 이외 추가/삭제를 거부하고 원본 AppxBlockMap.xml도 바이트 동일해야 한다. 기존 AppxManifest.xml/ASAR/기타 payload는 동일해야 한다. 원본은 변경하지 않는다.
5. 여기까지는 비파괴 단계다. **학교 기기 관리자 정책 허가와 사용자의 이번 CER 신뢰 등록 명시 승인**이 모두 있을 때에만 관리자 UAC를 요청한다. 사용자의 학교 PC 진행 결정만으로 인증서 저장소 변경 승인으로 해석하지 않는다.
6. 승인된 public CER 한 개만 LocalMachine/TrustedPeople에 추가한다. TrustedRoot/CurrentUser 신뢰/PFX는 사용하지 않는다. 등록 전후 diff가 정확한 thumbprint 하나인지 확인한다. 이미 존재한 항목은 소유 항목으로 삼지 않는다. 인증서 신뢰는 이 앱 하나에만 제한되지 않고 이 키로 서명한 다른 패키지에도 적용됨을 승인 전에 설명한다.
7. 신뢰 등록 후 SignTool /pa /all 또는 동등한 Windows MSIX 서명 검증과 Authenticode Valid·signer 동일성을 확인한다. 정책 차단/서명 오류면 우회하지 않고 HOLD한다. **기존 QA Windows 사용자**로 per-user MSIX 설치하며 별도 관리자 계정의 데이터 프로필에 설치하지 않는다.
8. RAM 4GiB 미만에서 자동 GUI QA를 실행하지 않는다. 단일 수동 실행은 Guardian V3의 new-desktop 최소 0.75GiB 및 commit/응답성·디스크 조건을 별도로 확인하고, 자원 악화 시 안전 중단한다. 이미 실행 중인 앱과 신규 실행의 기준을 혼동하지 않는다. 기기 상태상 불안정하면 해당 로컬 실행만 HOLD하고 기존 클라우드 PASS 근거를 재사용한다. 승인 없이 반복 클라우드 QA를 새로 시작하지 않는다.
9. 실제 학교 QA는 합성 일정 1건→외부 NTFS encrypted backup→정상 종료→정확한 이번 QA 앱 제거(데이터 삭제 범위 사전 확인)→동일 signed 파일 재설치→백업 선택/범위 확인→복원 후 값 일치→정상 종료 순서다. 사용자 암호 입력과 최종 육안 확인만 직접 요청한다. 기존 운영/일반판 Finance·인증정보는 읽거나 변경하지 않는다. 원본 MSIX·외부 백업을 제거하지 않는다.
10. 작업 종료 시 이번에 생성한 QA 등록만 승인 범위에서 제거하고, 이번에 추가한 정확한 인증서 thumbprint만 관리자 승인 하에 제거한다. Subject 일괄 제거 금지. 기존 thumbprint/운영 앱은 보존한다. 정상 종료 후 이번 QA process tree 잔여0, trust diff 원상복구, 원본 hash 불변을 기록한다. 제거 전 사용자가 보존할 합성 백업/증거는 남긴다. cleanup 불완전이면 PASS로 표시하지 않는다.

환경 제약: 클라우드 Codex는 학교 PC의 현재 정책·RAM·인증서 목록을 직접 조회할 수 없다. 이 문서는 로컬 Codex가 수행할 작업 지시이며 실제 학교 PC 설치/신뢰/GUI 수행 증거가 아니다. 집 PC로 넘기지 않는다.


## 현재 판정 및 남은 조건

| 항목 | 판정 |
|---|---|
| 새 signed QA 사본 / public CER 생성 | PASS |
| 원본 hash 불변 / 기존 payload·manifest·ASAR 동일 | PASS |
| 발급 VM 서명 Valid / 개인키·신뢰·임시 파일 정리 | PASS |
| 암호화 Artifact 업로드 및 존재/해시 재조회 | PASS |
| 학교 PC 현재 정책/RAM/관리자 승인 | NOT RUN — 로컬 확인 필요 |
| 학교 PC CER 등록 / 실제 설치 / 백업·복원 GUI | NOT RUN |
| 실제 학교 설치 가능 여부 | CONDITIONAL — 관리자 정책·신뢰 승인·자원·만료일 확인 필요 |
| 일반 Store identity/심사/출시 | HOLD — 이번 테스트 서명으로 대체 불가 |
| 다른 버전 MSIX 인플레이스 업데이트 | NOT RUN — 기존 제한 유지 |

**CLOUD DONE:** 요청한 서명 사본·공개 CER·manifest·암호화 전달물 실제 확보.
**LOCAL QA REQUIRED:** 학교 PC 로컬 Codex가 위 비파괴 확인부터 진행하고, 승인된 신뢰 등록/설치/합성 QA/정리 결과를 별도로 기록.
**BLOCKED:** 학교 기기 관리자 정책/명시 승인 또는 Guardian 조건을 충족하지 못하면 해당 설치/GUI만 HOLD. 신뢰 우회·제품 재빌드·main 병합·Store 제출·공개 Release는 하지 않는다.
