# STORE-MSIX-TEST-SIGN-01

검증일: 2026-12-03 KST. **최종 CONDITIONAL — 개발용 테스트 서명 사본의 실제 설치·실행·저장/재실행·제거/동일 패키지 재설치 PASS. 정식 Store 배포 승인 아님.**

## 기준 및 범위

- 시작 HEAD: 437826e5aca58a7051893111dfeb62a7e289fa12, branch feature/msix-store-no-finance-01.
- 고정 Product Source: 19816a6f13ff3e0659b0ce8f301ee0f93a5ce522.
- 원본 MSIX SHA-256: AE4800486E586A0620577A7D674AD49D4FCE69F656241F3A33F569BE0674C268.
- 기존 빌드/패키지 분석은 [STORE-MSIX-INSTALL-QA-01.md](STORE-MSIX-INSTALL-QA-01.md)와 [MSIX-STORE-NO-FINANCE-01.md](MSIX-STORE-NO-FINANCE-01.md)를 재사용했다.
- 제품 재빌드/재패키징/ASAR 사후 수정 없음. 이번 커밋은 QA controller, workflow 및 문서에 한정한다.
- 일반판 NSIS/Portable·Finance·기존 QA 프로필·운영 설치본·OAuth·운영 DB는 변경하지 않았다.

## 실제 환경 확인

[읽기 전용 환경 Actions 47054400194](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47054400194), controller 0f8e23db59ef9614faf6436053bb6da2008bc39b.

| 환경 | 실제 관측 | 판단 |
| --- | --- | --- |
| windows-2022 | Windows Server2022 10.0.20348, image20261129.381.1, AppX 조회 성공, interactive session2 | Server 전체가 MSIX 미지원이라는 주장은 하지 않는다. 이번 설치는 Windows client에서 수행 |
| windows-11-arm | Windows11 Enterprise10.0.26200, ARM64, image20261127.230.1, ProductType1, AppX 조회 성공, interactive session2 | 일회성 GitHub hosted client 선택 |

GitHub [hosted runner 문서](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)는 표준 windows-11-arm을 제공하고 각 job을 새 VM으로 구분한다. 이 저장소는 public이며 무료 표준 runner를 사용했다. self-hosted/shared persistent runner·유료 larger runner·학교 PC는 사용하지 않았다.
[Microsoft 지원 표](https://learn.microsoft.com/en-us/windows/msix/supported-platforms)는 Server2022의 native MSIX 설치도 명시한다. 따라서 Server 이름만으로 설치 불가능을 단정하지 않았다.
Windows11 ARM에서 기존 x64 MSIX를 사용했으며 [x64 에뮬레이션](https://learn.microsoft.com/en-us/windows/arm/apps-on-arm-x86-emulation) 범위이다. 이를 Windows x64 실기기 결과로 승격하지 않는다.

환경 증거:
- [Windows11 artifact15695065268](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47054400194/artifacts/15695065268): sha256 86e9bdf7e511e32297c5c46baafb95155c16bb299973d83885e0ed911494b3c6.
- [Server2022 artifact15694615964](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47054400194/artifacts/15694615964): sha256 853651f98a1568b0f9902af20191b2dced20dc169d35cb97d5e8ef36f2d8f43c.
- 두 환경 모두 read-only probe; 인증서·설치·정책 변경 없음.

## 서명·보안 방식

기존 암호화 artifact15693275189를 원래 승인 해시와 대조하고 기존 2-pass GCM 도구로 같은 MSIX 바이트를 확보했다. 원본과 별도 QA 사본만 만들었다.
인증서 Subject/manifest Publisher는 CN=BOGUNON-PRIVATE-QA, code-signing EKU, SHA256/RSA2048, DigitalSignature, CA=false, 만료1일, private key NonExportable이다.
PFX/개인키를 내보내지 않고 CurrentUser My의 정확한 인증서를 SignTool /sha1로 선택했다. 공개 .cer만 해당 새 VM의 LocalMachine TrustedPeople에 추가했다. SignTool /pa /all 및 Authenticode Valid/Subject/thumbprint 일치를 확인한 후 Add-AppxPackage를 호출했다.
[Microsoft 개발용 인증서 안내](https://learn.microsoft.com/en-us/windows/msix/package/create-certificate-package-signing)의 Subject/Publisher·TrustedPeople 요구사항을 따른다.
AllowUnsigned, loose manifest registration, DeveloperMode/서비스/서명 정책 변경, 서명 오류 무시, Store 제출 없음. 테스트 서명 사본은 정식 배포본이 아니다.

## 자율 수정 기록

첫 설치 작업 [47054919323](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47054919323), controller eaa674a0098ad43f0ab8a2476dac479eb59355c6에서 설치·실행·packageIdentity·경로 격리·Finance bridge/Main 차단·DPAPI까지 성공했다.
이후 QA 저장 검사에서 IpcResult의 data를 value로 잘못 읽어 중단했다. 이는 제품 결함이 아니라 새 QA controller의 오류였다. 해당 run의 앱 등록·인증서/개인키·신뢰·private 파일 제거와 owned process0을 확인했다.
QA controller만 data 계약에 맞춰 수정하고 새 일회성 VM에서 남은 저장/재실행/재설치와 installed native/OCR 검사를 수행했다. 제품 수정0회, 저장 검사 QA controller 수정1회. 후속 진단 도구 수정은 아래 별도 기록한다.
첫 서명 사본 SHA-256 0E3740FE1319D6302042CDBB0EC23D9B33DEF3CB31A2636E461BDBDF315D0D0B, 264487088bytes. 일회성 인증서가 달라지면 서명 사본 해시는 달라진다. 원본 해시는 고정이다.
[첫 시도 증거15695170853](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47054919323/artifacts/15695170853), sha256 c6ab8329da53e8ca13a09f30abda3e26d90c09ae9ed28c069e625cfcf97e2e81.

## 실제 검증 해석 원칙

설치된 WindowsApps 실행 파일을 사용하고 Electron process.windowsStore=true를 요구한다. 이 값이 없으면 unpacked 실행을 installed MSIX PASS로 바꾸지 않는다. [Electron 문서](https://www.electronjs.org/docs/latest/api/process#processwindowsstore-readonly)에 따른 package identity 확인이다.
APPDATA만 바꾸는 대신 Main app.getPath(userData/appData/sessionData)의 실제 반환값이 전용 QA root 안에 있음을 먼저 확인하고 합성 일정만 저장한다.
동일 패키지 제거/재설치는 명시적으로 유지한 외부 QA 프로필을 사용한다. 이것을 기본 MSIX 사용자 데이터가 제거 후 자동 보존된다는 보증으로 사용하지 않는다.
실제 Store 업데이트·다른 버전 업그레이드는 NOT RUN이며 동일2.0.16.0 재설치와 구분한다.

## 최종 실제 설치 QA 결과

[Windows Actions47056031242](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47056031242), controller f23faa53df57e42bc79f4e55dcd4ad7d3d645c16, job success. 전체 제품 출시 승인을 뜻하지 않는다.

- 새 QA 서명 사본 SHA-256: **F4775A753552B967D3F2BFDEB82008527F01199378327EA728D7C0242B26E87D**
- 서명 사본 크기: **264487087bytes**
- 원본 MSIX 해시 재검사: **변경 없음/PASS**.
- 등록된 identity: BogunonDesk.StoreNoFinanceTrial_2.0.16.0_x64__wrh780tj9mfyj.
- 이 QA 사본과 일회성 인증서는 시험 종료 시 제거했다. 평문 패키지/서명키를 artifact로 올리지 않았다.

| 항목 | 실제 결과 | 근거/제한 |
| --- | --- | --- |
| 원본 해시·GCM·서명 사본 검증 | PASS | HASH-VERIFY.json/SIGNATURE.json |
| Add-AppxPackage 설치 | PASS | 실제 Windows11 client의 trial identity 등록 |
| 설치 앱 실행 및 패키지 신원 | PASS | first/restart/reinstall 모두 process.windowsStore=true |
| Finance Preload/API 경계 | PASS | finance property 없음 |
| Finance Main IPC 경계 | PASS | p2:finance: handler0 |
| Finance 메뉴·검색·임의 직접 진입의 모든 GUI 조작 | NOT RUN | 이번 런타임은 bridge/Main 차단을 검사. 기존 payload/UI 제외 증거와 구분 |
| GitHub NSIS updater 실행 차단 | PASS | Store bridge download 거부 |
| Google/BOGUNON Calendar 기본 연결 코드 | PASS | 설치 앱에서 bridge 존재; 계정 인증/API CRUD는 NOT RUN |
| Store QA 프로필 경로 | PASS | Main의 userData/appData/sessionData가 전용 root 하위 |
| 합성 DPAPI roundtrip | PASS | 설치 앱 Main safeStorage 사용; 사용자 Vault 미접근 |
| 합성 일정 저장·정상 종료·재실행 복원 | PASS | 기존 events IPC를 통해 동일 합성 id 확인 |
| QA 앱 제거·동일 패키지 재설치 | PASS | 동일2.0.16.0 재등록 및 실행 |
| 재설치 후 합성 일정 복원 | PASS, 조건부 | 명시적으로 보존한 외부 QA 프로필. 기본 MSIX 데이터 유지 정책의 검증이 아님 |
| 기본 Store 프로필 물리적 가상화 경로·제거 후 자동 보존 | NOT RUN | 이 시험은 explicit QA root를 사용 |
| 일반판 데이터 비간섭 | PASS: 시험 범위 | 실제 일반판/Finance 프로필을 열지 않음, Store QA root 사용. 실사용 프로필 비교시험으로 확대 해석하지 않음 |
| 설치 패키지 OCR 무결성·합성 이미지 인식 | PASS | manifest 모든 entry hash, 24,000 텍스트 인식 |
| native CLI4의 실행 | PARTIAL/FAIL | 네 CLI 성공 조건 미충족. 별도 종료 코드 진단 아래 참조 |
| 실제 다른 버전 업데이트 | NOT RUN | 정당한 이전 버전/동일 신원 쌍 없음 |
| 실제 Google 로그인·운영 DB·Store 제출 | NOT RUN | 범위 밖 |
| 정상 종료·잔여 프로세스 | PASS | first/restart/reinstall normalExit=true, 최종 ownedProcesses0 |
| QA 등록·신뢰·인증서/개인키·private 파일 정리 | PASS | CLEANUP.json 모두 제거 확인, PFX 생성/업로드 없음 |

OCR은 설치된 WindowsApps의 OCR 리소스를 사용하여 hosted Node24 ARM64로 실행했다. 이는 실제 Windows 오프라인 OCR 인식이며, Electron Main의 이미지 선택→OCR 전체 UI 경로 또는 x64 Electron 자식 프로세스 실행 검증은 아니다.
CLI는 installed resources의 실제 .exe를 Windows11 ARM64에서 직접 실행했으나 네 기능의 성공 조건을 충족하지 못했다. 이를 기존 Windows x64 CLI PASS로 덮지 않았다.
기존 테스트/전체 빌드는 재실행하지 않았다.

### GUI·실행 증거

[실제 설치 QA artifact15694873046](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47056031242/artifacts/15694873046)
- 948037bytes, digest sha256:4f40e87930d41f99a436b58b67ffc010fb11fb29168d9d212108da972783ed47.
- 만료2027-03-03 16:12:25 KST.
- installed-first.png, installed-restart.png, installed-reinstall.png: 실제 설치된 Electron 화면.
- ENVIRONMENT/HASH-VERIFY/SIGNATURE/RESULT/CLEANUP, RUNTIME-first/restart/reinstall, NATIVE-OCR JSON.
- 평문 MSIX·EXE·ASAR·프로필 DB·토큰·OAuth 설정·PFX/개인키는 미포함.

## 남은 CLI 경계의 분리 조사

초기 installed resources 검사는 package identity가 없는 hosted Node가 WindowsApps 내부 EXE를 직접 실행했다. 이것과 실제 제품의 installed Electron Main 자식 실행은 서로 다르므로 초기 false4개를 곧바로 제품 기능 전체의 실패로 단정하지 않았다.

[정확한 원본을 unpack한 별도 진단47056591873](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47056591873), controller d7081b8aa71c86530503b5c76011f929b61fa6dd:
- ChatGPT state: exit0, ok=true. 실제 로그인·네트워크 호출 없음.
- Purchase adminReview: exit0, ok=true.
- Record 누락 합성 파일 거부: exit1, ok=false. 실제 문서 추출 PASS가 아님.
- Official ODT 요청: exit1, ok=false. 이 요청의 성공 조건은 미충족이며 전체 ODT 제품 결함으로 단정하지 않는다.
- 위 결과는 unpacked 진단이다. installed native PASS로 바꾸지 않는다.
- 추가 서명·설치·GUI·OCR 전체 반복 없음. 이 run의 private 파일 제거 확인.
- [증거15694708762](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47056591873/artifacts/15694708762), sha25682bf094fb2f80eb09132e24598933c186994237d622048349ca9531c5027e84b.

진단 지원 오류도 그대로 기록한다:
- 첫 진단47056510662는 QA entry point 경로 오기로 실패했다. 파일명과 workflow trigger를 일치시켜 수정했다.
- [installed Main 경계47057016236](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47057016236)는 Playwright inspector 평가에서 dynamic import callback이 없어 CLI 호출 전에 중단됐다. 실제 CLI FAIL 증거가 아니다. Electron45.2.1에 포함된 Node의 process.getBuiltinModule로 QA 로더만 수정했다.
- 해당 run도 서명·설치 성공 후 등록·인증서/신뢰·private 파일 제거, ownedProcesses0을 확인했다.
- 이 run의 QA 서명 사본 BF026C6E7AD8C053EB673AE7897EE39B39DC38E17D6992FA92EAD3DBBC6B97A8 /264487082bytes.
- [증거15693819684](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47057016236/artifacts/15693819684), sha2560e9b0b665448979db8143030cf54e18a3afb8edae025e552dab377ac1a7c066a.
- 제품 코드 수정0회. 저장 응답 필드, 진단 entry point, inspector builtin loader라는 서로 다른 QA 지원 문제3건을 수정했다. 같은 제품 결함을 근거 없이 반복 수정한 작업이 아니다.

최종 Main 경계 검사는 ChatGPT state와 Purchase adminReview의 성공, Official/Record의 안전한 입력 거부를 별도로 확인한다. Official/Record 전체 PDF/HWP/DOCX/ODT 기능이나 실제 OAuth를 이 basic smoke로 PASS 처리하지 않는다.

## 최종 installed Main → CLI 결과

[Actions47057364164](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47057364164), controller **e4c86a97f6aa539912810f485424bced4441c0ee**, 실제 Windows11 ARM64 client에서 완료.
GUI/일정/재설치/OCR은47056031242의 동일 원본 제품 바이트에 대한 증거를 보존하고 반복하지 않았다. 이 마지막 job은 새 일회성 머신에서 설치를 prerequisite로 수행한 뒤 native 부모 프로세스 경계만 확인했다.

- 마지막 QA 서명 사본 SHA-256: **3E37AE22E3F8D1230122E677D27EF4A611B9A6C6F26B5DFA05B5CA57B723D3F0**, **264487086bytes**.
- 서명 Valid/Publisher 일치/SignTool 검증 PASS. 원본 AE480… 불변.
- 설치된 Electron Main의 process.windowsStore=true.
- ChatGPT helper: state 요청 exit0/ok=true — PASS. 실제 OAuth/모델 호출 아님.
- Purchase helper: 합성 adminReview 요청 exit0/ok=true — PASS.
- Official helper: 허용되지 않은 합성 operation을 exit1/ok=false로 거부 — 기본 기동·입력 방어 PASS. **ODT 생성 성공 검증은 아님**.
- Record helper: 없는 합성 문서를 exit1/ok=false로 거부 — 기본 기동·입력 방어 PASS. **실제 문서 추출 검증은 아님**.
- Main 정상 종료, own registration/private files/certificate/private key/trust 제거, ownedProcesses0.
- 최종 CLI 기본 실행 경계는 **PASS**이며, 앞선 외부 Node의 installed-resources 직접 실행 false4개와 구분한다. 그때 종료 코드가 수집되지 않았으므로 정확한 OS 오류 원인을 추정하지 않는다.
- [최종 native 증거15694749606](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47057364164/artifacts/15694749606): 2239bytes, sha256 f3c4eab2d915f48fea40b31bde7ab5ac7baf0b31c44d59ff827d0afd2856c855.
- 이 job의 RESULT.runtime/reinstall/ocrExecution=NOT RUN은 해당 좁은 job에서 반복하지 않았다는 의미다. 다른 job의 정확한 서명 사본/실행 범위와 함께 판단한다.
- 서명 사본의 인증서·ZIP signature bytes가 job마다 달라 해시도 다르다. **GUI/복원 스크린샷은 F477… 사본, 최종 Main→CLI는3E37… 사본**이다. 두 사본 모두 같은 승인 원본 AE480…와 Product Source19816a6…에서 만들어졌다. 최신 사본에서 실행하지 않은 GUI를 실행했다고 표시하지 않는다.

## 최종 판단과 남은 조건

| 범위 | 최종 판단 |
| --- | --- |
| 무료 일회성 Windows client에서 테스트 서명·신뢰 검증·설치 | PASS |
| 실제 installed Electron GUI 실행·Finance bridge/Main 차단·DPAPI | PASS |
| 합성 일정 저장·정상 종료·재실행 | PASS |
| 제거·동일 패키지 재설치 및 명시적으로 유지한 외부 QA 프로필 복원 | PASS, 조건부 |
| CLI4 기동/기본 요청/입력 거부 경계 | PASS, 위 네 가지 정확한 범위만 |
| 설치된 OCR 자원 무결성·hosted Node ARM64의 실제 합성 OCR | PASS |
| 기본 MSIX 물리 저장·제거 후 자동 보존·전체 앱 데이터 export/import | NOT RUN |
| CLI4 전체 문서/계산/출력 기능·Electron 자식 OCR 전체 UI | NOT RUN, 기존 개별 증거 상태 유지 |
| Finance 모든 메뉴/검색/직접 탐색 UI 조합 | NOT RUN; package 제외 및 IPC 차단은 검증 |
| 실제 버전 업데이트·Store 서비스 업데이트 | NOT RUN |
| Windows11 x64 실기기·다른 PC·모니터·OS DPI | NOT RUN |
| 실제 Google/BOGUNON 로그인·서버 CRUD | NOT RUN, 기존 결과 반복하지 않음 |
| Store 제출·정식 서명·공개 배포 | NOT RUN |

**CONDITIONAL. unsigned 원본으로 인한 로컬 QA 설치 차단은 승인된 일회성 테스트 서명으로 해소됐다.** 제품 변경 없이 설치·실행 및 범위 내 데이터 복원과 정리가 실제 수행됐다. 유료 인증서나 새 계정이 필요하지 않았다.
정식 출시 전에는 실제 Store Identity/Publisher/AUMID, Store 배포 경로, 기본 데이터 제거/재설치 및 명시적 복원 정책, 적법한 다른 버전 업데이트, 유지 기능의 실제 사용자 환경 검증을 완료해야 한다.
개발용 자체 서명 사본은 정식 Store 배포본으로 보관·배포하지 않는다. 학교 PC나 일반 사용자 PC에 이 인증서를 설치하도록 안내하지 않는다.

## 변경·원격 보존

제품 파일·Main/Preload/IPC·Finance 저장소·빌드 산출물 원본·Google OAuth 설정 변경0.
이번 변경은 네 가지 QA workflow, 일곱 QA 지원 스크립트와 이 문서에 한정한다.
실제 제품 패키지는 기존 Source19816a6…이며 QA branch HEAD와 분리한다.
기능 브랜치에 expected SHA를 사용하는 force=false forward-only commit/push로 보존했다. main/integration/Store/Release는 변경하지 않았다.
최종 문서는 해당 커밋 자체로 SHA를 식별하며, 원격 ref와 문서 readback을 확인한다. 이 세션에는 로컬 checkout이 없어 로컬 working tree clean/ahead-behind를 실행했다고 주장하지 않는다.
