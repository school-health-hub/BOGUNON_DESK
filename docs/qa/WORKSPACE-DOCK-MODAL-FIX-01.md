# WORKSPACE-DOCK-MODAL-FIX-01

## 결과 — 2026-12-11 KST

두 UI 결함 수정과 집중 Windows 입력 검증 **PASS**, Portable·NSIS 암호화 QA 후보 **PASS**.
실제 운영 계정 로그인·공동 자료 조회·저장은 **NOT RUN / LOCAL QA REQUIRED**이다. API·인증·학교 권한 계약을 변경하지 않았다.

- 기준 제품 Source: `330087589eabf020bb702a660353cc54ef61c9ce`
- 최종 제품 Source: `4fd8e551e3f02917e0031d11227d8ee77641f615`
- 수정 후보 브랜치: `fix/workspace-dock-modal-input`
- 최종 QA controller: `8d28c0ea92001535afa777fbbef4b822242c619c`
- [최종 Windows Actions48678724145 — SUCCESS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48678724145)
- 제품 checkout dirty=false, Windows2025 / Node24
- 후속 문서 HEAD는 위 제품 Source와 구분한다. 정식 integration/main 반영·공개 출시는 수행하지 않았다.

## 확인된 원인과 최소 수정

| 결함 | 실제 원인 | 수정 |
| --- | --- | --- |
| Dock 진입 누락 | Palette 업무 도구 목록과 Main의 허용 PaletteToolId 목록에 우리 보건실이 없었다. 메인 Toolbox에는 기존 항목이 있었지만 Palette→Main 직통 handoff가 연결되지 않았다. | 업무 도구 첫 항목에 우리 보건실 추가. 기존 open-tool Preload/IPC, Main 고정 허용 목록, Renderer runTool 및 toolReady/toolDismissed 경로에 같은 ID 연결. 중간 업무 메뉴나 브라우저를 열지 않는다. |
| 클릭·키보드 입력 차단 | 학교 초기 설정은 workspaceOpen일 때 활성화되도록 suspended 조건이 뒤집혀 있었다. SchoolInitialSetup의 SurfaceDialog가 body root를 inert로 만들었는데, 우리 보건실은 그 root 내부에 별도 s05-overlay로 표시됐다. | 학교 초기 설정과 우리 보건실의 동시 활성화 방지. 별도 overlay 대신 body portal의 공통 SurfaceDialog로 표시하고, 그 모달이 배경 inert·Tab·Escape·포커스 복원을 소유하도록 정리. |
| 보이지 않는 모달의 포커스 차단 | 실제 Windows baseline에서 우리 보건실 z-index1100, 학교 초기 설정 모달700이었다. 화면에는 공동 화면이 보이지만 뒤의 모달이 입력을 소유했다. | 공통 모달의 기존 레이어 정책을 재사용하고 충돌한 별도 레이어를 없앴다. 전역 z-index를 높이거나 inert를 일괄 해제하지 않았다. |
| lazy 화면의 초기 포커스 | 모달 mount 시 lazy 업무 화면의 첫 버튼이 아직 없으면 초기 포커스를 줄 대상이 없었다. | 우선 dialog 자체에 포커스. 지정된 lazy 대상이 준비되면 dialog가 여전히 포커스를 소유할 때만 이동. 사용자가 선택한 다른 컨트롤의 포커스는 빼앗지 않는다. observer는 대상 준비/종료 시 해제. |

실제 Windows baseline에서 `sharedInert=true`, 뒤의 학교 초기 설정 존재, 일반 마우스 클릭 차단을 재현했다.
수정 후에는 **공동 dialog에 inert 조상이 없고, 배경 #root는 inert=true이며, 닫으면 false로 복원**됨을 실제 Electron에서 확인했다. inert 제거 우회가 아니라 입력 소유권을 올바른 모달로 옮긴 것이다.

## 변경 파일

제품 코드6개:
- `electron-p0/palette-protocol.ts` — 기존 PaletteToolId에 school-health-room 추가
- `electron-p0/main/desktop-surface-controller.ts` — 목적별 허용 목록 및 업무 창 제목
- `electron-p0/renderer/palette/PaletteApp.tsx` — 일정 관리보다 위의 첫 직통 버튼
- `electron-p0/renderer/P0App.tsx` — 기존 toolbox 해제 후 공유 화면 진입, modal portal·초기 설정 suspension·ready/dismissed·호출자/Dock 포커스 복원
- `electron-p0/renderer/SurfaceDialog.tsx` — lazy 대상 초기 포커스와 정리
- `electron-p0/renderer/soft-rose.css` — 기존 전체 Workspace 영역을 공통 모달 안에서 유지하는 한정 스타일

Preload의 새 API나 임의 IPC는 만들지 않았다. 기존 `electronPalette.openTool → p0:palette:open-tool → p0:open-tool → runTool` 경로를 재사용하며, Preload 소스는 변경하지 않았다.
`toolReady/toolDismissed` 및 native close 요청에 school-health-room 상태를 연결해 Palette↔업무 창 전환을 완료한다.

집중 테스트/QA 지원:
- `electron-p0/tests/workspace-dock-modal.test.tsx`
- `scripts/qa/workspace-ui-prepare.ps1`
- `scripts/qa/workspace-ui-windows.mjs`
- `scripts/qa/workspace-package-inspect.mjs`
- 기존 `.github/workflows/desktop-starter-preset-qa.yml` 재사용

저장소·API·인증·SQL·권한·사용자 geometry·개인 저장·Finance·업무 도구·Google OAuth 코드는 변경하지 않았다. Soft Rose Glass·Bento Workspace 구성과 기존 Dock 아이콘/저장 형식을 유지한다.

## 집중 검증

| 분류 | 수행 및 결과 |
| --- | --- |
| UI 단위/Preload | 2개 파일 / 5 PASS. 배경 inert 유지·본문 입력·해제·Escape, lazy 초기 포커스, 사용자 포커스 보호, 목적별 bridge 경계·실제 진입 wiring 검사 |
| 실제 Windows baseline | 기존 Source330 Portable 재사용. 학교 초기 설정의 shadow modal, inert 조상 및 일반 클릭 차단 재현 PASS |
| 실제 Windows 수정본 | 기존 Preload/IPC를 통과하는 계정 연결 버튼 클릭·Tab/Enter PASS |
| 실제 Windows 수정본 | 보건 업무로 클릭 → 모달 닫기 → inert 해제 → Dock 포커스 복원 PASS |
| 실제 Windows 수정본 | 설정 닫기 → 우리 보건실 진입·Escape → 잔류 inert/포커스 잠금 없음 PASS |
| 실제 Windows 수정본 | Palette Dock 업무 도구 첫 항목 → 내부 우리 보건실 직통 → ready/dismissed → Palette 복귀 PASS |
| 창 크기 | 1280×800·900×680에서 변경 화면 캡처와 버튼 접근 PASS |
| 타입/빌드 | Electron Main·Preload·Renderer·tests 타입 검사 및 Production build PASS |
| 실제 패키지 | 두 EXE payload의 ASAR Source·dirty=false·Gate·API origin·redirect:error, native5·기존 OCR·Finance·업데이트 config 보존 PASS |
| 인증/운영 서버 | 실제 로그인·학교 권한·업무 데이터 조회/저장 NOT RUN |
| 기타 환경 | OS DPI125/150, 다중 모니터, 물리 출력, 새 NSIS 설치/업데이트 NOT RUN |

Windows GUI는 **동일 최종 Source의 unpackaged 실제 Electron 창**에서 검사했다. 계정 상태/로그인 응답만 Main의 sender/arity 검사 뒤 합성 handler로 주입해 실제 OAuth·운영 DB 요청을 막았다.
마우스와 Tab/Enter는 실제 Electron 창에 입력했으며 force click·Escape 우회로 클릭 성공을 대체하지 않았다. 계정 연결 클릭은 UI→Preload→IPC 도달 검증이지 실제 OAuth 성공이 아니다.
기존 focus/inert 기능을 jsdom 결과만으로 PASS하지 않았다.

포장 후 ASAR는 이 검증 빌드의 staged ASAR와 두 EXE에서 각각 동일한 해시임을 확인했다.
CANDIDATES.json의 `windowsGUI=NOT RUN`은 **포장된 새 EXE wrapper의 별도 실행 미실시**를 뜻한다. 위 unpackaged 실제 Windows GUI PASS와 구분하며, 새 Portable 현장 실행은 후속 항목이다.

두 QA 앱은 정상 app.close에 성공했다. 이번 run의 비공개 합성 프로필/임시 파일 정리도 SUCCESS다. 별도 OS 전체 잔여 프로세스 계수를 검사했다고 주장하지 않는다.

## 시도 및 기존 증거 보존

- 제품 수정2회: 공통 모달/직통 handoff 수정, 실제 검증에서 확인된 최상단 순서 보완.
- QA controller 보완1회: 합성 sign-in 응답 직후 busy 버튼이 다시 enabled될 때까지 기다린 뒤 실제 Tab/Enter를 입력하도록 수정.
- 집중 Windows 실행3회. 전체 QA를 반복하지 않았다. 앞선2회는 GUI gate에서 패키징을 건너뛰었고, **최종 Source의 NSIS·Portable 패키징은 1회**다.
- [첫 원인 재현/실패 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48677354986/artifacts/16470585942) 및 [최상단 순서 실패 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48677955878/artifacts/16471355490)를 보존한다.
- 기존 Source330 후보·Artifact16467473857·Windows 빌드 증거는 그대로 유지했다. native5와 SheetJS 원본/lock/cache를 재사용했다.

## 실제 화면 캡처

[최종 Windows 증거 ZIP](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48678724145/artifacts/16471946545)

| PNG | 내용 |
| --- | --- |
| baseline-blocked.png | Source330에서 숨은 학교 초기 설정과 inert로 일반 클릭이 차단되는 화면 |
| fixed-1280x800.png | 최종 Source의 우리 보건실 입력 가능한 실제 Windows 창 |
| fixed-900x680.png | 작은 창의 같은 화면과 버튼 |
| fixed-palette-direct.png | Dock 첫 항목으로 직접 연 우리 보건실 |

운영 계정/학교 자료가 아닌 합성 QA 화면이다. 증거 ZIP SHA-256 `c248b572c19554912990eb66ca950701fd3688825f47f2acabaa92f976a17538`.
만료: 2027-01-10 09:12:59 KST. UI-BASELINE.json·UI-FIXED.json·UI-TESTS.json과 Source/분류를 함께 보존한다.

## 새 Portable·NSIS

[암호화 후보 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48678724145/artifacts/16471256953)

| 파일 | bytes | SHA-256 |
| --- | ---: | --- |
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196,173,022 | `CC41579C001AAD403118C0CD75350CC202A943DC7009A30D0B389FE90C7B0504` |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 215,190,185 | `E7FE37C3EE9A2A114C79D284703E7F6472C8EFCCD4F7EB3A9FBA82005FD5778A` |

두 파일 모두 NotSigned이며 공개 배포용으로 승인된 파일이 아니다.
- 다운로드 Artifact ZIP: 411,419,301 bytes
- Artifact ZIP SHA-256: `135efb35d98283ae9c6b4259dfdd075a41eb9e69cab49a7e51726e70c335a8fa`
- 내부 candidates.zip.bogc SHA-256: `6F8FAD44B626CBAA0465D769CDBD3D3158385E8333D5EE500DC8CE88DEDF3417`
- 인증 복호화 후 ZIP SHA-256: `E7408EB1C0C5A7B349E25B779F9EE47A265D21657E3C5FDD237AF53D668E6C52`
- 만료: **2026-12-25 09:12:55 KST** (2026-12-25T00:12:55Z)
- 기존 BOGC01 / AES-256-GCM / scrypt / AAD 및 기존 Secret 재사용, 인증 roundtrip PASS
- 평문 EXE·후보 ZIP·암호·토큰·Vault는 Artifact에 업로드하지 않음
- Gate enabled=true / 고정 https://bogunon.vercel.app / redirect:error / credentials:omit 유지
- Google Calendar EXCLUDED / MY FINANCE INCLUDED / dirty=false

## 로컬 Codex 인계 — 빌드 없이 확인

1. 기존 F: 비공개 QA 경로·승인된 QA 프로필·Windows 사용자·TEST_RUN·Vault를 유지한다. 이번 Artifact용 새 하위 폴더를 사용하고 기존 파일을 덮어쓰지 않는다.
2. 위 새 Artifact ZIP 해시 및 내부 암호문 해시를 대조한다. 과거 Artifact의 고정 해시 래퍼를 사용하지 않는다.
3. 기존 검증된 2-pass 스트리밍 CLI를 그대로 사용한다. 암호는 사용자 보안 프롬프트에서만 입력. authenticatedPasses=2, committed=true, inputUnchanged=true 및 위 최종 ZIP/Portable 해시를 확인한다. 실패하면 실행하지 않는다.
4. 복호화 프로세스 종료 뒤 Guardian의 새 desktop 최소 가용 RAM0.75GiB와 실제 시스템 안정성을 확인한다. 패키징4GiB 기준을 수동 실행에 적용하지 않는다. 지속 RAM0.5GiB 미만·심각한 불안정은 해당 실행 HOLD.
5. 기존 QA 앱은 경로·시작시각으로 식별하고 정상 종료한다. 새 Portable 한 개만 기존 격리 환경에서 실행한다. npm install·로컬 빌드·재패키징·NSIS 설치·프로필 초기화 금지.
6. Dock 업무 도구 첫 항목의 우리 보건실 직통 진입, 보건 업무로·계정 연결·클릭·Tab·Enter·Escape를 확인한다. 로그인/MFA는 사용자가 직접 수행한다. 기존 실제 학교·강사·공동 업무는 조회만 하며 운영 자료를 임의 변경하지 않는다.
7. 정상 종료 후 이번 QA 프로세스 잔여 여부와 비식별 화면을 기록한다. 실제 운영 로그인/조회가 확인된 경우에만 해당 항목을 별도 PASS로 갱신한다.

## 보호

이 작업은 별도 fix 브랜치의 QA 후보만 보존한다.
기존 beta16 release `76afabfd0d0b8a671cbdd27f592f27eec3d1eb40`, OAuth 심사 `a0e9486e8b702abf74826e42821aadf6c91c3a54`, DESK main `b44c6c64995738af13a969352b4ccdac87af16e9`, 기존 candidate HEAD `888c6c3258cc0ebf01aafc00e3e7fb442be86c4d` 불변을 확인했다.
WEB Production·운영 DB·SQL·Google OAuth 설정·공개 Release·업데이트 피드 변경은 없다.
