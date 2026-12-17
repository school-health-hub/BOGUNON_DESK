# FINAL PRODUCT EXPERIENCE AUDIT — 통합 수정 및 제품 시각 검수

기준일: 2026-12-12 KST. **Windows 패키징·공개 출시·운영 업데이트 송출 HOLD.**

## 소스와 작업 범위

- 최종 결과: Cloud 수정·집중 검증·GitHub 시각 검수 자료 **완료**. 실제 Windows 및 사용자 최종 시각 승인은 **NOT RUN / HOLD**.
- 브랜치: `codex/final-product-experience-fixes`.
- C안 제품 `72c000fdabdf5ef6d243247a041d3b6b78413bdb` → 런처 `0f8dff04b8fd34e3c0e92715e2a42f44ac87b66d`: ahead7/behind0. 중간 6개는 기존 패키징·문서 커밋, 런처 제품 변경은 PaletteApp/modern-rose-layout과 테스트다.
- 학교 주소 자동 설정 `479f086ee08df64c43bc7d116e8c577bff214a61`이 조상이다.
- F01~03 Source `a82fb4e7f64e84c48c1c66163950b128199100c6`.
- 최종 제품 Source **`22bbf1b3a1a80cd7f7029800d5aacf9fb206e008`**. 최종 캡처 Controller `5c917c082bf3a87febbf1e777bc87e6e3aff5758`는 제품 코드 동일성을 검사한다. 이후 증거·문서 커밋을 제품 Source/패키징 SHA와 혼동하지 않는다.
- GitHub API와 격리 Actions를 사용했다. 사용 가능한 Cloud 셸이 없어 로컬 working tree clean을 주장하지 않는다. 원격 ref/부모 관계/변경 파일과 CI tracked clean을 검증했다. force push/reset/clean 없음.

## 확인된 결함의 실제 수정

|항목|원인|수정·보호|
|---|---|---|
|F01 런처|이전 C 패키지 이후 위치 개선 커밋 존재.|조상 관계 유지 통합. 기본/명시적 배치에서 위젯 묶음 왼쪽 위. 저장된 사용자 위치(0,0 포함) 우선.|
|F02 시작·중복 실행|second-instance가 Home 표시를 무조건 호출하고 초기화 뒤에 등록됨.|잠금 직후 초기 요청 큐·합치기·직렬화. Palette에서 숨겨진 Home을 열지 않음. 표시된 업무/설정은 복원·활성화만. 기존 모드와 종료 설정 존중.|
|F03 파일 안내|선택 가져오기가 있는데 “Electron 파일 가져오기 미지원” 안내.|설명 영역으로 수정. CSV/XLSX/XLS/텍스트 PDF 선택, 별도 이미지 OCR, 스캔 PDF OCR 미지원, 공통 드롭 확인→전달→검토·적용 구분. 즉시 자동 등록이라고 안내하지 않음.|
|구매 작은 창|품목 등록 후 장문 안내가 compact 3열 배치에 남아 겹치고 입력 표 접근을 방해함. 실제 캡처와 CSS를 대조해 확인.|안내는 빈 목록에만 표시. 목록이 있으면 기존 패널 세로 스크롤을 재사용하고 표의 최소 영역을 확보. 표 입력의 실제 viewport 진입을 검증. 실패 캡처는 보존.|
|Native 설정|OS 타이틀바 + SurfaceDialog X + 스타일/위젯/Dock X 중첩.|Palette 독립 설정의 콘텐츠 닫기 제거, 설정 패널 embedded. 실제 모달 X/Escape·inert/포커스 보호.|
|업무 창|독립 업무와 Home 내부 패널이 동일 헤더 사용.|NativeWorkspaceContext로 독립 창의 중복 복귀를 구분. 공통 헤더 native 닫기는 공문 등의 기존 onBack 미저장/busy guard로 연결. 구매·생기부 닫기 확인도 유지. 실제 모달은 유지.|
|설정 정보 밀도|패널 외곽·최대 높이·상위 스크롤 중첩. 캡처에서 legacy CSS가 탐색열 폭을 덮는 것도 확인.|기존 Cream White/Rose/Pretendard 유지. 탐색열 164px/작은 창136px, 선택·포커스, 평면 설정 내용과 스크롤 정리. 전면 재디자인 없음.|
|계정 보안 파일|capability 불가와 파일 처리 실패 문구 혼동. 초기 read 실패 뒤 refresh가 파일을 다시 읽지 않음.|상태 안내 분리, 초기 읽기 실패의 원본 보존 재확인. 실패한 로그아웃 폐기 상태를 우회하지 않음. Vault·DPAPI·OAuth·포맷 불변.|

### 시작 정책 예외

기본 Palette는 Surface/Dock으로 시작한다. 저장된 `window` 모드와 `closeBehavior=quit|tray`는 강제 변경하지 않았다. 명시적 window 사용자는 자동 시작에서도 업무 창이 열릴 수 있다. Home/tray 명시 명령, Palette에서 Home 닫기, 전체 종료를 구분한다. 모든 모듈 초안의 종료 후 자동 복구를 보장하지 않는다.

## 공통 업무 창 규칙

기존 Windows 기본 프레임을 우선한다. Palette·전용 업데이트 창 외에 일괄 frameless 전환 없음. Home 내부 내비게이션/실제 모달과 독립 창의 OS 닫기를 구분한다. 모든 X를 CSS로 숨기지 않는다. 문서·설정·목록·금융·제작소 canvas의 업무별 구조는 유지한다.
공통 WorkspaceShell/Header와 설정 토큰을 재사용했다. 우리 보건실 9개 메뉴·서버 권한·계산·출력과 C안 Palette/Dock/Launcher 디자인을 재구현하지 않았다.

### 파일 대화상자와 업무별 경계

구매 파일/이미지 선택, 업무 폴더 선택, Finance/Finder 내보내기는 typed Preload→Main의 선택/저장 경로를 재사용한다. Newsletter의 작업 파일·이미지 선택은 기존 file input/Browser File 경로와 Main 프로젝트/출력 경로가 함께 존재하므로 전부 같은 IPC라고 설명하지 않는다. 실제 OS 열기·저장·취소는 이번에 실행하지 않았다. 개인 자료 보관함 WEB 연결 후 실제 자료 확인도 NOT RUN이다.

## 실제 제품 화면 갤러리

[전체 검수 갤러리](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/README.md) · [수정 전 모음](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/before/CONTACT-SHEET.png) · [수정 후 모음](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/CONTACT-SHEET.png)

검수용 개별 PNG는 53개(비교 기준) / 60개(최종 모음)다. 최종 모음은 Source22bb의 구매 화면 3개, Source89d의 영향 화면 30개, 변경 없는 Source2e3의 화면 27개를 출처별로 재사용한다. 중복 캡처 수를 PASS 건수로 합산하지 않는다. 각 `evidenceSource/inherited`와 `reusedFrom`을 RESULT.json에 보존했다. 모바일에서는 모음보다 표의 개별 PNG 원본을 열어 확대할 수 있다.

실제 Vite product React Renderer + Cloud Chrome + 합성 Preload·학교/일정/할 일/메모다. 정적 디자인 시안을 제품으로 삽입하지 않았다. 모음은 실제 PNG를 축소 배치한 검수 자료다. 1280×800/900×680, 등록/빈/오류·편집 상태를 구분한다.
**CAPTURED는 시각 PASS가 아니다.** 화면별 RESULT.json, 모듈별 가용 상태와 아래 육안 판정을 우선한다. Windows Electron·OS 합성·실제 서버/인증/DPAPI/네이티브 대화상자 PASS가 아니다. Desktop Surface의 흰 캔버스는 Headless Chrome 캡처이며 Windows 바탕화면 투명 합성/DWM 첫 프레임 증거가 아니다.

### 실제 화면 검수 판정

|대상|Cloud 제품 Renderer 판정|증거/제약|
|---|---|---|
|설정 10개 제공 카테고리|REVIEWED: 중복 X 제거·Rose 선택·포커스·폭 보완 확인|[화면 설정](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/settings-0-900.png), [학교](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/settings-8-900.png), [Calendar](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/settings-9-900.png), [AI](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/settings-10-900.png). 실제 Windows OS 닫기는 NOT RUN.|
|구매 빈/등록 상태|REVIEWED: 이전 안내 겹침 FAIL → 수정 후 입력란 viewport/높이·품명 편집 확인|[실패 보존](final-product-experience/89d92623393735fa9c521c45019867ce816904d2/after/purchase-filled.png) → [수정](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/purchase-filled.png). 수량·단가 미입력 경고/출력 비활성은 정상. 실제 파일/Excel/OCR 재실행 안 함.|
|생기부|REVIEWED: 빈 상태·합성 보고서 12개·긴 원문/메모|[등록 상태](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/record-populated.png). Native X→미저장 확인/취소 입력 보존은 집중 테스트 PASS. 실제 학생 자료 없음.|
|공문|REVIEWED: 작업 화면/긴 입력|[진입](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/tool-official-document-900.png), [긴 입력](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/official-long-input.png). 문서 분석기·원본 파일·AI 서버 호출 변경 없음.|
|업무 폴더|REVIEWED: 빈/합성 등록 목록, 여백 보완|[작은 창](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/tool-work-folder-900.png). 실제 Explorer·OS 폴더 선택 NOT RUN.|
|Finance|REVIEWED: 로딩 완료 후 기존 빈 화면|[Finance](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/tool-finance-900.png). 실재 금융 자료·SQLCipher·타 PC 복원 NOT RUN. 검은 테두리는 heading의 키보드 포커스 표시다.|
|우리 보건실|REUSED: 9개 메뉴 합성 데이터 화면|[강사](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/school-5.png), 나머지는 갤러리. 실제 서버/권한 재검증 PASS 아님.|
|Home·Desktop Surface|REUSED: 일정/할 일 등록·빈 상태 C안|[Home](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/home-1280.png), [Desktop](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/desktop-populated.png), [빈 상태](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/desktop-empty.png). Windows 배경 합성 아님.|
|메모|REVIEWED: 실제 제품 popup|[메모](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/memo-popup.png). 실제 모달 X 유지. 저장 실파일 재검증 아님.|
|물품·Finder·Newsletter|REUSED: 합성 목록 또는 진입/빈 상태|제품 PNG 보존. Finder 실검색/긴 결과, Newsletter 실제 외부 원본 재연결·출력은 NOT RUN, 별도 제작소 트랙 유지.|
|보안 파일 오류|REVIEWED: capability와 파일 처리 실패 구분, 원본 보존 안내|[계정 오류](final-product-experience/5c917c082bf3a87febbf1e777bc87e6e3aff5758/after/settings-storage-read-error.png). 실제 Windows 실패 원인 확정 아님.|

최종 캡처 runtime error 0. 문서 전체 가로 넘침은 기록된 범위에서 false지만, 이 지표만으로 전체 화면/출력/모든 스크롤을 PASS로 판정하지 않는다. 표의 업무상 가로 스크롤·본문 내부 세로 스크롤은 별도다.
설정 Case5의 두 NOT RUN은 current P0App이 별도 `desktopSurface` 카테고리 prop을 공급하지 않는 경우다. 제공되는 카테고리 10개는 캡처했다. 화면 배치/모니터 선택은 “화면” 안의 기존 BoardPlacementSettings 경로를 보존했으며 새 메뉴를 만들지 않았다.
사용자 최종 디자인 승인과 Windows 설치/실행 판정은 **HOLD / NOT RUN**이다.

## 검증 근거

- [F01~03 Actions 48854951975](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48854951975): 41 PASS/7파일, Main/Renderer/tests 타입·diff·조상·보호 경로 PASS.
- [Native/계정 확장 48857568724](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48857568724): 75 PASS/10파일 및 타입 PASS.
- [최종 변경 48858243929](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48858243929): 38 PASS/4파일 및 Main/Renderer/tests 타입 PASS. 기존 실행과 중복되므로 합산하지 않는다. [Artifact 16560928139](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48858243929/artifacts/16560928139), SHA256 `45be01427ce82745a0849b705c71ba6de37c85815bd025808ecb01c12976b57b`, 만료 2027-01-11 04:28:20 KST.
- Native 닫기/실제 보고서 미저장 취소/계정 UI 최종 확장: [48861455989](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48861455989), 22 PASS/3파일, Renderer/tests 타입·diff·Renderer build PASS. 기존 검사와 중복되므로 합산하지 않는다.
- 구매 표 보완 Source22bb: [48862761387](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48862761387), 테스트 10 PASS/2파일 및 Renderer/tests 타입 PASS. run 전체는 복사된 합성 증거 2파일 CRLF diff-check FAIL로 종료. [검증 보존 JSON](final-product-experience/PURCHASE-CHECKS-22bb.json). 이후 Controller는 제품 코드 완전 동일성 확인 후 통과한 검사 결과를 재사용했다.
- 최종 [Actions 48863367978](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48863367978) **SUCCESS**: Source22bb 완전 동일성·전체 diff-check·원래 lock 의존성·Renderer build·해당 3화면 입력 viewport 검사·PNG Git 보존. 기존 10 PASS/타입 결과 재사용. [Artifact 16563892241](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48863367978/artifacts/16563892241), 16,377,630bytes, SHA256 `ce2f6f02efd222e359e28ab9386333bd3c8807becaee03d46bc27cc2b71a784b`, 만료 **2027-01-11 04:58:02 KST**. PNG/JSON은 Git에도 보존해 Artifact 만료와 분리했다.
- 기존 102건/9시나리오와 설치/Google CRUD 증거는 변경 없는 범위에서 보존. 새 Source 설치·상위 버전 업데이트 PASS로 승계하지 않는다.
- 초기 캡처 [48858244124](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48858244124)는 합성 fileDrop.status 누락과 준비 전 화면 문제, 진행 중 ref 변경 보호로 FAIL. Artifact 16562263335와 과거 커밋에 보존. 수정된 [48859906588](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48859906588)에서는 전·후 캡처를 보존했지만 공식 문서 숨겨진 textarea/Finance loading 및 이후 발견한 구매 표 화면을 시각 PASS로 간주하지 않았다. 기존 PNG는 삭제하지 않았고 최종 영향 화면으로 보완했다. CRLF 정리는 합성 JSON/TXT만 하며 PNG·과거 커밋은 불변이다.

## G02 구매 초안

승인 PARITY-P0-1, 기존 Tauri DashboardCanvas, Electron PurchaseSession과 테스트를 대조했다.
- 현재 품목/수량/단가·현재 품의 제목/개요·정산은 세션 메모리. 패널 닫기/재열기 동안 유지하나 앱 종료/renderer 재생성 뒤 재개 저장 계약은 없다. 기존 세션 설계이며 누락된 DB로 단정하지 않는다.
- purchase-settings version1은 draftTemplates/importTemplates/outputColumns만 영속 저장.
- 품목 CSV/XLSX 내보내기/가져오기와 품의문 복사는 가능. 전체 초안 재로드와는 다르다.
- 자동 저장/새 저장 포맷을 추가하지 않았다. 범용 초안 저장은 별도 승인 설계 대상. Newsletter 종료 확인이 구매 초안까지 보호하는 것은 아니다.

## G03 기존 백업과 통합 경계

|구현|실제 범위|제약|
|---|---|---|
|일반판 MY FINANCE|FinanceTransfer→typed IPC→service→native CLI. BGFNBK01 AES-GCM/Argon2id. schema2 income 및 Phase2 계좌/자산/거래/배당/부채.|로컬 SQLCipher/DPAPI키는 내보내지 않음. 빈 저장소 명시 동의 또는 동일 history 전진 revision. 임의 merge 금지. 새 Source 타 PC 복원 NOT RUN.|
|Finder|V1/V2 JSON 가져오기/내보내기·Main 파일 대화상자.|전체 PC 백업 아님.|
|Newsletter|프로젝트 JSON·내부 revision 복원·출력.|일반 원본 이미지 bytes가 JSON에 자동 포함되는 것은 아님.|
|별도 Store|승인 Source ff507430f757164c95d65ea765d406b419de0eca, BDSB01 AES-GCM+scrypt 선택 문서 백업.|Store Gate 전용. 일반판 미연결. Finance/인증/OAuth/DPAPI/서버 DB/외부 원본/Newsletter project 제외.|
|일정·할 일·메모·Inventory|내부 저장/복구 계약 존재.|일반판 전체 암호화 내보내기 UI 없음. 현재 InventoryWorkspace 외부 전체 백업 UI는 확인되지 않음.|

Store allowlist 10문서는 local-events/local-tasks/quick-memo/**legacy poc-settings/layout.json**/purchase-settings/inventory/Finder V1·V2/school-profile/school-admin이다. C안 desktop-surface.json 전체 모니터 geometry·모든 설정·업무 폴더 장치 경로를 포함한다고 볼 수 없다. 문서별 CAS/원자 교체이며 전체 프로필 트랜잭션 아님.
일반판 통합은 기존 코덱·외부 경로 보호·명시 동의·CAS를 재사용하되 edition/schema/C layout/모니터 이전·부분 실패 계약을 먼저 확정해야 한다. Store 코드를 통째로 가져오거나 Finance 제외 정책을 일반판에 적용하지 않는다. 타 PC에서는 계정 재인증·학교 서버 권한 재확인·외부 폴더/원본 재선택이 필요하다.

## C01 제작소 별도 인계

JSON은 asset hash/local reference를 보관하고 일반 원본 bytes는 별개다. bundled 리소스는 resolver, 승인된 저장 AI 생성물은 Main project assets 복구 경로가 있다. 사용자가 추가한 일반 원본은 hash 기반 재연결이 필요하다.
제작소 트랙에 유형별 재연결/누락 안내와 프로젝트 재로드 시 비동기 asset map 병합 검토를 인계한다. 제작소 전체/이미지 저장 구조를 이 브랜치에서 재개발하지 않았다.

## 보안 저장소 판정

확인된 결함은 안내 분류와 초기 read 실패 재시도다. 실제 학교 PC 원인을 DPAPI 자체로 확정하지 않는다.
Main은 app.whenReady 이후 Windows safeStorage.isEncryptionAvailable을 확인한다. Portable 자체가 비활성 조건은 아니다. capability false와 파일 ACL/프로필·Windows 사용자 불일치/암호문·schema/read 실패를 구분해야 한다.
실패한 재확인은 기존 암호화 파일을 보존한다. 성공하면 기존 SDK의 세션 검증·갱신 계약을 재개한다. 삭제/강제 초기화/평문 fallback/프로필 변경은 추가하지 않았다. BOGUNON Vault와 Google Calendar Vault는 독립이다.
실제 Windows 원인 진단 **NOT RUN**: 같은 사용자·QA root/TEST_RUN 일치, capability boolean·비식별 단계·파일 접근 상태만 확인한다. 토큰/암호문/실계정/사용자 경로 원문은 로그·이미지에 남기지 않는다.

## 업데이트 현행 계약

- 기존 update-service와 production-electron-update.json/Release feed 재사용. packaged Windows NSIS만 앱 내 설치. Portable은 수동 교체.
- strictly newer와 downgrade/high-watermark 방어. 같은 beta.16 수동 교체는 상위 버전 업데이트가 아님.
- 감지/안내/사용자 승인/다운로드·진행률·취소/해시 재확인/부모 종료 대기/NSIS/재실행 결과 확인 구현.
- Ed25519 manifest, schema2 발급·만료/파일명/URL/크기/SHA256 검증.
- **Authenticode는 별도**: schema1 설치는 publisherSubject 필요. schema2는 서명된 manifest+해시가 필수지만 publisherSubject 없으면 EXE Authenticode가 필수인 것은 아님. 설정 시 Valid+정확한 게시자 검사. 현재 production config에는 publisherSubject 없음. 미서명 일반 자동 배포 정책을 충족한다고 단정하지 않음.
- 기존 appId/설치/프로필 경로와 deleteAppDataOnUninstall=false 유지. 설정만으로 실제 데이터 보존 PASS 대체 불가.
- Newsletter pending/quit 보호는 있으나 모든 초안의 자동 저장은 아님. 모든 NSIS 중도 실패·재부팅·DB rollback이 검증된 것은 아님.

### Preview / Stable — 운영 미적용

현행 beta|stable feed/서명 구조를 재사용 가능. beta는 비공개 ACL이 아니므로 승인 검수자 전용은 서버 인증·단기 다운로드 권한 등이 필요. 공유 PAT/관리자키/장기 비밀키 앱 내장 금지.
채널별 Source·버전·manifest key·승인 ledger를 고정하고 전환 권한/회귀 범위를 승인해야 한다. 이전 버전 복귀는 high-watermark/DB 호환성을 우회하는 downgrade 대신 호환되는 상위 버전 복구 패치를 우선 검토한다.
다음 승인 후보는 beta.16 초과 버전을 확정하고 표시/Source/패키징 SHA/태그/파일/manifest/channel/hash/서명 ledger를 일치시킨다. 지금 버전·피드·Release를 변경하지 않았다.

## 실제 Windows NOT RUN / 남은 승인

네이티브 창 제어·시스템 메뉴·최대화/단축키, OS compositor 최초 표시, DPI125/150/다중 모니터, 실제 파일 대화상자, DPAPI/계정 복원, 새 Source 설치·상위 버전 업데이트·실패 복구는 별도 격리 Windows 범위다. 기존 PASS를 변경 경로의 새 PASS로 쓰지 않는다.
최종 시각 승인 후 버전·서명/배포 정책과 영향 모듈 미저장 보호를 확정해야 패키징/업데이트 검증 및 송출로 이어갈 수 있다. 학교 PC 보안 정책 우회·자료/인증 저장소 변경 없음. main/Draft/latest/운영 피드/OAuth 설정/Store·SIGNAGE·제작소 트랙 불변.

## 변경 파일

- [.github/workflows/final-product-experience-checks.yml](../../.github/workflows/final-product-experience-checks.yml)
- [.github/workflows/product-experience-renderer.yml](../../.github/workflows/product-experience-renderer.yml)
- [electron-p0/main/account-service.ts](../../electron-p0/main/account-service.ts)
- [electron-p0/main/desktop-surface-controller.ts](../../electron-p0/main/desktop-surface-controller.ts)
- [electron-p0/main/existing-instance.ts](../../electron-p0/main/existing-instance.ts)
- [electron-p0/main/main.mts](../../electron-p0/main/main.mts)
- [electron-p0/renderer/P0App.tsx](../../electron-p0/renderer/P0App.tsx)
- [electron-p0/renderer/SurfaceDialog.tsx](../../electron-p0/renderer/SurfaceDialog.tsx)
- [electron-p0/renderer/main.tsx](../../electron-p0/renderer/main.tsx)
- [electron-p0/renderer/native-workspace.css](../../electron-p0/renderer/native-workspace.css)
- [electron-p0/renderer/purchase/components/desktop/PurchaseHelperPanel.tsx](../../electron-p0/renderer/purchase/components/desktop/PurchaseHelperPanel.tsx)
- [electron-p0/renderer/school-profile/BogunonAccount.tsx](../../electron-p0/renderer/school-profile/BogunonAccount.tsx)
- [electron-p0/renderer/ui/WorkspaceShell.tsx](../../electron-p0/renderer/ui/WorkspaceShell.tsx)
- [electron-p0/tests/account-ui.test.tsx](../../electron-p0/tests/account-ui.test.tsx)
- [electron-p0/tests/account.test.ts](../../electron-p0/tests/account.test.ts)
- [electron-p0/tests/existing-instance.test.ts](../../electron-p0/tests/existing-instance.test.ts)
- [electron-p0/tests/native-workspace.test.tsx](../../electron-p0/tests/native-workspace.test.tsx)
- [electron-p0/tests/purchase-session.test.tsx](../../electron-p0/tests/purchase-session.test.tsx)
- [electron-p0/tests/record-helper-ui.test.tsx](../../electron-p0/tests/record-helper-ui.test.tsx)
- [scripts/qa/product-experience-renderer.mjs](../../scripts/qa/product-experience-renderer.mjs)
- [scripts/qa/publish-product-experience-review.mjs](../../scripts/qa/publish-product-experience-review.mjs)
- [src/components/dashboard/AppearancePanel.tsx](../../src/components/dashboard/AppearancePanel.tsx)
- [src/components/dashboard/WidgetLibraryDrawer.tsx](../../src/components/dashboard/WidgetLibraryDrawer.tsx)
- [src/components/desktop/RecordHelperWorkspacePanel.tsx](../../src/components/desktop/RecordHelperWorkspacePanel.tsx)
- [src/components/workspace/NativeWorkspaceContext.tsx](../../src/components/workspace/NativeWorkspaceContext.tsx)
- [src/components/workspace/WorkspaceHeader.tsx](../../src/components/workspace/WorkspaceHeader.tsx)
- [src/dock/DockEditor.tsx](../../src/dock/DockEditor.tsx)

F01은 기준 브랜치에 포함된 PaletteApp.tsx/modern-rose-layout.ts 및 해당 테스트를 재사용했다. 캡처 PNG/JSON/모음은 위 갤러리에서 별도 확인한다.

원격 증거 HEAD `d4855fd2e79354761508725469304610d9ba1c13`는 최종 Controller의 문서/PNG 보존 자식이다. 이 통합 보고서만 후속 커밋하며 제품 Source22bb와의 코드 동일성을 다시 확인한다. 최종 문서 HEAD는 GitHub 브랜치/커밋 링크에서 확인한다.
