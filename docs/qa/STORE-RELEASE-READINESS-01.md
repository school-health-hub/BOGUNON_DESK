# STORE-RELEASE-READINESS-01

2026-12-04 KST. Store 출시 준비의 단일 관리 문서다. 과거 QA 문서는 증거로만 참조하고 새로운 QA 단계나 재시험을 만들지 않는다.

- 저장소/브랜치: school-health-hub/BOGUNON_DESK / feature/msix-store-no-finance-01
- 시작 원격 HEAD: 073d64a7e185e12c6ff74a54ec3ac4a8202479c7 (일치 확인)
- 현재 제품 패키지 Source: ff507430f757164c95d65ea765d406b419de0eca
- 이번 변경: **본 문서 1개만**. 빌드/테스트/Actions 실행/학교 인증서 등록/설치 재시도/계정 등록/Store 제출/main 병합 없음.
- 학교 추가 설치 QA는 사용자 결정에 따라 환경 제약으로 종료한다. 추가 RAM 측정·서명 갱신·Windows 11 x64 환경 확보를 출시 선행 조건으로 반복 요구하지 않는다.
- 기존 성공 근거는 해당 Source/OS/검증 범위에만 귀속한다. 정식 제출 패키지가 아직 없다는 사실과 기능 개발 미완료를 혼동하지 않는다.

분류는 **READY(완료), REQUIRED(출시 전 필요), OPTIONAL(출시 후 진행 가능)** 세 가지만 사용한다.

## READY — 완료

| 준비 항목 | 구현 및 재사용 증거 |
|---|---|
| Store no-Finance 채널 | 메뉴·도구·검색·직접 진입 차단, Main Finance handler/Preload API·산출물·native Finance CLI 제외. 일반 NSIS/Portable Finance 및 데이터 유지. [구현 보고서](MSIX-STORE-NO-FINANCE-01.md), [47050056422](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47050056422) |
| Store 업데이트 분리 | GitHub NSIS feed/download/install 경로 차단, Store 업데이트 안내. 기존 일반판 updater는 유지. Store 서비스 자체 업데이트를 실행했다는 의미는 아님 |
| 개인 업무 도구와 UI | TD2 위젯·Dock·메모, 개인 Task/Event·Inventory, 공문/Purchase/Record/보건소식지/Finder, 업무 폴더, 기존 BOGUNON/Google 일정 연결 코드 보존. 기능별 기존 증거 범위를 유지하며 전체 Store 실서버 재검증으로 합산하지 않음 |
| 공동 Workspace 경계 | 코드/Instructor 기능은 보존하되 일반 사용자 운영 Gate CLOSED. Store 소개에서 사용 가능한 공동 서버 기능으로 광고하지 않음 |
| Store 전용 저장소 | 일반판과 분리된 프로필, 자동 migration 없음. 실제 x64 기본 프로필 저장/재실행·제거 정책 확인. [47064454978](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47064454978), [데이터 정책 근거](STORE-MSIX-FINAL-GATE-02.md) |
| 암호화 백업·복원 | Store 설정, 명시적 내보내기/항목별 복원/확인/재실행, 손상 차단·현재 데이터 유지. 집중 13건과 실제 설치→외부 백업→제거→재설치→일정 복원 성공. [47071236306](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47071236306), [범위 문서](STORE-DATA-BACKUP-01.md) |
| Windows 설치 근거 | Windows 11 ARM64의 x64 에뮬레이션과 Server2025 x64 설치·실행·정리 근거 보존. [ARM64/CLI 경계](STORE-MSIX-TEST-SIGN-01.md). Main→CLI4 기본 기동/요청/안전 거부, 설치 OCR 자원/합성 인식은 해당 정확한 범위만 인정 |
| 학교 파일 검증 | 기존 [경량 복호화·payload 검증](SCHOOL-LOW-RAM-QA-04.md), [설치 보류 기록](SCHOOL-MSIX-INSTALL-GATE-05.md) 재사용. signed/CER 해시와 원본 관계 확인까지 완료, 학교 설치는 실행하지 않음 |
| 원본·후보·QA 보존 | 일반판 NSIS/Portable와 기존 증거 유지. 새 unsigned 원본 B4C01F776BBDB8801D95816972C44CF785C0AB49AF99DE2F1549181279908F00. [원본 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47068612668/artifacts/15701181049), [QA 서명 인계](STORE-MSIX-SCHOOL-FINAL-QA-02.md) |
| 제출 문구 초안 | 아래 한국어 소개·제한 안내·capability 설명 초안 작성 완료. 게시자/외부 서비스 상태 확정 후 최종 검토만 필요 |

이 문서 검토에서 확인된 **미해결 제품 크래시·데이터 손실 결함은 없다**. 이는 모든 환경의 무결함 보증이 아니다. 원래 제거 시 데이터 삭제는 MSIX 기본 정책이며 구현한 외부 백업으로 대응한다. 과거 QA 도구의 오류는 당시 수정된 이력을 보존한다.

## REQUIRED — 출시 전에 반드시 필요

| 항목 | 현재 상태와 최소 완료 기준 | 담당 |
|---|---|---|
| 개인 개발자 적합성 및 본인 확인 | 계정 등록 완료 증거 없음. 무료 개인 명의 조건을 유지하되 정책 10.14상 직업/사업 관련 배포와 게시자 표시를 확인해야 함. **Finance 제외만으로 승인 보장 불가**. 필요한 경우 Partner Center 지원에 앱 용도/Instructor 범위를 사실대로 설명해 판단. 회사 계정이 필요하다는 답변이면 개인 조건을 임의 변경하지 않음 | 사용자 |
| 개발자 계정·앱 이름 예약 | 기존 Microsoft 계정 유무 확인 후 무료 onboarding, 신원 확인/약관 수락, 이름 예약. 이미 등록됐다면 재생성하지 않음. 사용자가 직접 로그인·신원 확인 | 사용자 |
| 실제 Product Identity | Partner Center Product identity의 Package/Identity/Name·Publisher·PublisherDisplayName 및 예약 DisplayName을 확보. placeholder를 실제값으로 대체하고 AUMID/활성화·알림 참조 정합성 확인. 비밀키나 계정 비밀번호는 필요 없음 | 사용자 제공 → Codex |
| 최종 제출 패키지 | 위 신원이 확정되면 기존 Store 경로로 **실제 신원의 제출본 1개** 준비. 지금은 만들지 않음. x64/한국어 등 실제 지원 범위, Release 구성, 의존성·최소 OS, 4자리 버전 및 Store 규칙에 맞는 값 확정. 현재 2.0.16.0을 근거 없이 변경하지 않음. 최종 파일/Source/hash와 Partner Center upload validation 결과 기록 | Codex, 별도 실행 승인 후 |
| 제한 capability 설명 | 현재 runFullTrust에 대한 아래 사유를 제출 필드에 기입. 불필요한 allowElevation/broadFileSystemAccess/가상화 예외를 추가하지 않음. Microsoft 심사 승인을 자체 판단으로 대체하지 않음 | Codex 초안 → 사용자 승인 |
| 소개·가격·시장·연령 | 아래 문구를 사용자 검토, 무료 가격, 출시 국가/지원 언어, Productivity 등 실제 category 선택, IARC 질문에 실제 문서/AI/온라인 기능 기준으로 답변. AI 결과 정확성/공식 기관 연계 오인 금지 | 사용자 |
| 제출용 스크린샷 최소 1장 | 기존 실제 Windows 이미지 재사용 우선. **Desktop PNG 최소 1366×768, 파일당 50MB 이하**. 기존 900×680/1280×800 이미지는 그대로 규격 충족 이미지가 아님. 인위적 확대/가짜 기능 합성 금지. 기존 최대화/1440×900 자료 중 현재 Store 화면·비개인정보·규격 확인된 이미지를 선택; 없을 때만 최종 패키지에서 Store 자료용 촬영. 기능 QA 전체 재실행 불필요 | Codex 선정 → 사용자 승인 |
| 로고 및 라이선스 | 기존 로고 원본은 있으나 QA placeholder의 축소 Assets만으로 listing 준비 완료라고 하지 않음. 실제 manifest 및 Partner Center 요구 asset 충족 확인. THIRD_PARTY_NOTICES.md/OCR/SheetJS 등 기존 고지 보존, Electron/Chromium와 실제 번들 의존성의 배포 의무 누락 여부 확인 | Codex |
| 개인정보처리방침 | 검토한 트리/보고서에서 **승인된 Store 전용 방침 및 공개 링크를 확인하지 못함**. 아래 초안을 실제 처리자/목적/보관·외부 전송/연락처와 대조·승인하고 공개 접근 가능하게 제공. Partner Center의 방침 텍스트 공급도 가능하나 Google 공개 OAuth에 필요한 정책 페이지는 별도 충족해야 함 | 사용자 확인 → Codex 정리 |
| Google 공개 이용 조건 | QA 실제 CRUD와 제품 설정 포함은 완료 근거 재사용. 기록상 External/Testing이었으므로 일반 사용자용 production 공개 상태·현재 scopes/calendarlist.readonly 및 calendar.events의 검증 필요성/승인 상태를 확인해야 함. 현재 콘솔에 접속하지 않았으며 변경하지 않음. QA 계정 성공을 일반 사용자 OAuth 허용으로 광고하지 않음 | 사용자/Google 콘솔 권한자 |
| BOGUNON 계정 이용·심사 접근 | 온라인 일정 실연동의 기존 근거 보존. 일반 계정의 이용 조건·개인정보 방침·심사자가 연결 없이 확인할 로컬 경로 및 연결 기능 설명을 확정. 심사 계정이 필요하면 승인된 별도 전달 필드로만 제공, 토큰/실학교 데이터 사용 금지. Workspace 운영 설치는 요구하지 않음 | 사용자 |
| 최종 제출·공개 승인 | 계정/신원/필수 listing/방침/패키지 입력 완료 후 사용자가 **제출과 공개 시점**을 승인. 가능한 수동 공개 보류 옵션으로 심사 통과와 공개를 분리. 지금 등록·예약·제출·공개를 실행하지 않음 | 사용자 |

### 무료 배포 및 개인 계정에 대한 현재 공식 기준

[개발자 계정 문서](https://learn.microsoft.com/en-us/windows/apps/publish/partner-center/open-a-developer-account?pivots=store-installer-msix)는 새 storedeveloper.microsoft.com 흐름의 무료 등록과 본인 확인을 설명한다. 개인 계정은 개인 명의 배포용이지만 [정책 10.14](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies)는 조직/사업/직업 관련 활동 등에 회사 계정을 요구한다. 단순 무료 가격이나 Finance 제거로 이 조건이 없어지지 않는다. 유료 플랜/인증서를 임의 구매하지 않는다.

[공식 준비 목록](https://learn.microsoft.com/en-us/windows/apps/publish/store-readiness-checklist)에 따라 **Store MSIX는 Microsoft가 서명하므로 유료 CA 인증서 구매가 필요 없다**. QA CER를 사용자에게 신뢰시키는 절차는 Store 출시 필수 단계가 아니다. [서명 선택지](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options)의 MSIX Store 경로와 GitHub NSIS/EXE 직접 배포를 혼동하지 않는다.

[제출 요건](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/create-app-submission)은 가격/시장, category, 연령 질문, 패키지, 최소 하나의 언어 설명·스크린샷 및 제한 capability 설명 등을 요구한다. 업로드 validation과 심사는 다르며 최종 승인까지 완료됐다고 하지 않는다.

### 현재 테스트 MSIX ↔ Store 제출본

| 구분 | 현재 QA 파일 | 실제 Store 제출본 |
|---|---|---|
| 신원 | BogunonDesk.StoreNoFinanceTrial / CN=BOGUNON-PRIVATE-QA | Partner Center가 부여한 정확한 값 |
| 서명 | unsigned 원본 또는 7일 QA 인증서 사본 | Store 심사/배포 서명 경로. 자체 QA 신뢰 등록 불필요 |
| 표시 | MSIX Trial/private QA, 내부 beta 안내 | 승인된 제품명·정확한 버전/지원 상태. Trial 문구·내부 베타 표현은 출시에 맞게 확정 |
| 데이터 컨테이너 | placeholder PFN 전용 | 실제 PFN 전용. **서로 같은 앱의 업데이트/자동 데이터 공유라고 간주하지 않음** |
| 업데이트 | NSIS 차단, 동일 버전 재설치 증거 | Store 관리 업데이트. 동일 신원/적절한 버전 증가 유지 |
| 제출 자산 | QA 아이콘/스크린샷 | 실제 지원 화면·규격 PNG·로고·정책·listing |
| 심사 | 클라우드 설치 성공 | 계정/신원/정책/capability/제출 검증·Microsoft 심사 |

## READY — 사용할 수 있는 출시 문구 초안

**제품명 후보:** BOGUNON DESK 2.0 (예약 가능 여부·실제 표시명은 Partner Center에서 확정)

**짧은 소개:** 보건교사의 일정과 문서 업무를 한곳에 정리하는 Windows 데스크톱 작업 공간.

**상세 소개 초안:**

BOGUNON DESK는 일정, 할 일, 메모와 업무 도구를 한곳에서 사용하는 Windows 데스크톱 앱입니다. 위젯과 Dock으로 자주 쓰는 작업에 접근하고, 공문작업실·품의 도우미·생기부 도우미·보건소식지 제작소·교육영상 Finder·개인 물품관리 도구를 함께 사용할 수 있습니다.

일정은 DESK 로컬, 연결된 BOGUNON 온라인 계정, Google Calendar 중 저장 대상을 구분해 관리합니다. 온라인 서비스는 해당 계정 연결과 네트워크가 필요합니다. Google 공개 연동 조건이 확정되기 전에는 일반 사용자 이용 가능으로 게시하지 않습니다.

Store 버전에는 MY FINANCE가 포함되지 않으며 기존 일반판의 자료를 자동으로 가져오지 않습니다. 일부 기능은 별도 계정·외부 서비스 또는 사용자 승인이 필요합니다. 학교 공동 Workspace의 운영 연결은 현재 제공되지 않습니다.

앱 제거·초기화·PC 교체 전 설정에서 지원 자료를 암호화 백업하고, 프로젝트와 외부 원본 파일은 별도로 안전하게 보관해 주세요. AI 제안은 사용자 검토를 돕는 참고 자료이며 중요한 날짜·문구·개인정보 포함 여부는 직접 확인해 주세요.

**핵심 기능 문구:**
- 위젯·Dock으로 정리하는 개인 업무 공간
- 저장 대상을 구분하는 일정·할 일·메모
- 문서·품의·보건소식지·영상·개인 물품 업무 도구
- 지원 자료의 암호화 백업 및 사용자 선택 복원

**심사용 runFullTrust 사유 초안:**

이 앱은 Electron 기반 packagedClassicApp/mediumIL 데스크톱 앱입니다. 기존 창·위젯·Dock·트레이와 사용자가 선택한 로컬 문서 처리, 포함된 native helper 및 OCR 실행, Main 소유 Windows 파일 선택과 Explorer 열기를 위해 runFullTrust를 사용합니다. Renderer에는 제한된 목적별 Preload API만 제공하며 일반 임의 실행/SQL API를 노출하지 않습니다. Finance는 Store 빌드에서 제외하고 GitHub NSIS 업데이트 실행도 차단했습니다. 관리자로 자동 승격하거나 학교 시스템에 자동 로그인하지 않습니다. 학교 공동 Workspace는 기본 비활성 상태입니다.

[capability 문서](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/app-capability-declarations)에 따른 실제 제한 권한 설명이며 Microsoft 승인 보장이 아니다.

### REQUIRED — 개인정보 방침 최종화에 사용할 본문 초안

이 초안은 법률 검토 또는 실제 처리 목록 확인을 대신하지 않는다. 아래 미확정 정보를 채우기 전 게시하지 않는다.

- 처리자: **사용자가 승인한 게시자 실명/표시명**, 문의처: **승인된 지원 이메일 또는 연락 경로**, 시행일: **게시일 확정 후 기입**.
- 앱은 사용자가 입력·선택한 일정, 할 일, 메모, 학교 설정, 개인 물품 및 문서 업무 자료를 기능 수행에 사용한다. 로컬 자료는 Store 전용 기기 프로필에 저장된다. 일반판 자료를 자동 수집/이전하지 않는다.
- 사용자가 BOGUNON/Google 계정을 연결하고 온라인 저장을 선택하면 해당 서비스에 인증 및 일정 요청이 전송된다. 다른 서비스로 자동 대체 저장하지 않는다. 연결 해제/계정 취소 방법과 서비스 측 자료 삭제 방법을 각각 안내한다.
- 외부 AI/영상 검색을 사용하는 경우 실제 선택 provider, 전송 데이터·목적·승인 화면 및 각 provider의 보관/국외 처리 정책을 **실제 활성 기능과 대조하여 명시**한다. 모든 자료가 로컬에서만 처리된다고 안내하지 않는다. 수집하지 않는 telemetry/광고 항목도 확인 없이 없음으로 단정하지 않는다.
- 인증 저장소는 기존 Windows DPAPI 기반 보호를 사용하며 앱 백업에 포함하지 않는다. 인증 정보와 사용자 업무 데이터의 보존·삭제·재로그인 조건을 구분한다.
- 암호화 백업은 사용자가 지정한 외부 파일이며 사용자 암호로 보호된다. 백업 파일은 사용자가 관리·삭제한다. 암호를 잃으면 복구할 수 없다.
- 앱 제거/초기화는 기기의 앱 자료를 삭제할 수 있다. 외부 백업/문서 및 온라인 서비스 자료까지 자동 삭제하는 기능으로 안내하지 않는다.
- 처리 항목별 보관기간, 위탁/제3자/국외 처리 해당 여부, 사용자 열람·정정·삭제·철회 접수와 응답 주체를 **게시자가 실제 운영 방식에 맞게 확정**한다. 실학생·교직원 자료를 지원 문의에 첨부하지 않도록 안내한다.

[Microsoft privacy/support 요건](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/support-info): 개인정보 접근/전송 앱은 적합한 방침이 필요하며 공개 URL 또는 제공된 방침 텍스트를 사용할 수 있다. 지원 연락처는 Desktop 제출의 일률적 필수 필드는 아니나 운영상 권장한다.

### REQUIRED — Google 공개 배포 확인 범위

현재 소스의 scopes는 calendar.calendarlist.readonly / calendar.events다. [Google OAuth 문서](https://developers.google.com/identity/protocols/oauth2)는 External/Testing의 refresh token이 일반적으로 7일 만료함을 명시한다. [민감 scope 검증](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)에 따라 적용되는 검증/예외와 공개 privacy 페이지·브랜드·지원 이메일 준비 상태를 기존 프로젝트에서 확인한다. 새 프로젝트/클라이언트/계정을 요구하지 않으며 설정을 이번에 변경하지 않았다. 일반 공개 Google 연동을 출시 설명에 포함하려면 이 조건의 충족이 필요하다.

## READY — 사용자에게 안내할 데이터 정책

> 앱을 제거하면 이 기기에 저장된 데이터가 삭제될 수 있습니다. 제거하거나 PC를 교체하기 전에 백업 파일을 안전한 위치에 저장해 주세요.

- 백업 지원 10문서: 로컬 일정·할 일·빠른 메모·기존 layout 설정·Purchase 설정·개인 Inventory·Finder V1/V2·학교 프로필·학교 주소.
- 제외: Finance, 인증 토큰/DPAPI Vault/Google OAuth 설정, 기기별 자격증명/업무 폴더 경로, 도장, 임시 원고, 보건소식지 프로젝트·자산 및 외부 원본, 온라인 공동 DB/Google 캐시. **전체 앱 데이터 백업이 아니다.**
- .bogbackup은 암호화되며 사용자 선택 항목 하나씩 교체 복원한다. 현재 외부 NTFS 목적지 검증 완료, hardlink 미지원 매체(exFAT 등)를 보장하지 않음. 암호 분실 복구 없음.
- 같은 실제 Package Identity의 정상 업데이트는 앱 데이터 유지가 기본 설계이지만 **제품의 다른 버전 쌍 업데이트 실험은 미실행**이다. 업데이트 전에도 중요 자료는 백업한다.
- 완전 제거/Reset 후 자동 복원은 제공하지 않는다. 백업 파일 없이 복구 가능하다고 홍보하지 않는다.
- QA placeholder→실제 Store 신원은 컨테이너가 달라질 수 있으므로 자동 이전/인플레이스 업그레이드로 보장하지 않는다. 사용자가 지원 백업을 명시적으로 가져오고 인증은 다시 연결한다.
- 일반판 Finance와 기존 자료는 일반판에 남는다. 공동 Workspace Gate 개방/운영 DB 이전은 출시 조건으로 묶지 않는다.

## OPTIONAL — 출시 후 진행 가능

| 항목 | 출시 준비와의 구분 |
|---|---|
| 학교 PC 추가 설치·RAM 재측정·QA CER 신뢰 | 환경 제약으로 종료. 출시를 위해 재개하지 않음 |
| 다른 PC·다중 모니터·OS DPI125/150 전체 탐색 | 기존 미검증 사실 유지. 구체적 사용자 결함이 생기면 해당 영향만 대응 |
| 가상의 이전 버전 제작·추가 전체 QA | 첫 출시 조건이 아님. **첫 실제 업데이트를 배포하기 전**에는 실제 같은 신원 버전 쌍과 데이터 보존 확인 필요 |
| WACK 사전 실행 | Microsoft 권장 진단 도구지만 이 준비 단계에서 별도 신규 게이트/반복 run으로 만들지 않음. 심사/최종 패키지 validation이 요구하는 오류는 해당 범위만 해결 |
| 4장 이상 Store 스크린샷·영상·홍보 이미지 | 최소 필수 이미지 외 추가 마케팅 자산. existing 실제 화면 우선 사용 |
| 전용 지원 웹사이트 | Desktop Store 필드상 선택. **지원 이메일/접수 경로 확정**은 권장하며 개인정보 문의 대응 주체는 방침에 반드시 확정 |
| ARM64 native 패키지·자동 시작 확장·공동 Workspace 운영 공개 | 현재 x64 범위의 출시에 필수 기능 아님. 기존 에뮬레이션 증거를 native ARM64 지원으로 쓰지 않음 |

## REQUIRED — 가장 짧은 출시 순서

1. **사용자:** 개인 명의 적합성·계정 확인/본인인증 → 앱 이름 예약 → 비밀이 아닌 Product identity 값 제공. 동시에 게시자명·개인정보/지원 연락처·무료 가격/시장·소개 문구 확정.
2. **Codex:** 그 실제 신원으로 제출 패키지와 최소 Store PNG/로고·개인정보 문구를 준비. 기존 성공 증거 재사용, 변경 영향 및 Partner Center가 요구하는 패키지 오류만 처리. 현재는 재빌드하지 않음.
3. **사용자:** 실제 제출과 공개 시점 승인 → Microsoft 심사/필요한 Google 공개 OAuth 조건 충족 후 출시. 사용자 승인 없이 제출하지 않음.

12월 18일을 목표로 한다면 계정/신원·Google 공개 조건·개인정보 준비를 먼저 확정하는 것이 중요하다. Microsoft/Google 외부 심사 시간을 확정할 수 없으므로 출시일을 보장하지 않는다. 추가 학교 PC QA는 이 일정의 선행 조건이 아니다.

문서만 동일 기능 브랜치에 forward-only commit/push한다. 로컬 checkout이 없는 GitHub 연결 작업이므로 로컬 clean/0-0 명령을 실행했다고 주장하지 않는다.
