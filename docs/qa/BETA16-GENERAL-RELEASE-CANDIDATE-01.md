# beta.16 일반 공개 후보 — 출시 전략 분리 및 Windows 검수
기준일: 2026-12-07 KST. 최종 판정: **CONDITIONAL — 일반판 검수 후보 준비 완료, 공개 승인 대기**.
Google Calendar 승인 대기를 이 일반판의 선행 조건으로 두지 않는다. 공개 Release·main 병합·기존 Draft 교체는 실행하지 않았다.

## 소스 구성
| 구분 | 고정 SHA / 처리 |
|---|---|
| 기존 일반판 제품 | `0d3082963fa3914cfc605220a832f189cab0fbf4` |
| 준비 기준 브랜치 | `release/public-github-beta16-prep` / `00c92b51b50b11a4ebb2485faa377f42e6e8b5de` |
| Starter Preset | `adb56361b0313d331f081bac47812e08226c49df`의 4개 위젯·안내창 변경을 선별 |
| 추가 Starter 보완 | 작업 중 확인된 `74ea4fb520252498e173b3f51cf2b869350bb6ee`의 Dock 홈·최소화 복귀를 선별. 기존 일정 미저장 확인은 유지 |
| **새 제품 Source** | **`923693281119416156881542132a9d5aaa47c80b`** |
| 후보 브랜치 | `release/beta16-general-no-google` |
| 최종 Windows QA controller | `ccbfa8d2ed5ca37e129de461b643663deb86460a` — 제품 파일은 Source 9236932와 동일, 패키지 재사용 |
| 동결한 OAuth 심사 후보 | `codex/google-oauth-review-prep-01` / `a0e9486e8b702abf74826e42821aadf6c91c3a54` |

Starter 브랜치는 Store 계열에서 파생되어 있어 전체 병합하지 않았다. 일반판을 기준으로 필요한 변경만 재구성했다. Store의 Finance 제외·별도 저장 경로·백업 시스템은 가져오지 않았다.
[제품 변경 비교](https://github.com/school-health-hub/BOGUNON_DESK/compare/00c92b51b50b11a4ebb2485faa377f42e6e8b5de...923693281119416156881542132a9d5aaa47c80b).
보고서/QA controller의 HEAD와 제품 ASAR에 내장된 Source SHA는 별개다.

## Google Calendar 제외
- `calendar-release.ts`의 불변 capability를 false로 고정. 사용자 설정이나 환경변수로 활성화하지 않는다.
- Main에서 Calendar Vault/cache, OAuth transport/service, Calendar IPC를 생성·등록하지 않는다. 종료 시 기존 Google 데이터를 삭제하지 않는다.
- Main 창과 Palette의 sandbox preload 모두 인증·조회·쓰기 Google bridge를 노출하지 않는다. sandbox preload에 로컬 require 의존성을 추가하지 않았다.
- Renderer의 상태 조회, focus/online/session-change 재조회와 polling을 시작하지 않는다.
- 설정·위젯 연결 버튼·Google 저장 대상·미연결 안내를 제외한다. 기존 Google 캐시를 로컬 일정으로 표시하거나 이전하지 않는다.
- 빌드에서 Google 제품 OAuth 입력을 거부하고 `google-calendar-product-oauth.json`을 ASAR에서 제외한다.
- BOGUNON 계정의 기존 Google 로그인, Gemini, YouTube는 제거하지 않았다. PKCE/state/nonce·DPAPI 구현과 심사 브랜치의 코드·설정은 변경하지 않았다.

실제 패키지에서 Google IPC 0개, 세 bridge undefined, OAuth 설정 파일 없음이 확인됐다. 합성 credentials.bin/cache sentinel은 재실행 후 바이트가 유지됐다.
Google Auth Platform의 External/Production 및 심사 제출 상태는 12월 7일 사용자 제공 사항이다. 콘솔 재검증·설정 변경은 하지 않았다. 이 후보에는 실제 Google Calendar 로그인을 제공하지 않는다.

## Starter 및 보호 범위
기본 Desktop Palette: 날짜·시계, 오늘 일정 요약, 오늘 할 일, 월간 달력 4개. 최초 실행에서는 기존 창을 안내 전용으로 사용하며 전체 업무 화면을 뒤에 렌더하지 않는다. 계정 연결은 선택 사항이다.
기존 위젯 geometry·Dock·일반판 appId/userData·Task/Event·BOGUNON 일정·개인 Inventory·Finance·공문/출력 저장 계약을 유지한다. SCHOOL WORKSPACE 운영 Gate는 변경하지 않는다.

주요 변경 파일:
- Main/bridge: `main/main.mts`, `main/desktop-surface-controller.ts`, `preload/preload.cts`, `preload/palette-preload.cts`, 관련 desktop/palette protocol.
- 화면: `FirstRunOnboarding.tsx`, `P0App.tsx`, `SurfaceSettings.tsx`, `GoogleCalendarRuntime.tsx`, `LocalCalendarPanel.tsx`, `palette/PaletteApp.tsx` 및 layout helper/CSS.
- 공통 위젯: `src/widgets/CalendarWidget.tsx`, `TodayTasksWidget.tsx`, `src/styles/dashboard.css`.
- 패키징: `builder.json`, `scripts/electron-p0/build.mjs`. QA는 `scripts/release/beta16-general-*` 및 기존 Starter workflow를 사용한다.

Finance 엔진·IPC/저장 구현, 로컬 Task/Event 저장 구현, Google OAuth/Vault 코어, QuickMemoSurface, native 소스, 업데이트 config는 변경하지 않았다.

## 발견 및 수정
1. **실제 UI 결함, 1회 최소 수정:** 위젯을 이동하면 canonical starter 판정이 해제되고 작은 창의 세로 쌓기 CSS가 적용되어 위치/크기 조절이 시각적으로 깨졌다. Dashboard의 두 responsive selector가 Desktop Palette 전체를 제외하도록 수정했다. 일반 업무 창의 반응형 동작은 유지한다. 실제 마우스 이동·크기 조절·저장·재실행 회귀 PASS.
2. Starter 원격의 Dock 홈 보완을 선별했다. 기존 창을 재사용하고 최소화 시 restore한다. 새 창 생성이나 위젯 초기화 없음.
3. QA 지원 수정: 일반판 Finance API의 실제 namespace 확인, 위젯의 같은 이름 버튼과 일정 편집기 버튼을 구분하도록 테스트 범위 제한.
4. native 재사용 지원: manifest가 있는 CLI와 없는 CLI를 구분하고, 승인 manifest와 일치하는 Git-equivalent 줄바꿈 11개를 복원했다. Git index/HEAD 동일성과 strict native provenance 검사를 통과했다. 검사를 삭제하거나 완화하지 않았다. 실행 단계의 evidence 환경변수 전달도 수정했다.
5. QA만 수정: 비모달 일정창은 포커스가 밖에 있으면 Escape로 닫히지 않는다. 저장 ACK 전에/포커스 밖에서 Escape를 보낸 뒤 Dock을 클릭하던 전제 대신, 저장 완료·수정 버튼 활성화 대기 후 실제 닫기 버튼을 클릭했다. 또한 Palette와 업무 창을 혼동하던 최대화 검사를 창 ID로 고쳤다. 제품 재빌드 없이 동일 후보로 재검증했다.

## 검증 결과
| 범위 | 판정 / 근거 |
|---|---|
| 집중 테스트 | **45 PASS / 9 files**, Source 9236932. 시작 안내, 배치/lifecycle, 메모, 로컬 일정 CRUD·실패/취소 보호, Finance preload, Google 차단 |
| Electron 타입 | **PASS**: Main·Renderer·tests strict 검사 |
| Production build | **PASS**: OCR staging, account/instructor/renderer Vite, metadata 생성 |
| NSIS·Portable / ASAR | **PASS**, dirty=false, Source 일치, Google 설정 제외, 일반판 Finance·BOGUNON 설정/기존 업데이트 config 유지 |
| native CLI 5개·OCR | 승인된 기존 일반판 Portable 해시 검증 후 native 재사용. 소스 변경 없음, Record/ChatGPT strict provenance·beforePack runtime graph·offline OCR 계약 PASS. CLI 전 기능 재실행은 반복하지 않음 |
| 독립 최초 안내 / 4개 기본 위젯·Dock | **WINDOWS GUI PASS** |
| 창 규격 | **WINDOWS GUI PASS**: 1280×800, 900×680, 1440×900의 Electron 창 렌더링/가로 넘침/Dock 경계 |
| 이동·크기 변경·취소·저장·재시작 | **WINDOWS GUI PASS** |
| 이전 일반판 프로필 업그레이드 | **WINDOWS GUI PASS**: 실제 Source 0d30829 실행본에서 생성한 격리 합성 프로필의 layout.json 바이트 및 geometry를 새 실행본에서 보존 |
| 로컬 일정 / 대상 구분 | **WINDOWS GUI PASS**: 실제 로컬 저장, DESK 로컬·BOGUNON 온라인 표시, Google 저장 대상 없음 |
| 저장 완료 → 패널 닫기 → Dock 홈 | **WINDOWS GUI PASS**, 강제 클릭 없음 |
| Dock 홈 / 최소화 복귀 | **WINDOWS GUI PASS**: 동일 업무 창 ID 재사용, 정상 복귀 |
| 실제 업무 창 최대화 | **WINDOWS GUI PASS**: isMaximized=true 및 실제 화면 확보 |
| DPI | 해당 업무 창에서 **GetDpiForWindow=96 (100%)**, zoomFactor=1, display scaleFactor=1. OS 설정 변경 없음. **OS 125%/150% NOT RUN** |
| Electron 콘텐츠 확대 | 100%/125%/150% 캡처·Dock 표시 확인. OS DPI 검증과 구분 |
| 종료 / 격리 | **PASS**, 전용 QA root/appData/userData/sessionData/TEMP. 마지막 QA 잔여 프로세스 **0** |
| 실제 서버 / 기타 | 새 Source의 BOGUNON 서버 CRUD·외부 AI·YouTube·학교망 재검증 **NOT RUN**. 기존 실연동 증거는 역사적 근거로 유지. Google Calendar는 의도적으로 제외 |
| 전체 루트/다른 제품 QA | 반복하지 않음. 과거 루트 타입 오류 13개는 참고 기준선이며 이번에 전체 루트 오류 수를 재확인했다고 주장하지 않음 |

Windows 환경은 GitHub-hosted **windows-2025 x64**의 실제 packaged Electron이다. Chromium mock/합성 서버를 실제 서비스 PASS로 사용하지 않았다.
창 규격 테스트와 물리 디스플레이 규격은 별개다. 실제 최대화 검수의 가상 디스플레이 workArea는 1024×720, 업무 창 client bounds는 1024×671이었다.
일반 사용자 운영 프로필이나 실제 학교/학생/금융 자료는 사용하지 않았다. 이전판 업그레이드 검증은 합성 배치 프로필 범위이며 모든 운영 데이터 종류의 마이그레이션 검증을 의미하지 않는다.

## 실행 및 증거
- [제품 빌드·집중 테스트·기본 GUI: 47721738557](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47721738557). 패키징 및 9개 GUI 항목 PASS. **run 전체는 당시 Dock 시나리오의 패널 닫기 전제 때문에 failure**이며 이를 success로 바꾸지 않는다.
- [기본 Windows 화면·native/ASAR/체크섬 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47721738557/artifacts/16017479917).
- [실제 최대화·DPI 증거: 47723361116](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47723361116/artifacts/16017389668). 최대화/DPI PASS, 당시 비모달 Escape 전제는 실패로 보존.
- [최종 닫기·Dock 홈·복귀: 47723669728 — **SUCCESS**](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47723669728).
- [최종 홈 화면 및 재사용/종료 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47723669728/artifacts/16018551924). ZIP SHA-256 `c11c82551330a68da0b55fed45ce24a34301f1dea6ac04bf252920728efb0583`.
- 마지막 두 검수는 **동일 Source 9236932, 동일 EXE**를 해시 검증하고 사용했다. 재빌드·기존 테스트 전체 재실행 없음.

대표 이미지: 첫 artifact의 `01-first-run-independent.png`, `03-four-core-widgets-dock.png`, `04-palette-900x680.png`, `06-saved-widget-move.png`, `07-restarted-layout.png`, `08-prior-version-profile-preserved.png`; 최대화 artifact의 `NATIVE-MAXIMIZED-WORKSPACE.png`; 최종 artifact의 `DOCK-HOME-WORKSPACE.png`.
후보 8fad611c의 편집 실패 이미지는 [이전 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47720517581/artifacts/16017986333)로 보존한다. 최종 Source의 PASS로 바꾸지 않는다.

## 검수용 배포 파일
**제품 Source: 923693281119416156881542132a9d5aaa47c80b**, 버전 2.0.0-beta.16, 일반판, 둘 다 **Authenticode NotSigned**.

| 파일 | bytes | SHA-256 |
|---|---:|---|
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196372283 | `221E9B373115825FBFC6B6C04F888506358A562EB639C24784B383F31E80CFCB` |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214985674 | `FE520498133A575C93AE01E4174929B1047308A022D1943DA7A72B95E0251025` |

[암호화 검수 Artifact 16018435728](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47721738557/artifacts/16018435728).
AES-256-GCM 기존 계약으로 보존. 기존 Secret을 사용하며 평문 EXE·OAuth 값·사용자 Vault를 공개 Artifact에 올리지 않았다.
- Artifact ZIP: 411533534 bytes / SHA-256 `19ad2fec527c0e2f44a7fa6b63f3aaa0e682a30149a9e2b72d6dcc6ef2da8811`.
- 내부 ciphertext: `4162DF689A055D8B04B439BDAC8E1F64A322B11FDF96E0F1E1DA3C5D8D644F5F`.
- 인증된 plaintext ZIP: `096B30F819B17183704863CB445C4C3B995979FD84A06260BA9E29C1CEEDE339`.
- 만료: **2026-12-21 09:28:05 KST**. 검수 보존 기간 내 승인된 보관 방식으로 취급한다.
- 실제 최대화 PNG: SHA-256 `6079435c1acf0de7fdebc4ac8739a5906c7249db5255d5efb0d0b23e8f944a9c`.
- 최종 Dock 홈 PNG: SHA-256 `3d384013c29bee78225131ccfaa9582f526e325d84786ec90029114c0c32f524`.

## 기존 Draft와 차이 / 출시 자료
기존 Draft 468583871, 태그 `desktop-v2.0.0-beta.16`, Source 0d30829, 첨부 8개는 **본문·파일 ID·digest까지 그대로**다. 그 파일에는 기존 Google 제품 OAuth 설정이 포함되어 있으므로 이번 공개 전략의 새 일반판과 혼동하면 안 된다.
새 후보는 Google Calendar capability/OAuth 설정 제외, 안내창·4개 위젯·Dock 보완 및 작은 창 편집 CSS 수정이 포함된다. Finance·일반판 저장 경로·업무 도구·업데이트 config는 유지한다.
`main`은 `b44c6c64995738af13a969352b4ccdac87af16e9`이며 변경하지 않았다. beta.15/latest/자동 업데이트 피드·심사 후보 및 Google 설정·GitHub Secrets도 변경하지 않았다.

출시 자료는 [Release Notes](../release/beta16-general/RELEASE-NOTES.md), [설치 안내](../release/beta16-general/INSTALL-KO.md), [홈페이지 대기 문안](../release/beta16-general/HOMEPAGE-COPY.md)에 준비했다.
Google Calendar는 후속 업데이트 예정으로 표기하고 MY FINANCE/업무 도구/Desktop 개선을 소개한다. 실제 홈페이지·심사 URL·개인정보처리방침·다운로드 링크는 배포하지 않았다.

## 공개 전 남은 승인 및 검증
1. 통합 설계방에서 **Source 9236932 / 위 두 파일 해시 / 실제 화면** 검토·공개 승인.
2. 미서명 beta의 SmartScreen·기관 PC 제한을 수용할 공개 정책과, 기존 Draft/태그/첨부를 어떻게 갱신할지 명시적 승인. 현재 파일은 기존 Draft와 다르며 자동 교체하지 않는다.
3. 서명된 자동 업데이트·실제 설치/업데이트/재설치 데이터 보존, 다른 PC/다중 모니터, OS DPI 125%/150%는 이번 새 Source에서 **NOT RUN**. 기존 근거와 구분하여 관리한다. 이 검수 성공을 정식 배포나 전 사용자 환경 승인으로 확대하지 않는다.

Google Calendar 최종 승인은 이번 일반판의 출시 차단 조건에서 분리했다. 향후 승인·일반 사용자 접근 검증 후 업데이트 버전 번호를 통합 설계방에서 확정한다. MSIX Store는 별도 트랙으로 유지한다.
