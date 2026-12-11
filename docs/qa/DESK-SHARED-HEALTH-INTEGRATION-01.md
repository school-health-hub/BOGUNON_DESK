# DESK 공동 보건실 — 의약품·행사·AED 직접 연계

기준 DESK Source: cd7f900f6c1bc6558b965ecf4b62e4e6e1b9c723.
기준 WEB Production Source(사용자 제공): 1a9433320e9f28708a5c497f5d5bca48d5a02a8b.
새 DESK 제품 Source: c773b028f7d86f3209c8148f97921460853cdec0.
WEB API 확장 Source: 6dec9aaa65f2decb157fc64fb2c0985a6905e5e8, branch feature/desktop-shared-health-api, 인계 HEAD 48bae261760d95d81832524be7a2ea51726c99f3.

## 실제 구현
기존 Soft Mint·6개 메뉴를 유지하고 의약품 관리·행사 보건지원·AED 및 안전점검을 추가했다. 신규 9개 메뉴는 1280×800에서 5열/900×680에서 3열로 배치하며, 본문 하나의 세로 스크롤을 사용한다.
WEB SchoolHealthTools 화면·스키마를 재사용하여 Desktop 목적별 IPC에 연결했다. 운영 브라우저 쿠키 endpoint에 Desktop bearer를 보내지 않는다.

- 의약품: 기존 공동 inventory API의 category=의약품. 같은 school/item/lot/movement, 입고·사용·조정·폐기·유효기간 계약을 재사용한다. 별도 재고 DB나 개인 자료 자동 업로드는 없다.
- 행사: 행사 등록·수정, 준비물 추가, 필요/준비 수량, 준비 상태를 같은 WEB school_ops 데이터에서 처리한다.
- AED: 기기 등록·수정, 배터리/패드/점검일, 안전점검 기록. 강사는 DB 정책의 당일 점검 범위만 사용한다.
- 개인 원본: 서버 소유자 sources → fingerprint 미리보기 → 충돌/제외 항목 확인 → 명시적 동의 → commit. 성공 후 개인 원본은 기존 WEB 보관함으로 연결한다. 원본 파일·토큰·가격·Finance를 DESK가 자동 업로드하지 않는다.

## 인증·권한·멱등성
기존 AccountService/DPAPI/로그인/refresh/opaque grant/generation/lease/학교 전환을 유지한다.
Main의 고정 HTTPS origin·credentials:omit·redirect:error 및 sender/arity 검증을 유지한 10개 목적 IPC만 추가했다.
엄격한 WEB health 입력 스키마를 Main과 서버에서 함께 검증한다. 서버는 현재 검증 사용자/선택 학교/활성 멤버십·이용기간을 확인한 뒤 기존 sessionCommand를 재사용한다.
status/read/preview_import는 읽기, 7개 쓰기는 외부 requestId와 내부 request를 일치시켜 기존 durable receipt에 연결한다. 자동 재전송/임의 RPC/클라이언트 role·claims 주입을 허용하지 않는다.
강사 inventory는 서버의 최신 school refresh permissions로 inventory.read/use를 별도 확인하고 관리/입고/정정/폐기 권한을 추가하지 않는다. 최종 SQL/RLS도 기존 계약을 재검증한다.
불확실한 저장·충돌은 성공 표시/재저장을 차단한다. 명시적 최신 조회 이후 이전 생성 폼을 닫아, 기존 요청이 다른 UUID로 그대로 재전송되지 않게 했다.
학교/역할/epoch 변경 시 화면을 분리·폐기하고 늦은 응답을 적용하지 않는다.

## 검증 구분
- WEB: 48 PASS, lint/typecheck/Production build PASS, Actions 48702829512. 실제 loopback HTTP·서명된 합성 Auth·기존 DESK Main transport를 사용했다. business DB port는 합성이며 Hosted/실계정 쓰기 PASS가 아니다.
- DESK: 11 PASS, Main/Preload/Renderer 및 테스트 TypeScript/Production build PASS, 실제 Windows 신규 GUI 12 PASS, Actions 48704440550.
- 이전 Source cd7f900의 Windows GUI 17 PASS는 역사적 증거로 재사용한다. 새 Source의 전체 GUI/운영 PASS로 승계하지 않았다.
- 기존 LOCAL SQL 55 PASS 재사용. 운영 SQL/DB 조회·재설치·활성화, 실제 사용자 자료 이전은 수행하지 않았다.
- 새 운영 Auth/Hosted 실제 자료 CRUD, 실제 OS DPI 125/150%, 다중 모니터는 NOT RUN.

## 수정·경계 보완
타입 추론 보완, inventory 기본 capabilities 누락 시 명시적 permission 실패를 fail-closed 처리, 신규 Main validator의 ASAR 파일 목록 추가 및 기존 Vite로 자체 포함 번들 생성, 불확실/충돌 저장 후 재조회·새 의도 처리.
추가 npm 의존성/새 Secret/새 DB/Google OAuth 변경은 없다.

## 실제 Windows 증거
[신규 기능 집중 Windows Actions 48704440550](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48704440550) · [PNG/JSON/SHA256SUMS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48704440550/artifacts/16481844347)
- Source `c773b028f7d86f3209c8148f97921460853cdec0`, Controller `47c9480383e864f1aed631b18cf33bdd842abde0`.
- 신규 GUI **12 PASS**, 정상 종료. 원본 PNG **10장**, 900×680/1280×800 신규 3개 메뉴, 불확실 저장, 가져오기 동의, 강사 제한, CLOSED 상태.
- 실제 Windows Electron 창/마우스 조작을 사용했다. 합성 목적 IPC/학교 데이터이며 실제 운영 자료·로그인 검증이 아니다.
- 증거 ZIP SHA-256: `403c87705fc250ca7f4bb810ef619fed08c53c60572ecaaa65cb66eefe65dfd3`.
- 만료: **2027-01-10 12:18:04 KST**.

1280×800 실제 화면(합성 학교):
![공동 보건실 1280](evidence/shared-health/health-1280.jpg)

900×680 실제 화면(합성 학교):
![공동 보건실 900](evidence/shared-health/health-900.jpg)

JPEG는 같은 Windows 실행의 미리보기이며 원본 PNG와 파일별 SHA256SUMS는 위 증거 Artifact에 있다. 작은 창은 고정 헤더/메뉴 아래 본문 스크롤 1개로 사용하며, 실제 OS DPI 변경 검증과 구분한다.

## 최종 패키지
[최종 Windows Actions 48707447612](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48707447612) — **SUCCESS**.
Source `c773b028f7d86f3209c8148f97921460853cdec0`; Controller `9c1237e889d60664178872425ae0672d1c07c570`; dirty=false.

[암호화 NSIS·Portable](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48707447612/artifacts/16484281933)
- 만료: **2026-12-25 12:45:15 KST**
- 다운로드 ZIP: **411511408 bytes**
- 다운로드 ZIP SHA-256: `63a9de3d819f52d6e74c24e8b38166ae7832edbe9c4a8632b97d8b4a21b31a6f`
- candidates.zip.bogc SHA-256: `74DCCE1C0B6F116327BF7D3BFD2234BD2C3A659CA9A336C1CA10B826E0542356`
- 인증 후 ZIP SHA-256: `B75D4ADC5268FDF25C781175A115B78A82D084D26ED66D276C5B534376977416`
- 기존 BOGC01 AES-256-GCM/scrypt/AAD/2-pass 인증 복호화 계약 재사용. 평문 EXE·프로필·DPAPI Vault·토큰·암호는 업로드하지 않았다.

| 파일 | 크기(bytes) | SHA-256 |
|---|---:|---|
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196226862 | `E2B3E4F10A7613ADE950A7DF97FE0EEAB4AE26FA88E77599962D61F215E287DA` |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 215227763 | `74E4C050EC14A875E26CD0613A0351D6DEE028D77E9F4FE3E4023FA7F4A08689` |

두 실제 내장 ASAR는 staged ASAR와 일치하고 Source/dirty=false, 활성 Desktop Gate, 고정 HTTPS origin/redirect:error/credentials:omit, Finance/native5/OCR/기존 업무 도구 및 Google Calendar 제외를 검증했다.
새 workspace-health-protocol.js가 두 패키지에 포함되고 외부 npm 의존성 없이 독립 로드되는 점, 10개 허용 목적/입력 거부/응답 kind 검증, Preload health 목적 경로를 검사했다.

[패키지 시작·보안·무결성 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48707447612/artifacts/16485245920)
- Portable에서 추출한 실제 실행 파일 시작 PASS, 같은 Source 확인 PASS, health Preload PASS, 로그인 없는 요청 UNAUTHENTICATED 차단 PASS.
- 정상 종료 PASS, Main 프로세스 exit code **0**. 별도 OS 전체 잔여 자식 프로세스 열거에 의한 0개 판정은 NOT RUN.
- 증거 ZIP SHA-256: `00097696c2c4aaa5df1dd350d33949237e070cda1e76cdead9b02c280f0d3375`; 만료 **2027-01-10 12:45:22 KST**.
- CANDIDATES.json의 packagedStartup은 암호화 시점의 “NOT RUN AT SEAL”이다. 이후 같은 실행의 HEALTH-PACKAGE-BOOT.json에서 **PASS**를 확인했다.
- NSIS 설치/업데이트 및 Portable 자가압축 wrapper 자체 실행은 반복하지 않았다. 내장 실행 파일과 같은 ASAR를 검증했다.
- 두 EXE는 **NotSigned QA 후보**이며 공개 배포 승인이 아니다.

### 패키징 도구 오류 및 재개
기능/API 통합 완료 전 중간 패키지는 만들지 않았다. 통합 이후 동일 제품 Source로 세 차례 실행했다.
첫 실행은 패키지 생성/ASAR 검사 후 QA 추출 경로 환경변수 전달에서, 두 번째는 시작 검사 후 폐기된 Playwright 객체의 종료 상태 조회에서 실패해 결과 전달을 보류했다.
제품 코드/Source를 바꾸지 않고 QA 경로 전달, 종료 전 ChildProcess 참조 확보, 예외 시 결과 기록, 암호화 Artifact 선보존 순서만 보완했다.
최종 실행 성공 및 위 한 세트만 유효 후보로 인계한다. 기존 실패 증거는 각 Actions에 보존했다.
기존 17개 GUI·전체 DB/브라우저 QA는 재실행하지 않았으며, 패키징 시 11개/12개 동일 Source 증거를 확인해 재사용했다.

## 변경 파일
- electron-p0/builder.json
- electron-p0/main/workspace-desktop.ts
- electron-p0/preload/preload.cts
- electron-p0/renderer/DesktopWorkspaceHost.tsx
- electron-p0/renderer/SchoolHealthTools.tsx
- electron-p0/renderer/medication-inventory-bridge.ts
- electron-p0/renderer/workspace-mint.css
- electron-p0/tests/workspace-health-runtime.test.ts
- electron-p0/tests/workspace-health.test.tsx
- electron-p0/workspace-desktop-protocol.ts
- electron-p0/workspace-health-protocol.ts
- electron-p0/workspace-web-protocol.ts
- scripts/electron-p0/build.mjs
- scripts/qa/workspace-health-prepare.ps1
- scripts/qa/workspace-health-windows.mjs
- .github/workflows/desktop-starter-preset-qa.yml (기존 workflow 재사용)
- scripts/qa/workspace-health-package-inspect.mjs
- scripts/qa/workspace-health-package-smoke.mjs
- 본 보고서·실행 결과·실제 Windows 미리보기

기존 WorkspaceHome, 위젯 geometry/QuickMemo, 개인 Task/Event/Inventory/Finance 저장소, account-service/network/기존 Main transport, Instructor 계산·출력 코드는 변경하지 않았다. WEB 변경은 Desktop 계약·목적 dispatch·검증과 배포 인계뿐이며 SQL/Auth/기존 WEB 화면 변경은 없다.

## Cloud C 배포 인계 및 남은 범위
[WEB 인계 문서](https://github.com/sungandi86-max/bogunon/blob/48bae261760d95d81832524be7a2ea51726c99f3/operations/workspace/shared-health/DESKTOP-HANDOFF.md)
- WEB 서버 Source: `6dec9aaa65f2decb157fc64fb2c0985a6905e5e8`.
- WEB 브랜치: feature/desktop-shared-health-api; 문서 HEAD `48bae261760d95d81832524be7a2ea51726c99f3`.
- 기존 운영 Source 1a943332의 Desktop allowlist에는 health가 없어 **이 API 확장 Source의 Cloud C Production 배포가 필요**하다.
- 기존 환경설정·syd1·운영 도메인·approved-production 설정을 보존한다. 새 Secret/환경변수/SQL 설치·활성화는 필요하지 않다.
- 기존 로그인/OAuth 설정을 다시 변경하거나 반복 인증으로 해결할 항목이 아니다.
- 이 작업은 Production 배포를 실행하지 않았다. 배포 후 승인된 기존 계정·학교의 status/read, 역할별 기능과 실제 공동 데이터 반영을 별도로 확인한다.
- 실제 운영 쓰기·개인 원본 이전은 승인된 합성 데이터 및 자료 소유자 동의 범위에서만 진행한다.

**CLOUD DONE**: 서버·DESK 구현/집중 테스트/실제 Windows 합성 GUI/패키지·시작/암호화 보존 완료.
**CONDITIONAL**: Hosted 직접 연계 최종 판정은 Cloud C API 확장 배포와 승인된 실계정·공동 자료 확인 이후다. Hosted CRUD/실제 원본 이전은 **NOT RUN**.
main/기존 beta.16 후보/OAuth 심사/기존 Soft Mint 브랜치/운영 DB/공개 Release는 변경하지 않았다. 로컬 빌드·학교 PC 작업도 수행하지 않았다.
