# MSIX-STORE-FEASIBILITY-01

검토일: 2026-12-03 KST. 목표일: 2026-12-18.
판정: **기술적 전환 가능(CONDITIONAL), Windows 시험 패키징 PASS, 개인 계정 적합성 미확정, 정식 출시 HOLD.**

## 1. 실제 수행·Git 기준

- 원격 업무 폴더 HEAD를 `ade42c42e0b87413444a86f2c111af80c44c3acf`로 확인했다.
- 여기서 별도 `feature/msix-store-feasibility-01` 브랜치를 생성했다. 기존 업무 폴더·integration·main은 변경하지 않는다.
- 시험 controller: `00ca99bdbf56bce7ffa65738fbb54c898c47b2a2`.
- 실제 재사용 제품 Source: `0d3082963fa3914cfc605220a832f189cab0fbf4`. ade42c4는 QA 문서가 누적된 HEAD이며 기존 실행본의 내장 Source와 다르다.
- 신규 Windows [Actions 47045567431](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47045567431): completed / success.
- 기존 NSIS·Portable 빌드·테스트·Google/BOGUNON 실연동은 반복하지 않았다. 기존 [후보 보고서](WORK-FOLDER-RELEASE-CANDIDATE-01.md), [현장 보고서](WORK-FOLDER-LIVE-QA-02.md), 원본 Artifact15686946345를 그대로 보존한다.
- 학교 PC 명령 실행을 요청하지 않았다. Windows packaging은 GitHub windows-2022 runner에서 실행했다. Store 계정 등록·이름 예약·제출·공개 배포·운영 설정 변경은 하지 않았다.

## 2. 무료 개인 배포 조건 — Store MSIX와 EXE 경로는 다르다

공식 [개인 개발자 등록](https://learn.microsoft.com/en-us/windows/apps/publish/whats-new-individual-developer)에 따르면 새 storedeveloper.microsoft.com 등록 흐름에서 개인 등록비가 면제된다. 기존의 직접 Partner Center/Visual Studio 경로는 구형 유료 흐름을 표시할 수 있으므로 유료 가입을 임의 진행하지 않는다. 본인 신원 확인과 개발자 약관 수락은 사용자 작업이며 이번에 수행하지 않았다.

[Store 시작 문서](https://learn.microsoft.com/en-us/windows/apps/publish/get-started)와 [서명 선택지](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/code-signing-options)에 따르면 **Store MSIX는 유료 CA 인증서 구매 없이 제출할 수 있고, 심사 통과 뒤 Microsoft가 패키지에 서명한다.** 무료 서명·호스팅·업데이트는 Store 경로의 혜택이다. MSIX 파일을 GitHub에서 직접 일반 배포하는 것까지 무인증서로 허용하는 뜻은 아니다. 자체서명·로컬 신뢰 루트 추가를 정식 배포 대안으로 삼지 않는다.

[배포 방식 비교](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/choose-distribution-path): 기존 NSIS/EXE URL 제출 경로는 별도 서명 요건이 있어 이 사용자의 인증서 무구매 조건에 맞는 우회책이 아니다. 기존 GitHub 후보는 비공개 QA 증거로 보존한다. 앱을 무료 가격으로 제공하는 선택과 등록/서명 비용은 별개다. GitHub 또는 외부 API 사용료까지 면제된다는 주장은 하지 않는다. 이번에는 기존 공개 저장소 Windows runner와 기존 Secret만 사용했고 유료 서비스·계정·인증서는 생성하지 않았다.

### 개인 계정의 실제 제약

[현행 Store 정책7.20](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies)의10.14/10.8.3은 개인 개발자 일반 허용과 별도로 직업·사업 활동, 금융계좌 정보 요구, 게시자가 사업체로 보이는 경우를 구분한다. 따라서 개인 명의가 BOGUNON 전체 기능에 무조건 적합하다고 확정할 수 없다.

소스 확인:
- MY FINANCE는 수입·세금 참고·증권계좌 별칭·보유종목·자산을 로컬에서 기록한다. 확인한 InvestmentAccount는 id/name/market/currency이고 은행 로그인·실계좌번호 필수 필드를 확인하지 못했다.
- 이것만으로 전체 Instructor/Finance 화면·자유입력·파일 가져오기를 모두 무해하다고 입증한 것은 아니다.
- 금융 기능 명칭만으로 개인 계정 불가라고 단정하지도 않는다. 실제 필수 입력과 주기능, 게시자 표시·직업적 제공 여부에 대한 적합성 판단이 선행돼야 한다.
- 기능을 숨기거나 삭제해 심사를 피하지 않는다. 회사 계정이 요구되면 사용자의 **개인 명의 조건을 그대로 충족하는 전환은 HOLD**이며 별도 판단이 필요하다.
- runFullTrust는 데스크톱 기능에 필요한 제한 capability다. [capability 문서](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/app-capability-declarations)에 따른 사용 사유/심사 준비가 필요하다. 개인 계정이면 자동 거부 또는 자동 승인이라는 주장은 하지 않는다.

## 3. 최소 MSIX 시험 패키징 — 실제 결과

기존 Electron 소스/배포 설정을 바꾸지 않고, 고정 Portable의 내부 unpacked 앱을 MSIX에 넣어 수용 가능성을 확인했다. 전체 제품 재컴파일이나 포맷 변환기의 다운로드 설치를 하지 않았다.

추가 파일:
- `.github/workflows/msix-store-feasibility-01.yml`: 이 실험 브랜치의 지원 파일 변경에만 반응하는 전용 Windows 시험. 기존 workflow/NSIS 경로는 변경하지 않음.
- `scripts/qa/msix-store-trial.ps1`: 승인 암호화 Artifact → 고정 envelope/cipher/Portable 해시 → 기존2-pass 복호화 → payload 추출 → MakeAppx pack/unpack → 전 파일 해시 비교 → 암호화 보존.
- `scripts/qa/msix-store-inspect.mjs`: pinned @electron/asar4.0.1을 이용해 build-meta, product OAuth 존재와 QA OAuth 부재 확인. 설정값은 출력하지 않음.
- 이 보고서. 제품 코드·builder.json·package-lock·Main/Preload/IPC·저장 구조는 변경하지 않음.

| 검사 | 실제 Windows 결과 |
| --- | --- |
| 원본 Portable 승인 해시 | PASS — 1E98121F93670DE4806DD29B05DC76C74E82DB32F834B8E980E7DDE8EDD7EC0B |
| 내장 build-meta | PASS — Source0d308296…, dirty=false |
| 제품용 OAuth 설정 포함/QA 설정 제외 | PASS — 값 비공개, 실제 로그인 아님 |
| MakeAppx pack 기본 semantic validation | PASS — /nv 우회 없음 |
| MakeAppx unpack 및 앱 파일 전수 해시 비교 | PASS — 281개, 파일 수 일치, 바이트 동일 |
| native CLI5 및 OCR | 포함·바이트 보존 PASS. MSIX로 설치한 뒤 CLI 실행은 NOT RUN |
| 시험 패키지 | 267053449bytes, unsigned |
| MSIX SHA-256 | B07BE94161E4504714986DB3E13B8428556ADCFE8D8A2F9846B12C6379F8E0ED |
| Windows SDK MakeAppx | 10.0.26100.9457 |
| 암호화 | 기존 BOGC01 AES-256-GCM seal/roundtrip PASS |
| 임시 파일 | 본 run 전용 private 디렉터리를 finally에서 제거. 단계 성공으로 정리 조건 확인. 앱 자체 미실행 |
| 설치·GUI·OAuth·DPAPI·WACK·Store 심사 | NOT RUN |

Manifest는 **가짜 제출 신원인 private QA placeholder**다. 실제 시험 Identity `BogunonDesk.MsixTrial`, Publisher=`CN=BOGUNON-PRIVATE-QA`, Version2.0.16.0, x64, Windows.Desktop MinVersion10.0.19041.0, packagedClassicApp/mediumIL, runFullTrust를 사용했다. 이 신원은 Store 예약 신원이나 사용자 게시자 인증이 아니다. 지원 OS 하한을 정식 변경한 것도 아니다. 로고는 기존 아이콘으로 시험 크기만 생성했다.

**서명·설치·WACK·Store 적합성은 MakeAppx 성공의 검증 범위 밖이다.** 기존 GitHub NSIS 업데이터가 그대로 들어 있으므로 이 바이트 동일 시험본을 Store 제출본으로 사용하면 안 된다. MSIX를 만들 수 있다는 결과만 확보했다. unsigned 설치 허용 플래그, self-signed 인증서, Developer Mode, 신뢰 저장소/OS 정책 변경은 수행하지 않았다.

### 증거·보존

[암호화 Artifact15690378162](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47045567431/artifacts/15690378162)
- archive267137440bytes; SHA-256 `8c3b764d28fcb156da657bee978aa7b8027e7b8bc6d60bb7daf4e1e707e7ca0c`
- 만료2027-01-02 14:52:11 KST(2027-01-02T05:52:11Z)
- msix-trial.bogc, ENCRYPTED-SHA256SUMS.txt, SOURCE-INSPECTION.json, MSIX-RESULT.json, CLEANUP.json, 시험 manifest만 보존.
- 평문 MSIX/EXE, OAuth값, 사용자 프로필, 토큰, DPAPI Vault는 업로드하지 않음.
- 로그 검사에서 raw private-key header/Google 사용자 토큰 패턴 미검출. 이는 모든 비밀의 부재에 대한 수학적 증명은 아니며, 소스의 값 비출력·export allowlist와 함께 확인했다.
- 첫 Windows 시도에서 성공. 제품 수정이나 재시도 없음.

## 4. 기능별 보존 가능성·실제 남은 검증

다음은 **소스/플랫폼 계약 검토**이며 설치 후 PASS가 아니다. [Microsoft의 packaged desktop 설명](https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-behind-the-scenes)상 full-trust Win32 앱은 UWP AppContainer와 다르다. Electron renderer의 sandbox 보안도 제거하지 않는다.

| 기능 | 현재 소스와 전환 판단 | 남은 작업 |
| --- | --- | --- |
| 바탕화면 위젯·Dock | BrowserWindow의 투명/frame=false/skipTaskbar 창 기반. UWP로 다시 만들 필요 없음. Native WorkerW는 제외 그대로 | 설치된 MSIX에서 다중 창·포커스·클릭 통과·표시 순서·geometry 복원·작은 창 확인 |
| 트레이 | Electron Tray/Menu 및 실제 종료 이벤트 재사용 가능 | MSIX 활성화·동일 인스턴스·hide/show·종료·잔여 프로세스 검증 |
| Explorer/업무 폴더 | Main-owned dialog/openPath/등록 ID·경로 검증 유지 가능. 일반 Windows 위젯 앱을 AppContainer로 오인해 broadFileSystemAccess 권한 추가할 필요 없음 | 같은 Windows 사용자로 실제 picker/Explorer, 권한 거부와 등록 보존 확인 |
| CLI5/OCR | resources 상대 경로와 파일을 그대로 포함한 시험 성공 | WindowsApps 읽기 전용 경로에서 자식 프로세스·WASM·worker 실행, TEMP 쓰기·보안제품/학교 WDAC 정책 확인 |
| DPAPI/Finance | safeStorage·native DPAPI 사용 구조 유지 가능 | 동일 사용자/PC의 실제 암호화·복호화, 새 userData 경로·Finance 백업 복원 확인. 다른 PC·사용자·계정으로 토큰을 이동하지 않음 |
| Google OAuth | 기본 브라우저·PKCE/state/nonce·loopback 흐름 재사용. MSIX라고 Web OAuth 클라이언트로 바꾸지 않음 | 설치된 full-trust 앱의 loopback 수신·재로그인/복원. 방화벽·AppContainer 예외를 무작정 추가하지 않음 |
| BOGUNON 계정·온라인 일정 | Main의 기존 Supabase SDK, HTTPS, AccountLoopback, Vault와 서비스 재사용 가능. 포장 변경이 서버 UUID/일정 API를 바꾸지 않음 | package 프로필 격리 및 callback·logout·세션 복원만 영향 검증. 운영 DB/Auth 변경 불필요·미수행 |
| 로컬 데이터 | 기존 스키마/원자적 저장/Task/Event·Finance·공동 데이터 분리 유지 가능 | appData/userData/sessionData의 실제 해석과 가상화 경로 확인 필요 |
| 자동 시작 | 현재 createWindowsStartup은 일반 get/setLoginItemSettings와 exe 절대경로 기반 | MSIX startupTask manifest 및 사용자 제어와 맞추거나 Store 채널에서 지원 상태를 정확히 표시. 버전 포함 WindowsApps 경로를 레지스트리에 계속 박는 방식은 부적합 |
| 알림·앱 ID | 기존 app.setAppUserModelId 고정값 사용 | Store PackageFamilyName/ApplicationId로 정해지는 AUMID, 알림/핀·활성화와 정합성 검증 |
| 업데이트 | 현재 packaged win32이고 Portable env가 없으면 GitHub NSIS updater 활성화. MSIX 전용 분기가 없음 | **필수 변경:** Store 채널은 기존 NSIS 다운로드/실행을 차단하고 Store 업데이트 사용. 기존 비Store Ed25519 계약은 유지 |
| 재설치 보존 | NSIS deleteAppDataOnUninstall=false는 MSIX에 적용되지 않음 | 업데이트/Repair/Reset/제거·재설치를 분리 검증. 재설치 후 데이터 자동복원 보장 금지 |

Windows 전체 기능을 허용하기 위해 무제한 elevation/새 시스템 서비스/WorkerW를 추가할 계획은 없다. 고정 패키지 설치 디렉터리는 읽기 전용이므로 실행 파일 옆에 데이터나 업데이트를 쓰면 안 된다.

## 5. 필수 제품 변경안 — 이번에는 미적용

1. **Store 채널과 신원:** 사용자 승인·이름 예약 뒤 Partner Center의 Name/Publisher/PublisherDisplayName을 정확히 사용. 4요소 패키지 버전과 내부 beta 버전을 매핑하고 안정적인 PackageFamilyName을 유지. 시험 publisher를 실배포에 사용하지 않음.
2. **업데이트 분리:** immutable 빌드 채널과 런타임 패키지 신원을 함께 확인. [Electron process.windowsStore](https://www.electronjs.org/docs/latest/api/process)는 모든 MSIX를 나타낼 수 있어 실제 Store 게시 여부와 같지 않다. 기존 custom UpdateService의 활성화/다운로드/설치 IPC를 Store에서 차단하고 Store 라이브러리나 명시적 Store 이동을 사용한다. [StoreContext 공식 계약](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/package-updates-from-store)을 이용한 앱 내 업데이트 UI는 선택 구현이며 자동으로 Node에서 호출되는 기능은 아니다. NSIS 업데이트를 Store 패키지에 실행하지 않는다.
3. **데이터 수명주기·이전:** 기존 사용자에게 변경 경로를 알리고 읽기 전용 사전검사·백업·명시적 이전·rollback을 설계. 사용자 데이터 자동 탐색/복사/삭제는 이번 승인 범위에서 하지 않는다. 신원이 다른 두 앱이 같은 원본을 동시에 쓰지 않도록 한다.
4. **startup/AUMID:** 필요한 manifest 확장·사용자 동의 및 알림 정합성. 자동 시작 기본 활성화 금지.
5. **실제 패키지 영향 QA:** 격리 Windows 사용자와 합성 데이터로 신규 MSIX 설치·재실행·정상 업데이트·Repair·제거/재설치·복원, Dock/트레이·Explorer·CLI/OCR·DPAPI·loopback을 집중 검증. 이전 Portable GUI PASS를 MSIX PASS로 승계하지 않음.
6. **제출 자료:** 앱 아이콘/타일·스크린샷·지원 연락처·개인정보처리방침·capability 사유·테스트 방법·등급·서드파티 라이선스. Workspace CLOSED는 유지하고 미개통 기능을 사용 가능으로 광고하지 않음.

## 6. 데이터 이전·제거 위험

[런타임 설명](https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-behind-the-scenes)과 [유연한 가상화](https://learn.microsoft.com/en-us/windows/msix/desktop/flexible-virtualization)를 함께 봐야 한다. full-trust라는 이유만으로 기존 AppData가 그대로 공유되거나, 모든 데이터가 자동 제거된다고 단정할 수 없다. 대상 OS·manifest·가상화 여부·기존 파일 존재에 따라 실경로를 검증한다. Electron getPath가 돌려주는 문자열과 OS의 실제 저장 위치를 모두 기록한다.

- 버전 업데이트와 Repair는 보존 가능한 흐름이지만, [Reset은 앱 데이터를 삭제](https://learn.microsoft.com/en-us/windows/msix/desktop/managing-your-msix-reset-and-repair)한다. 제거 후 재설치를 업데이트처럼 취급하지 않는다.
- 새 PackageFamilyName, Windows 사용자·PC 변경은 다른 프로필/암호화 맥락이다. DPAPI 데이터는 보통 [동일 사용자·컴퓨터](https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata)에 종속된다.
- Finance DB와 암호화 키 파일은 쌍으로 검증해야 한다. 키만/DB만 이동하거나 복호화 실패를 초기화로 덮지 않는다. OAuth는 필요하면 재인증하되 원래 Vault를 훼손하지 않는다.
- 위젯 geometry·업무 폴더·메모·캘린더 캐시·백업은 새 경로에서 사라진 것처럼 보일 수 있다. 원본을 새 빈 파일로 덮어쓰지 않는다.
- 외부 파일·사용자 선택 폴더는 패키지 캐시와 별개다. 등록 해제/앱 제거로 실제 업무 폴더를 삭제하지 않는다.
- unvirtualizedResources/특정 제외 폴더는 지속성 방안 중 하나지만 제한 capability/Windows 버전·개인정보 영향이 있다. 승인 없이 추가하지 않았고 데이터 보존을 위해 전체 가상화를 무작정 끄지 않는다.
- 백업/export→명시적 import 방식과 선택적인 승인 경로 공유를 비교한 후 결정해야 한다. 동시 실행·revision 충돌도 포함한 격리 리허설이 필요하다.

## 7. Google·BOGUNON 서비스의 별도 출시 조건

기존 인증/실서버 PASS는 보존한다. MSIX를 위해 OAuth 클라이언트·계정·테스트 캘린더·프로젝트를 다시 만들 필요가 없다는 소스 검토 결과이지 새 설치본 실연동 PASS는 아니다.

[Google Desktop OAuth](https://developers.google.com/identity/protocols/oauth2/native-app)와 [민감 scope 공개 검증](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification)은 Store 심사와 별도다. 과거 External/Testing 성공만으로 불특정 일반 사용자 공개 요건이 완료됐다고 판단하지 않는다. 현재 실제 게시/검증 상태는 조회하거나 변경하지 않았다.

BOGUNON 연결은 Supabase 스킬의 공개 클라이언트/서버 키 분리 원칙과 현재 changelog를 대조했고, 이 packaging 작업에서 SDK·JWT/RLS·Auth 정책을 수정할 이유가 없었다. 운영 프로젝트 접속·SQL·계정 사용·권한 변경을 전혀 수행하지 않았다.

## 8. 실제 남은 작업과 12월18일 가능성

오늘12월3일 기준15일이 남는다. **기술적으로 가능한 목표이지만 확정 약속은 불가**하다. 무료 인증서 문제가 사라져도 계정·개인 배포 적합성·데이터 수명주기·심사가 남는다.

권장 순서(예상 작업 구간이며 보장 일정 아님):
- 12월4~7일: 개인 계정 적합성 판단, Store 채널 업데이트 차단/안내·신원/데이터 정책 최소 구현. 사용자 승인 후에만 개인 등록·이름 예약/신원 공급.
- 12월8~10일: 실제 패키지 설치·핵심 Windows 영향·합성 이전/복원·업데이트 검증과 WACK.
- 12월11일 이전을 목표로: 별도 제출 승인·신원·정책자료가 준비됐을 때만 제출 판단. 이번 작업은 제출하지 않음.
- [Microsoft의 안내](https://learn.microsoft.com/en-us/windows/apps/publish/get-started)는 일반 심사에 최대3영업일을 안내하지만 추가 검토/반려·계정 확인·capability/Google 검증에 더 걸릴 수 있어 12월18일을 보증하지 않는다.

개인 계정 부적합 판정, 계정/서명 신원 미확보, Reset/재설치 복구 실패, Store 업데이트 분리 미완료, 실제 MSIX GUI 미검증 중 하나라도 남으면 정식 출시 HOLD. 기존 NSIS/Portable을 대신 무서명 공개하지 않는다.

## 9. 최종 범주

- **CLOUD DONE:** 공식 문서·현재 소스 검토, 별도 브랜치, Windows 실제 MakeAppx 시험 PASS, 281개 payload 무변경 검증, 암호화 증거 보존, 이 보고서 commit/push.
- **LOCAL QA REQUIRED:** 기존 학교 PC 사용자/DPAPI 원본에서의 이전 호환성 최종 확인과 육안 점검. 클라우드 격리 VM에서 선행 가능한 MSIX 설치/GUI/합성 보존 시험은 향후 승인된 후보에서 클라우드가 직접 수행하며 사용자에게 PowerShell을 맡기지 않는다.
- **BLOCKED:** 개인 계정 적합성 최종 판단·승인된 Store 신원·Store 제출 권한, Store용 updater/수명주기 변경 및 실제 설치 QA 미완료. Store 계정·운영 설정·제출은 이번에 실행하지 않았다.

원격 보존은 본 기능 브랜치의 forward-only 업데이트로 한정한다. checkout을 사용하지 않아 학교 PC worktree clean 또는 로컬/원격0/0을 주장하지 않는다. 최종 diff가 지원 파일과 문서뿐이고 기존 업무 폴더 브랜치가 ade42c4 그대로인지 재확인한다.
