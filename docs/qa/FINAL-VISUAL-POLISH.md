# FINAL VISUAL POLISH — 제품 화면 보완 및 NSIS 업데이트 준비

기준일: 2026-12-12 KST. 작업 브랜치 `codex/final-product-experience-fixes` 유지.
**Windows 패키징·main 병합·공개 Release·운영 업데이트 송출 HOLD.**

## 소스와 보호 경계

- 제품 기준: `22bbf1b3a1a80cd7f7029800d5aacf9fb206e008`.
- 이전 증거: `52f65b57b336d9b0391ddf665f1c264de063dcc3` / [이전 통합 보고서](FINAL-PRODUCT-EXPERIENCE-FIXES.md).
- 이번 제품/검증 Source: **d957ba81a18e32f97ac74c879fd230b441b2827e**. 제품 변경은 첫 커밋 a7bed3d에 포함되며 후속 테스트 보정은 모달 버튼 범위/비동기 대기와 Testing Library 지원 role query 타입만 수정했다. 제품 처리는 변경하지 않았다.
- Modern Rose C 위젯·Launcher 위치·Desktop Surface 배치·설정 카테고리/X 제거·Dock 불변.
- Auth/Google OAuth Client·Scope·DPAPI/계정·학교 주소/개인 자료·공동 업무·Finance 계산/DB/포맷·운영 설정은 변경하지 않았다. Guardian 및 보호 경로 diff를 CI에서 검사한다.
- Cloud 셸은 unavailable/starting이라 GitHub API와 기존 Windows Actions를 사용했다. 학교 PC 작업 없음. Renderer 검수는 실제 Windows Electron 검증과 구분한다.

## 확인된 원인과 실제 수정

|화면|원인|수정|
|---|---|---|
|구매|기존 sticky title의 불투명 배경보다 뒤의 polish Glass gradient 규칙이 우선해 스크롤된 toolbar가 투과했다.|승인 TD2 cream을 불투명 background로 지정하고 image/blur를 제거. panel stacking context와 header z-index를 명시. 세 작업 버튼을 숨기지 않으며 top에서 실제 hit-test/viewport 접근과 품목 편집을 확인.|
|공문|공통 expert-header 카드와 큰 heading/meta/description, form 카드가 900px 창의 작성 영역을 과도하게 점유.|같은 header를 낮은 업무용 구분선으로 정리, 중복 설명/context 제거. AI 전송 확인 badge·개인정보 경고·실제 전송 검토 UI 유지. 작성 form의 중첩 프레임만 줄이고 문서 preview는 유지.|
|Finance|큰 소개 hero·header bottom 여백·집계 카드 여백이 데이터보다 강조됐다. 프로그램 포커스 h1에는 버튼/입력용 focus style이 적용되지 않아 검은 사각형처럼 보였다.|Electron host에 presentation-only compact prop. MY FINANCE 제목·실제 관리 영역/동작을 우선. 안내·backup/restore·영역 전환 유지. heading focus는 preventScroll과 Rose outline 사용. Tauri default presentation/금융 model 불변.|
|Finder|동일한 큰 intro-card와 Native 업무 창 내부 복귀 버튼.|같은 compact module header 규칙. Main이 독립 업무로 넘긴 context에서만 복귀 버튼 제거하고 native close를 기존 onClose로 연결. embedded Home에서는 유지. 검색 동의/AI 안내 불변.|
|물품|동일 intro-card와 Native 내부 “대시보드로”.|header 압축. Native close와 기존 버튼이 같은 dirty/busy/취소 확인을 사용. 저장 API·수량/재고 계산·로컬 저장 경고는 유지.|

### Finance 복귀 버튼 판정

현재 `PaletteToolId`에는 finance가 없고 P0App의 `runTool('finance')`는 Home의 financeOpen 경로를 사용한다. OS 창 닫기와 업무 Home 복귀는 같은 동작이 아니므로 **기존 복귀 버튼을 유지**했다. 이를 임의로 숨기거나 새 Finance IPC/독립 창을 만들지 않았다.
의미 있는 화면 제목으로 초기 focus를 유지한다. 백업·복원 버튼과 미저장 편집→복귀 확인→취소 후 입력 보존을 집중 검증한다.

### 공통 점검 범위

기존 전체 갤러리와 module header 소스를 비교했다. 같은 expert-intro 규칙이 적용되는 Finder/물품만 추가 보완했다. 우리 보건실 9메뉴·설정·생기부 compact header·업무 폴더·메모와 C/Dock은 변경하지 않았다. Newsletter toolbar는 프로젝트 열기/저장/이미지 연결의 실제 조작부이므로 장식 소개 카드와 구분하고 별도 제작소 트랙을 유지했다. 전면 재디자인 없음.

## 변경 화면 전·후

- [수정 전·후 개별 PNG 갤러리](final-product-experience/d957ba81a18e32f97ac74c879fd230b441b2827e/README.md)
- [수정 전 모음](final-product-experience/d957ba81a18e32f97ac74c879fd230b441b2827e/before/CONTACT-SHEET.png) · [수정 후 모음](final-product-experience/d957ba81a18e32f97ac74c879fd230b441b2827e/after/CONTACT-SHEET.png)
- 개별 PNG를 원본 검수 근거로 사용한다. 모음 이미지의 축소·배치만으로 판정하지 않는다.

- 같은 제품 React Renderer, 합성 데이터, 900×680/1280×800, 같은 고정 날짜/브라우저 환경.
- 변경된 5개 업무와 해당 편집/자산/취소 상태만 재캡처. 그 외 파일은 기존 evidenceSource/inherited를 유지한다.
- Cloud Chrome/headless + 합성 Preload이다. 실제 Windows 네이티브 타이틀바·DPI·DPAPI·live OAuth·설치/업데이트 PASS가 아니다.
- PNG 생성/DOM 지표만으로 시각 PASS를 선언하지 않는다. 아래 육안 검수 범위를 별도로 기록한다.

### 실제 이미지 검토 결과

- 구매 900px 개별 PNG에서 sticky 제목 뒤 toolbar 비침이 사라졌다. 1280px 모음에서도 세 작업 버튼이 표시된다. 900px 캡처는 품목 입력으로 스크롤한 상태라 toolbar가 상단 밖에 있으며, 버튼 삭제가 아니다. top 위치 hit-test는 별도 자동 확인했다. 넓은 품목 표는 기존 내부 가로 스크롤을 유지한다.
- 공문 900px 개별 PNG에서 큰 소개 카드가 간결한 제목/전송 안내로 줄고 작성 정보가 더 위에 배치됐다. AI 검토 안내는 남아 있다.
- Finance 900px 개별 PNG에서 수입 집계 영역과 동작 버튼이 우선 표시되며 초기 제목 포커스는 Rose outline이다. 기존 개발 검증 경고/백업은 유지된다.
- Finder/물품의 전·후 모음에서 큰 소개 카드와 독립 업무 창 내부 복귀가 정리된 것을 확인했다. 최종 사용자 디자인 승인은 대기한다.
- 이번 새 18개 캡처의 수평 본문 넘침 지표는 false, runtimeErrors는 0이다. 공문 header 56.19px, Finance hero 76.53px, 구매 sticky header 82.98px(불투명 rgb(255,249,251), image none).

## 집중 검증·원격 보존

- [Windows Actions 48925312508](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48925312508): SUCCESS.
- 집중 회귀 **12 PASS / 3 files**(Finance 5, 새 visual guards 3, native workspace 4).
- Renderer 및 테스트 TypeScript, Guardian/보호 경로 diff, 수정 전·후 Renderer production build PASS.
- 합성 Preload를 사용한 제품 React 캡처: 각 phase 새 18개, 최종 갤러리 66개 중 기존 48개는 출처 유지. 새 NOT RUN 0, runtimeErrors 0. 기존 optional 설정 사례 NOT RUN은 상속 기록으로 유지.
- 첫 두 실행은 테스트 harness의 모달 버튼 범위/비동기 대기와 Testing Library 타입 오류로 실패했다. 제품 로직 변경 없이 테스트만 보정하고 최종 성공했다. 실패 근거: Actions 48924847602, 48925045168 보존.
- [증거 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48925312508/artifacts/16594966924): 16,908,551 bytes, SHA-256 `ec128cd234c2ecc854ae9132390e67f8d4558ec152d1e16c367cc12b5357d701`, 만료 **2027-01-11 12:31:40 KST**. Git PNG는 Artifact 만료와 별개로 보존한다.

이전 102건/전체 GUI/계정·Calendar CRUD·패키징을 반복하지 않았다. 보호 경로 diff와 Main 불변에 따라 기존 근거를 재사용한다. 실제 새 NSIS/Portable/ASAR는 생성하지 않았다.
제품/검증 Source `d957ba81a18e32f97ac74c879fd230b441b2827e`와 증거 커밋 `9d74cc1223d17cfa7101585e4e87e10a300523c4`가 같은 기존 브랜치에 정상 push됐다. 이 보고서의 문서 전용 커밋은 후속으로 기록하며 제품 Source와 구분한다.

### 실제 변경 파일

- `electron-p0/renderer/native-workspace.css`
- `src/official-document/OfficialDocumentWorkspace.tsx`
- `src/my-finance/FinanceScreen.tsx`
- `electron-p0/renderer/finance/FinanceHost.tsx`
- `src/education-video/EducationVideoFinder.tsx`
- `src/inventory-management/InventoryWorkspace.tsx`
- `electron-p0/tests/finance-ui.test.tsx`
- `electron-p0/tests/visual-polish-guards.test.tsx`
- `DESIGN.md`
- `scripts/qa/product-experience-renderer.mjs`
- `scripts/qa/publish-product-experience-review.mjs`
- `.github/workflows/product-experience-renderer.yml`

## 업데이트 운영 준비 — 현재 운영 미적용

### 버전과 기존 구현

- 공개 이력 확인: v2.0.0-beta.15, beta.14 이하. `desktop-v2.0.0-beta.16`은 Draft/prerelease이며 published_at=null. 변경하지 않았다.
- root package.json의 0.2.1은 Electron 제품 버전이 아니다. build.mjs는 electron-p0/package.json을 패키지로 복사하고 build-meta에 Source/dirty를 기록한다. 현재 Electron 제품 버전은 2.0.0-beta.16.
- 다음 승인 후보로 **2.0.0-beta.17을 우선 제안**한다. 현재 버전 파일/태그/Draft는 아직 변경하지 않음. beta.17은 사전 공개 후보로 다루며, 운영 enum의 stable은 catalog에서 prerelease=false를 요구한다. Preview 접근제어와 beta/stable 분류를 혼동하지 않고 다음 채널·태그·prerelease 상태를 승인 ledger에서 확정한다.
- 실제 update-contract comparator의 함수 본문을 유지하고 TypeScript annotation만 제거해 Cloud V8에서 읽기 전용 실행: beta.17>beta.16, beta.17>beta.15, 같은 버전=0, beta.16<beta.17, 2.0.0 stable>beta.17 확인. 이는 실제 NSIS 상위 버전 업데이트 시험이 아니다.
- 서비스는 strictly-newer 후보만 제공하고 같은 버전은 current, 이전 버전 및 high-watermark보다 오래된 manifest는 차단한다.
- 기존 GitHub catalog는 draft를 제외하고 채널별 prerelease 상태와 v-prefix 태그를 확인한다. 다운로드 경로는 `v<version>/BOGUNON-DESK-Setup-<version>-x64.exe` 계약이다. beta.17 제안 태그/파일명도 이 계약과 맞춰야 한다. 기존 desktop-prefix Draft를 그대로 자동 업데이트 대상으로 착각하지 않는다.

### Preview와 Stable

|대상|준비 방안|현재 상태|
|---|---|---|
|비공개 Preview|현재 beta enum은 접근제어가 아님. 승인 검수자용 HTTPS 인증/짧은 수명 다운로드 권한을 별도 확정. 보안 gateway의 명시적 URL·redirect·서명 pin 계약이 필요.|설계만, 미적용. 현재 공개 feed에 검수본을 게시하지 않음.|
|Stable NSIS|검증/사용자 승인된 상위 버전만 기존 service/manifest/installer 흐름으로 송출.|기존 설정 유지, 새 feed/Release 생성 없음.|
|Portable|현재 updater는 packaged Windows NSIS가 대상이고 Portable 설치 자동화는 지원하지 않음.|예외 검수/복구용 수동 교체. NSIS와 같은 앱 내 설치 지원이라고 안내하지 않음.|

공용 PAT·관리자키·장기 비밀키를 사용자 PC에 내장하지 않는다. 비공개 GitHub Draft/Artifact를 현재 updater가 인증 없이 자동 설치할 수 있다고 안내하지 않는다.

### Ed25519 manifest와 Authenticode

- Ed25519는 배포 정보의 버전/channel/URL/size/SHA256/발급·만료 등을 인증하는 계약이다.
- Authenticode는 실제 Windows EXE 게시자 신뢰이며 별개다.
- 현재 config는 publisherSubject가 없다. schema2는 서명 manifest+해시를 검사하지만 EXE Authenticode가 항상 필수인 구조는 아니다. publisherSubject를 설정하면 Valid와 정확한 게시자를 설치 전 재확인한다. schema1의 설치 조건은 더 엄격하다.
- 따라서 미서명 검수 후보를 일반 사용자 자동 배포 승인으로 취급하지 않는다. beta.17 전환 전 게시자 신뢰 정책/키 관리/서명된 manifest 발급 담당을 확정해야 한다. 지금 보안 조건을 약화하거나 서명 키를 만들지 않았다.

### 승인 후 실제 상위 버전 검증 계획

1. 시각 승인 후 Electron version/표시/Source/build-meta/NSIS metadata/파일명/v-tag/channel/manifest/해시를 하나의 ledger로 고정한다. 기존 appId·설치 경로·userData 계약을 유지한다.
2. 격리 NSIS 프로필에서 beta.16(필요 시 beta.15부터) 합성 일정·할 일·메모·Finance·학교/설정·위젯 배치를 준비한다. 같은 beta.16 수동 교체와 구분하여 beta.17의 실제 update-service 감지→동의→다운로드/진행률→검증→설치→재실행을 시험한다.
3. 계정/Google 복원은 같은 Windows 사용자·DPAPI 경계에서 검증한다. 인증 파일을 다른 PC로 무단 복사하지 않는다. Native dialog·DPI·프로세스 종료도 별도 확인한다.
4. 취소/네트워크 중단/손상 파일/위조·만료 manifest/잘못된 게시자/NSIS 실패/재실행 실패를 격리 fixture로 시험한다. 검증 실패 시 기존 실행본·자료를 보존하고 성공이라고 표시하지 않는다.
5. 구매 초안/생기부 등 세션 자료와 Newsletter의 기존 pending guard를 구분한다. 현재 앱 종료/업데이트가 Finance·구매·생기부의 모든 dirty 상태를 수집하는 것은 아니다. 기존 모듈별 close/confirm guard를 업데이트 전 승인 확인에 연결하고 취소 시 앱/입력을 유지하는 검증이 필요하다. 모든 모듈이 autosave된다고 약속하지 않는다. 승인 전에는 미저장 작업을 저장/명시적으로 정리하고 업데이트를 보류할 수 있어야 한다.
6. 설치 실패 시 원본 프로필 보존·검증된 복구 설치본·진단을 사용한다. raw DB/키 rollback이나 버전 high-watermark 우회는 금지한다. DB 호환성 확인 없이 임의 downgrade하지 않고 필요한 경우 상위 복구 패치를 사용한다.

위 계획과 실제 실행은 구분한다. 운영 feed·최고 버전 watermark·현재 계정·자료를 이 단계에서 변경하지 않았다.

## 별도 후속 개발 등록

- [#35 일반판 전체 암호화 백업·복원](https://github.com/school-health-hub/BOGUNON_DESK/issues/35)
- [#36 구매 도우미 초안 영구저장](https://github.com/school-health-hub/BOGUNON_DESK/issues/36)
- [#37 제작소 이미지 재연결](https://github.com/school-health-hub/BOGUNON_DESK/issues/37)

기존 조사와 재사용/제외 경계를 각 이슈에 인계했다. 이번 시각 보완에서 구현하지 않았다.

## 남은 NOT RUN / 승인

실제 Windows Electron/네이티브 창 제어·DPI125/150·다중 모니터·파일 대화상자·DPAPI/계정 복원·live Calendar·실제 NSIS 상위 업데이트/실패 복구는 NOT RUN. 사용자 최종 시각 승인 전 패키징과 공개/운영 적용은 HOLD다.
