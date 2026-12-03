# MSIX-STORE-NO-FINANCE-01

검토/검증일: 2026-12-03 KST. 기준: [Issue #34](https://github.com/school-health-hub/BOGUNON_DESK/issues/34).
**Store 전용 코드·Windows 빌드·격리 unpacked 실행·MSIX 패키징 PASS. 정식 제출/배포는 HOLD.**

## 기준과 원격 보존

- 시작 브랜치: feature/msix-store-feasibility-01
- 시작 HEAD: 54ad49451980fe3eb43c0c5e5da29f78abf66c6a
- 개발 브랜치: feature/msix-store-no-finance-01
- 최종 제품 및 Windows controller Source: **19816a6f13ff3e0659b0ce8f301ee0f93a5ce522**
- [Windows Actions47050056422](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47050056422) completed/success.
- 이 보고서를 추가한 후의 브랜치 HEAD와 실행본 Source는 구분한다. 보고서만 추가하여 제품 파일을 다시 변경하지 않는다.
- 이전 NSIS/Portable Source0d3082963fa3914cfc605220a832f189cab0fbf4 및 [후보/현장 QA](WORK-FOLDER-LIVE-QA-02.md), [이전 MSIX 실험](MSIX-STORE-FEASIBILITY-01.md)과 모든 원본 Artifact를 보존한다.
- 기존 feasibility/업무 폴더/integration/main에 병합하지 않았다. 학교 PC 작업·PowerShell 실행을 사용자에게 요청하지 않았다.

## 1. 구현 구조 — 메뉴만 숨기지 않는다

### 빌드 채널

`BOGUNON_DISTRIBUTION=store`는 **빌드 시에만** 읽는다. 런타임 환경변수로 Finance를 다시 켜는 기능은 없다.
- `electron-p0/distribution.ts`: 표준 기본값은 Finance 지원/기존 프로필. Store는 별도 프로필 및 동작 제한.
- Vite define으로 Renderer의 채널을 고정한다. Store에서는 FinanceHost 대신 기능 없는 작은 제외 스텁만 해석하도록 하고, 실제 Finance 소스가 dependency graph에 들어오면 빌드를 차단한다.
- `store-specialize.mjs`는 생성된 Main/Preload의 Store 조건부 분기를 AST로 확정한다. Store Finance import/bridge가 제거된 뒤 생성 Finance 모듈과 protocol JS를 제거한다.
- `distribution.json`에도 channel/finance/updates/profileSuffix/automaticMigration을 기록한다. 표준 빌드를 다시 수행할 때는 standard metadata를 먼저 새로 작성하여 이전 Store 설정이 남지 않게 했다.
- 원본 소스·사용자 데이터를 삭제하는 pruning이 아니다. 처리 대상은 새 build/electron-p0-app 산출물뿐이다.

### Finance 경계

| 경계 | Store 처리 |
| --- | --- |
| 업무 도구 메뉴·검색 | Finance 정의 자체를 제외. 개발용 도구 표시 옵션도 Finance를 복구하지 않음 |
| P0App 직접 도구 진입 | 배포 동작 검사로 finance 거부. Finance UI 렌더 조건도 차단 |
| 명령 팔레트·Dock | 기존 명령/desktop/Dock 허용 ID에는 Finance가 없음을 확인. 일반 native action adapter도 임의 Finance 실행을 제공하지 않음 |
| Main | 기존 Finance 등록 블록을 finance-feature.ts로 옮겨 표준에서만 로딩. Store 출력에서는 import와 실제 서비스/worker 등록 코드 제거 |
| Preload | electronWork.finance 속성 없음. Renderer에 generic invoke/SQL/경로 API를 새로 열지 않음 |
| 직접 추측 IPC | 실제 Windows Main의 p2:finance:* 등록 핸들러가 0개임을 확인 |
| ASAR | finance-feature/ipc/process 및 Finance protocol 출력 제거. FinanceHost·src/my-finance 기능 소스 미포함. 제외용 null 스텁/일반 Shell의 공통 표현은 기능 구현이 아님 |
| native 자원 | Store는 my-finance-cli 자체를 제외하여 **CLI4 + OCR**. 표준은 기존 **CLI5 + OCR** 유지 |

### 표준 NSIS/Portable 보호

- FinanceProcess/FinanceService·DB/codec·SQLCipher·DPAPI·백업 포맷·수입/정산/출력 구현 파일은 바꾸지 않았다.
- finance-feature.ts에는 기존 Main의 Finance 생성·picker·confirm·handler·close 등록 블록을 같은 경로/계약으로 이동했다. 표준에서 이를 로딩한다.
- 기본 builder.json의 native Finance extraResources와 기존 beforePack은 유지한다. 공통 runtime import가 필요해 distribution.js/json 파일 선택만 추가했다.
- 표준 Finance Preload의 12개 작업 및 입력/복구 보호 테스트를 재실행했다.
- 기존 Finance DB·키·백업·QA 프로필을 읽기/복사/이전/삭제/초기화하지 않았다. 표준 새 NSIS/Portable 빌드 전체를 반복하지 않았다.

## 2. 기존 NSIS 업데이트 차단

Store에서 다음을 모두 적용했다.
1. 기존 GitHub feed를 읽지 않고 UpdateService는 enabled=false로 생성.
2. Renderer/Preload의 check/download/install/cancel은 거부하며 실제 invoke를 하지 않음. status만 Store 안내를 조회.
3. Main의 check/download/install 및 확인/릴리스 상세 IPC에도 채널 검사를 적용. Preload 우회 시에도 기존 설치 경로로 진행하지 못함.
4. 트레이의 기존 업데이트 확인 진입을 제외. 별도 Store 프로필이므로 표준 업데이트 다운로드 캐시도 자동 재사용하지 않음.
5. 패키지 update-config.json은 enabled=false/channel=store. 표준 빌드의 GitHub/Ed25519/NSIS 업데이트 구현·설정은 유지.
6. 앱 정보에 Microsoft Store 업데이트 안내를 표시. Store identity가 아직 없으므로 StoreContext 앱 내 설치 API나 임의의 제품 링크는 추가하지 않았다. 게시 후 Store 관리 업데이트를 사용하는 설계다.

이는 Store 업데이트가 이미 설치·실행 검증됐다는 뜻이 아니다. 현재는 기존 NSIS updater 차단과 올바른 상태 안내를 구현/검증했다.

## 3. 데이터 저장·제거·복원 정책

### 구현한 격리

- 표준 logical userData: 기존 `BOGUNON-DESK-ELECTRON-P0` 유지.
- Store logical userData: `BOGUNON-DESK-ELECTRON-P0-STORE`로 분리.
- Store sessionData는 별도 userData/chromium. 기존 Task/Event·Memo·Inventory·계정/Vault 스키마와 원자적 저장 계약은 그대로 재사용한다.
- 명시적 QA 실행 시 기존 QA root 밑 store-channel 하위로 분리. 테스트의 Windows 기본 APPDATA/LOCALAPPDATA/TEMP도 새 runner 전용 위치로 지정하고 실제 userData가 Store QA 하위임을 실행 중 확인했다.
- 정상 실행에서 물리적 AppData 경로는 MSIX 등록/Windows 가상화의 영향을 받는다. logical profile 이름만으로 실제 설치 경로·제거 동작이 검증됐다고 판단하지 않는다.
- 표준 프로필 검색·자동 migration·Vault 복사·Finance 백업 가져오기는 제공하지 않는다. Store 최초 실행은 새 저장소이며 계정 재인증이 필요할 수 있다.
- 앱 정보에 별도 저장소, 자동 이전 없음, 제거/초기화 시 자료 삭제 가능성과 별도 보관 필요를 알린다.
- Store 자동 시작은 기존 절대 EXE 경로 기반 등록을 실행하지 않도록 비활성화했다. 설정에도 미지원 안내를 표시한다. 실제 Store identity/startupTask 확정은 후속 작업이다.

### 제거·업데이트를 구분

[Microsoft의 런타임 설명](https://learn.microsoft.com/en-us/windows/msix/desktop/desktop-to-uwp-behind-the-scenes)과 [Reset/Repair 문서](https://learn.microsoft.com/en-us/windows/msix/desktop/managing-your-msix-reset-and-repair)를 기준으로:
- 같은 신원의 정상 업데이트/Repair와 Reset/제거 후 재설치는 다르다. Reset은 앱 상태를 삭제하므로 복원 보장으로 광고하지 않는다.
- NSIS의 deleteAppDataOnUninstall=false가 MSIX에 승계되지 않는다.
- Store 소유 데이터는 제거 시 삭제될 수 있다. 별도 사용자 파일/등록된 실제 업무 폴더는 보존 대상으로 하며 앱의 등록 해제가 실제 폴더를 삭제하지 않는 기존 계약을 유지한다.
- 패키지 설치 폴더에는 사용자 데이터를 쓰지 않는다. 제한 capability를 추가해 전체 AppData 가상화를 임의로 해제하지 않았다.
- [DPAPI](https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata)는 사용자·컴퓨터와 연결된다. 다른 PC로 토큰/키를 복사하는 복구 정책을 만들지 않는다.

### 복원 정책·아직 구현하지 않은 부분

안전한 기본 정책은 **원본 보존 + 사용자의 명시적 선택 + 도구별 검증된 export/import**다. Finance는 표준 앱에 남기며 Store 복원 목록에 넣지 않는다.
- 기존 도구에서 이미 지원하는 내보내기/백업만 재사용한다. 지원하지 않는 자료를 백업됐다고 표시하지 않는다.
- 버전/리비전·파일 무결성·허용 스키마를 확인하고 취소/실패 시 기존 대상과 원본을 보존해야 한다.
- OAuth는 새 Store 프로필에서 재인증할 수 있어야 하며, 비밀 파일의 무단 복사로 로그인 복원을 보장하지 않는다.
- 전체 Store 프로필의 일괄 암호화 백업/복원 UI는 이번 범위에서 새로 만들지 않았다. 모든 자료의 제거 후 복구가 완료됐다고 판단할 수 없다.

실제 설치 후 수명주기 QA 계획: 승인된 Windows client 격리 사용자에서 합성 자료 등록 → 동일 identity 업데이트 → Repair → 명시적 export → 제거 → 재설치 → 허용된 import/비교 → Reset 복구 확인. 표준 합성 프로필·Finance 파일은 검증 전후 해시가 같아야 한다. 실제 사용자 프로필을 이용한 시험은 승인 없이 수행하지 않는다.

## 4. 새 Source Windows 검증 결과

최종 Source **19816a6f13ff3e0659b0ce8f301ee0f93a5ce522**, Windows Server2022 x64 runner, Node24, 잠금 Electron45.2.1/electron-builder26.18.0.

| 항목 | 결과·한계 |
| --- | --- |
| Store/표준 배포 및 도구·Finance 경계 집중 테스트 | **29 PASS** — Store17, 표준 Finance IPC7/Preload1, toolbox4 |
| AST Store 제거 회귀 | **3 PASS** |
| Electron Main/Preload·Renderer·tests strict 타입 검사 | **PASS**, 기존 build 명령의 3 tsconfig |
| Electron production build | **PASS**. 웹/Tauri 전체 빌드·기존 전체 QA는 반복 안 함 |
| BOGUNON 공개 설정·Google 제품 설정 | **PASS**, 고정 origin/서버 키 제외 및 GC09 지문/파서 검증. 값 비공개 |
| 생성 Preload VM·Finance 파일 감사 | **PASS** — Finance bridge/기능 파일 부재, 다른 bridge 보존, NSIS invoke 미호출 |
| Store beforePack | **PASS** — Record/ChatGPT manifest 검증, Purchase/Official 존재, OCR 엄격 무결성, 기존 ASAR runtime graph 4 PASS |
| 실제 Windows Electron 실행 | **PASS** — 새로 패키징한 unpacked Store 코드의 창 실행. 등록된 MSIX 실행이 아님 |
| 실제 Main/Preload | **PASS** — Finance API·등록 핸들러 부재, 업데이트 unavailable/다운로드 거부, 일정·공문·업무 폴더 bridge 존재, Source/격리 userData 일치 |
| Windows safeStorage/DPAPI | **PASS**, 합성 문자열 encrypt/decrypt만 수행. 실제 사용자 Vault/로그인 복원은 아님 |
| GUI 증거 | 실제 Electron page 캡처 store-900x680.png. 콘텐츠 viewport 크기이며 Windows OS DPI 또는 전체 메뉴 실사용 PASS가 아님 |
| 도구 목록 UI | jsdom 회귀 PASS. runtime의 조건부 실제 클릭 여부는 Artifact의 STORE-RUNTIME.json toolbox 필드로 구분; 이 문서에서 전체 메뉴 GUI PASS로 합산하지 않음 |
| 종료·정리 | 정상 app.quit/close 확인, runner가 해당 appRoot 실행 프로세스 수0을 검사, 본 run private 디렉터리 제거 성공 |
| MakeAppx pack/unpack | **PASS**, semantic validation 우회 /nv 없음 |
| 패키지 내용 | **279개 파일** roundtrip 해시/건수 일치. **native CLI4 + OCR**, Finance CLI 제외 |
| 실제 CLI 업무 실행·OCR 인식·출력·실서버 CRUD | **NOT RUN**, 이번 변경에서 전체 반복 안 함 |
| 등록된 MSIX 설치·업데이트·제거/재설치·WACK·Store 심사 | **NOT RUN**, 이 상태를 승인 완료로 표시하지 않음 |

Focus/AST/ASAR의 서로 다른 집합은 각각29/3/4로 기록한다. beforePack 및 별도 실행에서 같은 케이스를 중복 합산하지 않는다.
Google/BOGUNON 일정 서비스·공문 분석·업무 폴더 저장·위젯/Dock 컨트롤러·SQL·OAuth/PKCE/DPAPI Vault 구현은 수정하지 않았다. 새 Source의 실제 서버 CRUD로 과거 PASS를 바꾸지 않았다.

## 5. 실행본과 증거

- 파일: BOGUNON-DESK-msix-trial-x64.msix
- Source/controller: 19816a6f13ff3e0659b0ce8f301ee0f93a5ce522
- 크기: **264491179 bytes**
- MSIX SHA-256: **AE4800486E586A0620577A7D674AD49D4FCE69F656241F3A33F569BE0674C268**
- MakeAppx: 10.0.26100.9457 (WinBuild.160101.0800)
- 서명: **UNSIGNED**. private placeholder Identity=`BogunonDesk.StoreNoFinanceTrial`, Publisher=`CN=BOGUNON-PRIVATE-QA` 사용.
- 이 placeholder는 Store 계정의 실제 신원이 아니고 제출본으로 재사용하면 안 된다.

[암호화 Artifact 15693275189](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47050056422/artifacts/15693275189)
- Artifact ZIP: 264805925bytes
- archive digest: `sha256:a74160d057b9fcd6bf4287140ab0d145e8f91169672edf98f129c08cbff2fce9`
- 만료: 2027-01-02 15:29:47 KST (2027-01-02T06:29:47Z)
- 기존 AES-256-GCM BOGC01 방식으로 MSIX를 암호화·roundtrip 검증. 평문 MSIX/EXE는 업로드하지 않음.
- sanitized 증거: FOCUSED-TESTS.json, STORE-AUDIT.json, STORE-SOURCE.json, STORE-RUNTIME.json, STORE-PROCESSES.json, SOURCE-INSPECTION.json, MSIX-RESULT.json, CLEANUP.json, 시험 manifest, store-900x680.png, 암호문 checksum.
- 개인정보·OAuth 설정값·토큰·암호·프로필 DB·DPAPI Vault를 export 대상으로 넣지 않았다. 최종 로그의 raw private-key/Google-user-token 패턴 검사는 미검출. 이것만으로 모든 비밀의 부재를 보증하는 것은 아니며 코드의 export 범위 제한과 함께 검토했다.
- 승인된 이전 Portable은 native 자원 재사용의 입력으로만 사용했다. 최종 MSIX의 해시나 Source에 이전 Portable 값을 재사용하지 않는다.

## 6. 발견·수정한 QA/패키징 결함과 시도

| 발견 | 처리 |
| --- | --- |
| 표준 Finance backup 테스트의 Windows 8.3/정규 tmp 경로 차이로 1 FAIL | realpath(tmpdir()) fixture로 정규화. assertion/경로·권한 검증은 유지. 금융 제품 코드 변경 없음 |
| 기존 EXE에 새 ASAR를 교체한 실험 실행에서 Electron 연결 timeout | 잠금 electron-builder의 새 directory packaging으로 전환. ASAR/EXE 결합을 정식 패키징에서 생성. fuse·sandbox를 끄지 않음. timeout의 정확한 내부 예외는 로그만으로 확정 못 했으므로 특정 fuse 위반으로 단정하지 않음 |
| QA launch 설정 | 기존 검증된 chromiumSandbox=true/명시적 디렉터리·환경 allowlist 사용. 기본 APPDATA와 명시적 QA profile 위치를 분리 |
| 생성된 OCR 디렉터리에 기존 OCR을 중복 overlay하여 EEXIST | 이미 기존 build-ocr와 무결성 검사를 거친 새 OCR을 사용. 기존 원본에 덮어쓰거나 검사 우회하지 않음 |
| Store→표준 빌드에서 metadata 잔류 가능성 | build.mjs에서 매번 standard metadata를 먼저 작성 후 Store일 때만 specialize |

개발 중 Actions47048135752,47048361000,47048962212,47049773956의 실패 증거를 보존했다. 47049918118은 fresh packaging/실행 PASS이고, 최종47050056422는 추가 환경 격리 보완을 포함한 새 Source에서 PASS했다. 총6개 run이며 같은 성공한 기존 제품 전체 QA를 무작정 재실행한 것은 아니다. 실행 timeout은 다른 설정/패키징 방법으로 분석·수정했고 끝없는 동일 재시도는 하지 않았다.

## 7. 변경 파일

- 제품 채널/경계: distribution.ts, main/main.mts, main/finance-feature.ts, preload/preload.cts.
- UI: P0App.tsx, ProductAbout.tsx, WindowsLifecycleSettings.tsx, toolbox/toolDefinitions.ts. 레이아웃 전면 변경 없음.
- 빌드: vite.config.ts, builder.json(공통 distribution 파일 선택만 추가), build.mjs, store-specialize.mjs, check-store-package.cjs, store-audit.mjs.
- 테스트: store-distribution.test.ts, store-specialize.test.mjs, finance-ipc.test.ts의 tmp fixture.
- QA: msix-store-no-finance-01.yml과 store-no-finance-{prepare,runtime,inspect}.mjs/trial.ps1.
- 이 보고서. native Finance/다른 CLI 소스, DB·RLS·RPC·계산/출력·계정 정책·원본 Finance UI·데이터는 수정하지 않음.

## 8. 무료 개인 Store 조건·남은 차단

[개인 무료 등록](https://learn.microsoft.com/en-us/windows/apps/publish/whats-new-individual-developer) 및 [Store MSIX 서명](https://learn.microsoft.com/en-us/windows/apps/publish/get-started) 경로를 유지한다. 유료 코드서명 인증서·새 서명키·Store 계정·프로젝트는 만들거나 구매하지 않았다.

Finance 제외가 [Store 정책10.14/10.8.3](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies)의 개인 계정 적합성 승인을 보장하지 않는다. Instructor/업무 기능과 게시자의 직업·사업 활동 여부, runFullTrust 사유·개인정보 안내 등은 별도 검토 대상이다. 이를 피하려고 다른 기능을 숨기거나 삭제하지 않았다.

남은 작업:
1. 사용자 승인 뒤 개인 개발자 적합성 확인·등록/실제 Package Identity·Publisher 확정. 지금은 등록·예약·제출을 하지 않음.
2. 설치 가능한 승인된 격리 Windows client에서 실제 MSIX 설치·재실행·업데이트/Repair/Reset·제거/재설치·도구별 복원·표준 프로필 비간섭·동일 사용자 DPAPI를 검증. 이번 runner unpacked 실행 PASS로 대체하지 않음. 외부 인증은 사용자가 직접 수행하는 단계만 남김.
3. 실제 신원의 AUMID/알림·선택적 startupTask, WACK·Store 자료·개인정보처리방침·제3자 라이선스 및 Google 공개 OAuth 요건 확인. 정책/운영 설정 변경은 이번에 하지 않음.

**CLOUD DONE:** Store no-Finance 구현·집중 검증·실제 Windows unpacked 경계·MSIX/암호화 보존·원격 commit/push.
**LOCAL QA REQUIRED:** 실제 기존 사용자 프로필/DPAPI와의 최종 비간섭·선택적 자료 이전 육안 확인. 로컬 Codex가 수행하고 사용자에게 PowerShell을 맡기지 않음.
**BLOCKED/HOLD:** Store 신원/개인 계정 승인, 등록된 MSIX 데이터 수명주기·복구 및 심사 미완료. main/integration 병합·공개 Release·운영 배포·설치본 교체·DB/Auth 변경은 수행하지 않음.
