# BETA16-GENERAL-FINAL-04 — 출시 차단 UI 수정
2026-12-07 KST. 공개 출시 HOLD, 사용자 최종 승인 전입니다.

## 기준 및 제품
출발 HEAD 1f5e88b4255d37bdcdd3ffa57047a51d1a5b8b27, 출발 제품 76628e322b3faea35b2028aed43aee6b924c9b02.
브랜치 release/beta16-general-no-google. 새 Source a4166ede8be4e88d396350774891778ab0877c59.
이전 FINAL-03 99 PASS 및 설치 증거는 역사적 근거로 유지하고 수정 영향만 재검증했습니다.

## 확인된 원인과 수정
1. **Palette 첫 흰 프레임**: native ready-to-show 및 renderer 준비는 아직 표시되지 않은 Windows HWND에 최종 콘텐츠가 합성되었음을 보장하지 않았습니다. 창을 opacity=0으로 표시하고, 준비된 renderer를 invalidate/capture하여 Electron frame subscription에서 실제 렌더 프레임이 도착한 뒤 opacity=1로 노출합니다. 모든 준비 조건은 유지합니다. 고정 지연/GPU 전역 비활성화 없음. 8초 제한은 준비 실패 시 닫힌 상태로 실패하는 watchdog이며 표시를 늦추는 타이머가 아닙니다. 실패 시 Workspace를 유지합니다.
2. **작은 기본 배치 겹침**: 실제 workArea1024×720에서 아이콘 공간25%를 제외한 Palette는768×720입니다. 일반 Workspace의 상단76px/하단120px 여백과 카드 최소 높이가 섞였고, 기본 grid의 좁은 폭/크기 제한이 맞지 않았습니다. Palette만 shell 여백을 초기화하고 카드 높이를 grid 안에 맞췄습니다. 손대지 않은 기본 geometry에 한해 좁은 화면에서 달력7열 폭과 우측 clock/summary/task를 겹침 없는 배치로 투영합니다. 확대 기본 달력의 큰 화면 geometry는 유지합니다. 저장된 custom geometry는 읽기 과정에서 쓰거나 초기화하지 않습니다. 사용자가 직접 편집/저장할 때만 변경됩니다.
3. **Workspace 본문/버튼**: 새 홈 내부 scroll 영역 위에 기존 widget canvas용 높이 및 shell padding이 중복 적용되었습니다. default home에 한정해 shell 여백0, 본문 높이=가용 창-112px Dock 예약으로 정리했습니다. 상단 primary 버튼은 공통 버튼보다 우선하는 명시적 rose 배경/흰 글씨를 사용합니다. 카드 구성/도구 경로와 custom Workspace는 변경하지 않았습니다.

## 검증 방식
- 자동 기능 판정과 실제 화면 육안 판정을 분리합니다.
- 최초 실행과 정상 종료 후 재실행은 Windows GDI CopyFromScreen으로 전환 전부터 연속 캡처합니다. 별도 Electron capture controller는 숨겨진 QA 도구이며 제품이나 바탕화면을 대체하지 않습니다.
- 색을 임의로 가정하지 않고 전환 직전 실제 Windows 바탕화면과 빈 Palette 상단 strip을 픽셀 비교합니다. 백색/검정 기준면은 허용하지 않고 변색도 차단합니다. 추가 desktopCapturer 연속 PNG도 보존합니다.
- 유한 주기의 실측이며 모든 GPU/모니터의 모든 프레임을 보증하지 않습니다.
- DOM 실제 rect의 카드-카드/카드-Dock/카드-편집버튼 교차, 실제 surface 경계, 달력 각 계층 scrollWidth/clientWidth, 7개 요일 열 폭을 검사하고 OS 캡처를 별도로 확인합니다.
- Workspace 실제 computed text/background, 본문/Dock 경계, 작은 창에서 도구까지 스크롤하여 접근 가능한지 검사합니다.

## 테스트 및 Windows 결과

| 검증 | 판정 및 근거 |
|---|---|
| 집중 회귀 | **24 PASS / 5파일**, [47765435517](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47765435517). 기존99건 전체를 반복하지 않았습니다. |
| Electron strict TypeScript / production build / diff --check | **PASS**. 실제 lint 스크립트 없음(NOT PRESENT). |
| 최종 Source 제품 동일성 | 검증 제품 ed57b31617364cee11a22edfe1d17a5abe81ff1b와 a4166ede8be4e88d396350774891778ab0877c59 사이 electron-p0/src/package/config diff=0, workflow·QA controller만 차이. 패키징 run의 FOCUSED-REUSE.json에 기록. |
| 최종 Windows 패키징 및 ASAR | **PASS**, [47766012396](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47766012396), dirty=false. native CLI5/OCR, Finance/BOGUNON 포함, Google Calendar OFF/OAuth 파일 없음, 기존 update config 동일. |
| 실제 패키지 자동 GUI | **7/7 PASS**. 종일3건 연속 저장, 실제 시간 겹침/인접/취소, Task 완료/해제/즉시 집계, memo 저장/재열기, 창 간 갱신, geometry 편집 취소/저장/재실행 포함. |
| 실제 첫 표시 OS 합성 | **PASS**. GDI CopyFromScreen 38프레임, 약 3235ms 구간. 빈 Palette strip의 바탕화면 변색0, native PNG 직접 검수. renderer PNG만으로 판정하지 않았습니다. |
| 실제 재실행 OS 합성 | **PASS**, [47768088417](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47768088417). 동일 제품 암호문을2패스 인증·해시 대조하여 재사용, 재빌드 없음. visible=true/opacity=1 및 Main 숨김 후 실제 위젯 노출3프레임 이상 확인. 전체 41프레임, 불투명 배경 이상0. |
| 실제 1024×720 workArea 초기 배치 | **PASS**. 아이콘 공간25%를 유지한 native Palette bounds x256/y0/w768/h720. 4카드 actual surface 간 겹침0, Dock·편집버튼 겹침0, 화면 경계 내. 달력429×510, Dock y632..704, 편집버튼 y20..55. |
| 달력 가로 넘침·높이 | **PASS**. widget/frame/body/panel/grid 모두 scrollWidth-clientWidth=0. 할당 높이510을 실제 사용. 7열 전체 표시, 6주/42셀 폭400의 넘침0. 일정 제목 preview와 +N 경로 유지. |
| 시계·요약 카드 | **PASS**. 실제 time-card 클래스에 compact 패딩/폰트 적용. 날짜가 카드 하단 안에 있고 내부 세로 넘침0. summary 내부 세로 넘침0. |
| Workspace 버튼·본문 | **PASS**. primary 실제 RGB(140,63,92) / 흰 글씨. 1280×800 창의 본문649px, 900×680 창의 본문529px. 본문 하단과 Dock 상단 간 불필요한 빈 영역0. 스크롤해 6개 도구 및 Finance 접근, 최대화 확인. |
| 실제 Portable wrapper | **PASS**. 승인 파일 실행, 정상 종료 요청·wrapper 종료·잔여 프로세스0. |
| 실제 NSIS / 데이터 | **PASS**. 실제 beta.15 설치→새 beta.16 인플레이스 업데이트→재실행→동일 버전 재설치→제거 후 재설치. 일정·할 일·메모·Finance·위젯·appearance·Dock 7영역 값 일치. 합성 snapshot SHA-256 2020fa6c237abebb1d5fe9420b7cd937bcee21535e6014de92206e599621419f. 단계별 잔여0, 최종 QA 앱/등록 정리, 일반 프로필 생성 없음. |

설치 결과는 같은 Windows 사용자와 명시적 격리 QA userData에 대한 결과입니다. 임의 운영 프로필/PC 이전/데이터 삭제 옵션을 보증하지 않습니다. 서명된 자동 업데이트는 NOT RUN입니다.

**자동화와 육안 판정 구분:** 자동7/7 외에 실제 OS 첫 표시·6주 달력·재실행 native PNG와 Workspace 상단/하단 PNG를 직접 확인했습니다. 흰 사각형, 초기 겹침, 달력 가로 스크롤, 시계 날짜 잘림, 흰 글씨/흰 배경 및 과도한 Dock 위 빈 영역을 수정 범위에서 해결했습니다.
패키징 run의 초기 재실행19프레임은 위젯 노출 전에 끝날 수 있는 자동화 한계가 있어 이것만으로 실제 노출 PASS라 하지 않았습니다. 위 47768088417의 노출까지 포함한41프레임 증거가 해당 부분을 보완합니다. 최초 QA 도구의 temp root 전달 오류는 기존 보호 검사를 유지한 채 수정했고 실패 증거는 보존했습니다.


## 실행본
| 파일 | 크기(bytes) | SHA-256 |
|---|---:|---|
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196090972 | `DE933C1840823B234120F824754298A8BFDB3A2F5F39177E9D641A7C843C4958` |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214990702 | `BE8025F5CD1ED99A7B903DBD428D59232C6A58103046CB1BCD699E4E1B8E5159` |

두 파일 모두 Authenticode **NotSigned**. 최종 세트는 한 번만 생성했습니다. 공개 업로드 없음.
- 복호화 ZIP SHA-256: `F2AC0149242A2B68074C85695E680D33A8C13BAB5F2019372E0561D669CB4B03`
- candidates.zip.bogc SHA-256: `FB81828DBD0BF5D1E9ECC4AB5F1AE2161B5F294B2B9C7D7FCDF35A528D9C4057`

이 해시와 아래 다운로드 Artifact ZIP 해시는 서로 다른 파일의 값입니다.

## 증거 및 이미지
- [beta16-final04-encrypted-47766012396](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47766012396/artifacts/16036970724): 411255882 bytes, 만료 **2026-12-21 15:50:47 KST**, 다운로드 ZIP SHA-256 `62e19135e676a7bf8d3b8de3d8dbc47f0c1e38294aac04ba0e6a2924656446ba`.
- [beta16-final04-windows-evidence-47766012396](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47766012396/artifacts/16036512665): 26805662 bytes, 만료 **2027-01-06 15:53:08 KST**, 다운로드 ZIP SHA-256 `b260507a8673cb10a022e33f43bf3707f0964dd895aaa5daaa2333379e61b894`.
- [재실행 실제 노출 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47768088417/artifacts/16037715368): 만료 2027-01-06 15:59:43 KST, 다운로드 ZIP SHA-256 `876e9136638cfad0f28fa31784d97eea150dd553cdbfa79a07e24b957154ae15`.

[실제 화면 인덱스](../release/beta16-general/SCREENSHOTS.md)에 원본 PNG6장을 Git에도 보존했습니다. 전체 연속 PNG·timestamp·SHA256SUMS·WINDOWS-GUI.json·ASAR.json·NSIS-UPGRADE.json은 위 evidence에 있습니다.
Windows Server2025 x64의 실제 Electron/OS 화면입니다. 실제 물리 화면1024×768, workArea1024×720, scaleFactor1. 900×680 창은 이 화면 안에서 검사했습니다. 1280×800은 실제 Electron bounds/renderer 캡처이며 물리 1280 모니터 시험으로 해석하지 않습니다.
화면의 FINAL03 문구는 재사용한 합성 일정/Task 제목이며 제품 Source를 뜻하지 않습니다. runner 배경 터미널은 합성 QA 머신의 시스템 로그이고 실제 사용자 프로필·계정이 아닙니다.
실패/부분 판정이 있었던 초기 run47763042054·47763604600 및 FINAL-03 증거는 삭제하거나 PASS로 바꾸지 않았습니다. 47764202403/47764821744의 자동 PASS 후에도 실제 화면에서 보인 날짜 잘림 등을 추가 보정했고, 최종 검증은 위 Source/실행본에 연결했습니다.


## 기존 보호 및 제한
Google Calendar UI/OAuth/IPC/API/백그라운드 요청 제외 유지. MY FINANCE, BOGUNON 계정/온라인 일정, 다른 Google 관련 도구는 유지합니다.
Task/Event/Memo/Finance 저장 구조·버전·권한·개인 데이터 이전 정책 변경 없음. 기존 Google 캐시/Vault를 읽거나 삭제하지 않았습니다. native CLI5/OCR는 소스·원본 해시 일치 재사용입니다.
main/OAuth 심사 후보/Google Cloud/Secrets/Draft/latest/업데이트 피드/MSIX 트랙은 변경하지 않습니다. 실패 run·FINAL-03 Artifact 및 PNG를 보존합니다.
OS DPI125%·150%, 다중 모니터, 학교 PC GPU별 최초 표시, 실제 Hosted/Google/BOGUNON 서버 호출은 NOT RUN. 콘텐츠 확대나 renderer 창 크기를 OS DPI·실제 물리 해상도로 바꾸어 보고하지 않습니다.
학교 PC 작업/빌드/설정 변경 없음. 기존 GitHub Windows runner 및 Guardian RAM/격리 private root 재사용. 평문 EXE를 artifact에 게시하지 않습니다.
두 파일은 Authenticode NotSigned이며 서명된 자동 업데이트/기관 실행 허용을 보증하지 않습니다.

## 변경 파일
- `.github/workflows/desktop-starter-preset-qa.yml`
- `electron-p0/main/desktop-palette.ts`
- `electron-p0/main/desktop-surface-controller.ts`
- `electron-p0/renderer/palette/PaletteApp.tsx`
- `electron-p0/renderer/palette/main.tsx`
- `electron-p0/renderer/palette/palette-final04.css`
- `electron-p0/renderer/palette/palette-ux-layout.ts`
- `electron-p0/renderer/workspace-start.css`
- `electron-p0/tests/desktop-palette-lifecycle.test.ts`
- `electron-p0/tests/final04-layout.test.ts`
- `scripts/release/beta16-final04-capture.ps1`
- `scripts/release/beta16-final04-gui.mjs`
- `scripts/release/beta16-final04-restart-prepare.ps1`
- `scripts/release/beta16-final04-restart.mjs`
- `docs/qa/BETA16-GENERAL-FINAL-04.md`, 기존 `docs/release/beta16-general/` 등록 문안·manifest·체크섬·화면 인덱스 및 final04 PNG.

후속 QA/문서 commit은 제품 파일을 바꾸지 않았습니다. 제품 Source는 ASAR 내부의 위 고정 SHA이며 문서 HEAD와 구분합니다.

## 최종 판정
**수정 범위 기술/실제 화면 QA: PASS. 공개 출시: HOLD.**
사용자 최종 화면 확인과 미서명 beta 공개/Draft 교체 승인이 필요합니다. main b44c6c64995738af13a969352b4ccdac87af16e9, OAuth 심사 후보 a0e9486e8b702abf74826e42821aadf6c91c3a54, beta.15 dc0bf16f2ff5d7f02171e94fe35a7b978053a11e, Draft468583871의 Source0d308296/태그/8개 asset을 보존했습니다. 실제 홈페이지·최신 Release·업데이트 피드·Google Cloud/Secrets는 변경하지 않았습니다.
