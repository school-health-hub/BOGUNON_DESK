# BETA.18 — SUDARI + NEWSLETTER 실제 선별 통합

2026-12-12 KST. 작업 브랜치: integration/beta18-sudari-newsletter. Windows 설치본/사용자 환경 설치/배포는 HOLD.

## 기준과 선별 대응

기준: cce545a90c75c54891f8ed285b129ceb4c7df174 (제품 준비 21fb635f935bc839cfe7ee2cd85c068bed624f2c 포함).

| 기능 | 원래 제품 Source | 증거 HEAD | 반영 방식 |
|---|---|---|---|
|SUDARI|5c5c65a8fa10811de5d9b96d81b0df2f5ecd64ef|100a20d598a1507fed9d9ee1a9d316159b9e6710|제품 변경 21개 파일(공식 PNG 9종 포함) 선별. Main 공통 파일만 의미 단위 결합|
|NEWSLETTER|6cbe7b339cf70e89a61a61972de56ada62c5fb7c|5956077299a54ead1f4635ecdb9cb9cea8a0ac3f|해당 단일 제품 커밋의 16개 파일 선별. 저장소/IPC/Renderer 보호만 최소 보완|

원본 독립 증거: [SUDARI](https://github.com/school-health-hub/BOGUNON_DESK/blob/100a20d598a1507fed9d9ee1a9d316159b9e6710/docs/sudari/README.md), [완성 이미지](https://github.com/school-health-hub/BOGUNON_DESK/blob/5956077299a54ead1f4635ecdb9cb9cea8a0ac3f/docs/qa/newsletter-finished-images/README.md). 독립 증거 전체를 재생성하거나 이전 디자인 변경을 소급 승인하지 않았다.

SUDARI는 beta.17 HEAD의 직접 후손이었다. NEWSLETTER 공통 조상은 21fb635…이며 뒤의 beta.17 업데이트 준비 보고서를 덮어쓰지 않았다. branch 전체 merge/cherry-pick이 아닌 기존 blob과 승인 patch의 선별 반영으로 통합했고 부모는 beta.17 기준 HEAD다.

## 제품 범위와 제외

SUDARI: opt-in, 표시/숨김/위치/크기/일시 중지 저장, 고정 문구 알림, 기존 Task·Calendar·D-Day와 중복 방지, 클릭 메뉴. 개인정보나 업무 제목을 말풍선·중복 방지 원장에 저장하지 않는다. Windows shell 전체화면 감지는 신규 알림 후보 시점에만 조회하며 실패 시 표시를 억제한다.

NEWSLETTER: 완성 PNG A4 1장+카드 7장, SHA 기반 원본 보관, 페이지별 교체/비교/새 revision 복원, 명시적 승인, 미승인 PNG/PDF 출력 차단, 재실행 보관. 외부 AI에서 제작한 완성 이미지를 가져오는 경로이며 직접 이미지 생성 API가 아니다. 기존 Scene 편집기와 저장 schema를 유지하고 자동 변환하지 않는다.

제외: 88b73190…의 이전 Skill Master 렌더링 및 관련 테스트 변경 전부. src/newsletter/rendering/은 기준 HEAD와 동일해야 한다. 이전 디자인 비교/미승인 기록은 원래 브랜치에 보존한다. 계정, OAuth, 학교 주소, Task/Calendar 데이터 계약, Modern Rose C안, Dock/Launcher, 운영 설정/manifest/feed는 변경하지 않는다.

Electron package만 2.0.0-beta.18. root/Tauri/Store 버전은 유지. 버전 증가가 배포 승인이나 서명 완료를 의미하지 않는다.

## Main·IPC·종료 결합

main.mts의 import·설정 초기화·IPC 등록·종료를 의미 단위 결합했다. SUDARI Palette sender 검증과 NEWSLETTER 소유 Main frame 검증은 유지한다. 일반 preload와 Palette preload를 서로 교체하지 않는다.

- SUDARI sudari.flush()를 정상 종료 대기에 포함한다.
- FinishedNewsletterStore는 등록/교체/승인/복원/출력/조회 큐의 pending 상태와 flush()를 노출한다. 실패한 작업도 pending을 해제하되 원래 오류 결과와 저장 자료를 유지한다.
- 정상 종료·업데이트 보호는 기존 Renderer 동의 경로를 유지하고, Main 작업 진행 중 및 동의 응답 직후 pending이면 fail closed 한다.
- 종료·설치 준비 중 신규 finished IPC를 CONFLICT로 차단한다. sender 검증을 먼저 수행하므로 종료 조건으로 권한 검증을 우회하지 않는다.
- Finished UI의 파일 선택/등록/출력 pending을 기존 UpdateWorkGuard에 등록한다. 기존 NewsletterStudio closeRequest/onPendingChange 경로와 Scene의 미저장 보호를 유지한다.
- 자동 저장되지 않은 선택 파일을 임의 폐기하거나 작업 성공으로 보고하지 않는다. 모든 이전 Scene/일반판 자료의 자동 백업·복원을 새로 제공하지 않는다.

## 설치본 없이 패키징 계약 보완

1. builder.files에 finished-newsletter-protocol.js 추가. 기존 task-links.js 유지.
2. 기존 lockfile의 pdf-lib 1.17.1과 전이 의존성을 finished-newsletter.js 안에 번들링한다. 기존 SettingsStore/protocol 모듈 정체성은 external로 유지한다. 별도 신규 npm 버전/lockfile 변경 없음.
3. 기존 소식지 AI Main 5개 모듈과 newsletter-ai-protocol의 Zod bare import도 확인했다. 기존 zod 4.6.7을 newsletter-zod.js 하나로 번들링하고 명시한 emitted 파일의 import만 연결해 ZodError 정체성을 보존한다. schema/AI 소스 로직은 변경하지 않는다. builder whitelist에도 해당 런타임을 포함한다.
4. 기존 build.mjs의 Main 출력 이후 같은 번들 단계를 연결한다. NSIS/Portable은 생성하지 않는다.
5. 실제 electron-builder matcher로 staged 파일을 선택하고 Main/preload emitted import graph를 검사한다. 상대 runtime 파일 누락·출하되지 않는 bare import를 거부한다.
6. 실제 번들 모듈 import와 공식 캐릭터 PNG 9종의 Renderer 산출물 원본 SHA 일치를 확인한다. 타입 전용 SUDARI protocol의 실제 emitted 참조 유무를 검사하며 불필요한 파일을 무조건 추가하지 않는다.

## 검사 및 캡처 해석

통합 workflow는 이 브랜치에서만 실행한다. 기존 pinned checkout/setup-node, 원래 npm lockfile을 사용한다. Guardian 자원 확인 후 Main·Renderer·테스트 타입, 변경된 저장소/IPC/guard 회귀, 통합 Renderer build와 emitted dependency 검사만 수행한다. Rust/native helper 빌드·ASAR·EXE·installer 생성·기존 전체 QA는 실행하지 않는다.

제품 React 화면을 Chrome에서 실행한다. SUDARI는 실제 Palette, 제작소는 실제 NewsletterStudio를 사용한다. Preload·업무·이미지·출력 응답은 합성이다. Renderer의 승인/출력 화면을 네이티브 승인/실제 파일 출력 PASS로 해석하지 않는다. 실제 Main 저장소/PNG/PDF 동작은 집중 테스트, Windows 설치/파일 대화상자는 별도 검증이다.

Dashboard preset 독립 실패는 기존 기준에서도 재현된 이력으로 분리한다. NEWSLETTER 전체 테스트 타입 이력의 finance-provenance 오류는 Cloud 도구 모음에 app-builder-lib/out/fileMatcher.js가 없었던 것과 연관 implicit-any였다. 통합의 원본 npm ci 결과와 혼동하지 않으며, 독립 문서에 있던 오류를 근거 없이 제품 신규 회귀로 분류하지 않는다.

## 실제 Windows 잔여 항목

통합 설치본 기준 모두 NOT RUN:
- 투명 합성/클릭 통과, 실제 DPI/다중 모니터, Dock·작업표시줄 경계, 외부 전체화면, 절전 복귀·중복 알림, CPU/RAM 비교.
- SUDARI 메뉴에서 실제 공문 입력/최종 저장, 업데이트 확인과 미저장 보호·정상 종료.
- Windows 네이티브 파일 선택, 승인창, 8페이지 등록·교체·비교·복원, 원본 폴더 이동 후 재실행, PNG/PDF 저장/취소, 기존 Scene 보호.
- NSIS 설치·상위 버전 업데이트·계정/DPAPI 복원.

사용자 통합 시각 승인 후 별도 승인된 단일 Windows 후보로 SUDARI-03C + NEWSLETTER smoke를 합친다. 로컬 독립 재패키징은 하지 않는다. Guardian 확인과 합성 profile을 사용한다. beta.17 서명/출시 준비는 독립 유지하며 이 작업이 기존 서명 blocker를 해소한 것은 아니다.


## 최종 통합 판정 및 원격 Source

**코드 선별 통합 완료 / Cloud 집중 검사 PASS / 사용자 시각 승인 및 실제 Windows 통합 QA 대기(CONDITIONAL). 패키징·설치·배포 HOLD.**

- 최종 검수 Source: **9a466befb6cce4565ce16836aa7f55566f5e2851**.
- 최종 제품 빌드 계약 변경: **9c699b588c7557f55c1eccf5f12af8485331dddb**. 이후에는 QA 검사/캡처 경로만 변경했다.
- 통합 Renderer 증거 HEAD: **6e6674ba950e4cf81052bb2d864486a87a4d78d9**. 이 보고서를 추가하는 커밋도 제품 변경이 없는 문서 커밋이다.
- [기준 대비 실제 변경 파일](https://github.com/school-health-hub/BOGUNON_DESK/compare/cce545a90c75c54891f8ed285b129ceb4c7df174...9a466befb6cce4565ce16836aa7f55566f5e2851). Source/QA 파일 합계 52개(캐릭터 PNG 9종 포함).
- 원격 최종 HEAD는 이 보고서를 포함한 최종 커밋이며 완료 응답에도 별도로 제공한다.

### 실제 검사 결과 및 재사용 출처

|항목|결과|출처·해석|
|---|---|---|
|Main/Preload strict TypeScript|PASS|Main의 실제 emitted 출력 생성. 최종 런타임 검사 Source 5b240f88…까지 통과|
|제품 Renderer / 전체 테스트 TypeScript 프로젝트|PASS|원래 lockfile의 npm ci 환경. 독립 브랜치의 도구 모음 오류는 이번 원본 의존성 설치 환경에서 재현되지 않음|
|변경 저장소·IPC·종료/업데이트 guard|**24 PASS / 3 files**|[Actions 48986617763](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48986617763), Source 0743ac6e39bc736d12c6a661ca0bc02ac4e66d2e. 해당 run 전체는 뒤의 QA staging 실패로 실패했으나 테스트 단계는 성공. 후속 Source에서 이 테스트 대상 TS/TSX는 바뀌지 않아 재사용|
|원래 의존성 및 보호 경로/whitespace|PASS|root manifest/lockfile, config, 기존 Skill Master·OAuth·계정 Vault·C안 CSS·native 소스 불변 검사|
|PDF·Zod 번들 + 제품 Renderer build|PASS|[Actions 48987930757](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48987930757), Source 5b240f88b95723f309711f7ec8ff8a0191313ed9. run 전체는 이후 캡처 경로 오류로 실패했으나 해당 build/runtime 단계는 성공|
|실제 builder matcher + emitted graph|**173 modules PASS / bare npm dependency 0**|finished protocol·task-links·신규 Main·newsletter-zod 포함. 타입 전용 SUDARI protocol은 runtime 참조 없음|
|체크아웃 밖 격리 runtime|PASS|선택된 emitted 파일을 새 임시 폴더에 복사하고 package type만 지정. npm 모듈 없는 이 경로에서 실제 Store의 합성 PNG 등록·명시적 승인·PDF 생성·flush 성공. 해당 임시 폴더만 정리|
|공용 Zod 정체성|PASS|emitted newsletterAiBaselineSchema의 오류가 같은 공용 z.ZodError 인스턴스인지 확인|
|공식 캐릭터 PNG|**9종 SHA 일치**|실제 최종 Renderer asset bytes와 승인 제품 원본 비교. [재사용 runtime 결과](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/RUNTIME-REUSED.json)|
|통합 제품 Renderer|PASS|[Actions 48988157001](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48988157001), Source 9a466bef…; 기능 비활성화 시 캐릭터 없음/기존 위젯 4개 유지, 활성 알림·메뉴·설정, 제작소 대표 흐름. 페이지 오류 0|
|Windows native Electron / 파일 선택 / DPI / 설치|**NOT RUN**|Windows runner의 Chrome 캡처와 구분. 패키징 금지 준수|

24건은 기존 완성 이미지 저장소 관련 18건 + 새 queue/pending/IPC 종료 gate 3건 + 새 UI UpdateWorkGuard/닫기 취소 1건 + 기존 guard 회귀 2건이다. 독립 SUDARI 집중 9건, NEWSLETTER 35건 및 Linux 실제 Electron 10건의 원래 증거는 별도로 보존·재사용하며 통합 Windows PASS로 합산하지 않는다.

런타임 PASS Source 5b240f88… → 최종 검수 Source 9a466bef…의 차이는 QA workflow/Windows 캡처 경로 두 파일뿐이다. 제품 파일은 동일하다. 최종 캡처 job에서 기존 타입/단위/번들 검사를 다시 실행하지 않은 이유다.

### 대표 제품 화면 8장

[통합 갤러리](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/README.md)

1. [Modern Rose Palette + 긴급 알림](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/01-integrated-palette-sudari.png)
2. [수다리 클릭 메뉴](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/02-sudari-menu.png)
3. [수다리 표시 설정](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/03-sudari-preferences.png)
4. [제작 방식 선택](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/04-newsletter-choice.png)
5. [완성 이미지 8페이지](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/05-finished-eight-pages.png)
6. [이미지 교체·버전 비교](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/06-replacement-comparison.png)
7. [현재 버전 승인·출력 UI](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/07-approved-output.png)
8. [기존 Scene 편집기](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/08-existing-scene.png)

Palette 1440×900 / 제작소 viewport 1280×800(긴 내용은 full-page 캡처). 8장을 직접 열어 캐릭터/메뉴/설정과 관리/비교/승인 상태·Scene 접근을 확인했다. 기존 Scene의 디자인과 빈 원고 출력 차단 메시지를 그대로 유지했다. 사용자 시각 승인을 대신하지 않는다. 작은 창 및 실제 OS DPI 품질 승인으로 확대하지 않는다.

제작소 이미지와 SHA 표시는 **합성 Renderer fixture**다. 실제 원본 SHA/PNG/PDF 무결성은 위 Main 테스트와 격리 emitted runtime 검사에 근거한다. 화면 속 출력 성공 문구는 합성 bridge 응답이며 OS 파일 출력 성공 근거가 아니다.

### Artifact

- [캡처 Artifact 16622717221](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48988157001/artifacts/16622717221): 1,466,122 bytes, SHA-256 **87e97ccbba62ec4b3f0385849ecf818775f103483938c933e9db01d1d27aefa0**. 만료 **2027-01-11 23:55:43 KST**. 합성 PNG/JSON/검사 로그만 포함.
- [runtime 증거 Artifact 16621878934](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48987930757/artifacts/16621878934): SHA-256 **76a6b015e7e1c47b42ff16c56398422131ce6f55565471b4d4cc93f8312ffdce**, 만료 **2027-01-11 23:53:36 KST**.
- [24 PASS 원문 Artifact 16622340401](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48986617763/artifacts/16622340401). 제품/인증정보/사용자 profile은 포함하지 않는다.
- NSIS/Portable/MSIX/ASAR 산출물 및 새 실행본 해시: **NOT RUN / HOLD**.

### 실패 이력과 분류

실패 기록을 삭제하거나 성공으로 바꾸지 않았다.
- 48986617763: 새 QA staging에 기존 shared Main bundling 단계가 빠져 계정 SDK·Zod를 탐지. 원래 shared 단계 재사용.
- 48986867604: 기존 소식지 AI 6개 파일의 Zod bare import 공백 확인. 최소 공용 런타임 빌드 계약 보완. 신규 기능 회귀가 아닌 기존 패키징 공백.
- 48987317968: 새 번들 helper의 virtual entry를 현재 Vite가 해석하지 못함. 실제 파일 진입점으로 수정.
- 48987625025: PDF 라이브러리 JSDoc의 import 예제를 문자열 검사가 오인. 실제 AST import 검사와 격리 실행으로 검증.
- 48987930757: runtime 검사 성공 뒤 Windows URL pathname의 드라이브 중복으로 캡처 실패. fileURLToPath를 사용해 수정.
- 48988157001: 대표 통합 캡처·증거 원격 보존 성공. 앞선 성공 검사만 명시적으로 재사용.

### 보호 확인

작업 종료 시 원격 재확인:
- beta.17: cce545a90c75c54891f8ed285b129ceb4c7df174 유지.
- SUDARI 독립: 100a20d598a1507fed9d9ee1a9d316159b9e6710 유지.
- NEWSLETTER 독립: 5956077299a54ead1f4635ecdb9cb9cea8a0ac3f 유지.

통합 브랜치에만 일반 fast-forward commit/push. main·운영 설정·Google OAuth·운영 DB·Release·업데이트 피드를 변경하지 않았다. 개인 사용자 자료나 실제 계정은 사용하지 않았다. 실제 Windows 설치·상위 버전 업데이트와 최종 시각 승인 전 출시는 HOLD다.

<details>
<summary>실제 변경 파일 52개</summary>

- `.github/workflows/beta18-integration.yml`
- `electron-p0/builder.json`
- `electron-p0/finished-newsletter-protocol.ts`
- `electron-p0/main/desktop-surface-controller.ts`
- `electron-p0/main/finished-newsletter-ipc.ts`
- `electron-p0/main/finished-newsletter.ts`
- `electron-p0/main/main.mts`
- `electron-p0/main/sudari-fullscreen.ts`
- `electron-p0/main/sudari-settings.ts`
- `electron-p0/newsletter-zod.ts`
- `electron-p0/package.json`
- `electron-p0/preload/palette-preload.cts`
- `electron-p0/preload/preload.cts`
- `electron-p0/protocol.ts`
- `electron-p0/renderer/palette/PaletteApp.tsx`
- `electron-p0/renderer/palette/sudari/Sudari.tsx`
- `electron-p0/renderer/palette/sudari/assets/all-done.png`
- `electron-p0/renderer/palette/sudari/assets/focus.png`
- `electron-p0/renderer/palette/sudari/assets/goodbye.png`
- `electron-p0/renderer/palette/sudari/assets/greeting.png`
- `electron-p0/renderer/palette/sudari/assets/idle.png`
- `electron-p0/renderer/palette/sudari/assets/reminder.png`
- `electron-p0/renderer/palette/sudari/assets/success.png`
- `electron-p0/renderer/palette/sudari/assets/update.png`
- `electron-p0/renderer/palette/sudari/assets/urgent.png`
- `electron-p0/renderer/palette/sudari/placement.ts`
- `electron-p0/renderer/palette/sudari/rules.ts`
- `electron-p0/renderer/palette/sudari/sudari.css`
- `electron-p0/sudari-protocol.ts`
- `electron-p0/tests/beta18-finished-guard.test.tsx`
- `electron-p0/tests/finished-newsletter.test.ts`
- `electron-p0/tests/sudari.test.ts`
- `scripts/electron-p0/build.mjs`
- `scripts/electron-p0/bundle-finished-newsletter.mjs`
- `scripts/electron-p0/bundle-newsletter-validation.mjs`
- `scripts/qa/beta18/index.html`
- `scripts/qa/beta18/newsletter.mjs`
- `scripts/qa/beta18/palette.mjs`
- `scripts/qa/beta18/publish.mjs`
- `scripts/qa/beta18/runtime.mjs`
- `scripts/qa/beta18/shared-main.mjs`
- `scripts/qa/beta18/ui.tsx`
- `scripts/qa/beta18/vite.config.mjs`
- `scripts/qa/finished-images/capture.mjs`
- `scripts/qa/finished-images/index.html`
- `scripts/qa/finished-images/native.mjs`
- `scripts/qa/finished-images/run.mjs`
- `scripts/qa/finished-images/ui.tsx`
- `scripts/qa/finished-images/vite.config.mjs`
- `src/newsletter/NewsletterStudio.tsx`
- `src/newsletter/finished/FinishedNewsletterStudio.tsx`
- `src/newsletter/finished/finished-newsletter.css`

</details>
