# BETA16-GENERAL-FINAL-02
2026-12-07 KST. 일반판 공개 승인 전 검수. 공개 게시와 기존 Draft 교체는 수행하지 않았습니다.

## Source와 선별 통합
- 출발 report HEAD: `5238ccec4e94413f27aeed6ddacfc9c7143e2bdc`; 이전 제품: `923693281119416156881542132a9d5aaa47c80b`.
- 검토한 Starter HEAD: `d5bf8199cb448efd489552de478600aa4a2cf33b`. 브랜치 전체를 merge하지 않았습니다.
- 최종 패키지 Product Source: `7d3a67acd998ceae0661e7ef77af7d28d9d051a9`, build metadata dirty=false.
- `f9159852`에서 필요한 제품·테스트 변경만 선별 적용했습니다. 이미 포함된 독립 시작 안내와 4개 위젯은 중복 도입하지 않았습니다.
- 월간 위젯 기본값 6×8, 기존 5×5 Starter 인식 유지. 사용자 custom geometry와 기존 데이터는 초기화하지 않습니다.
- Main의 기본·빈 홈에 오늘 업무/빠른 업무 시작을 연결하고, custom 기존 배치는 유지합니다.
- 월간 날짜/제목 영역 분리, 실제 셀 높이 기반 표시 줄 수, +N 버튼/상세 열기, 6주 달력 최소 높이. 기존 더 높은 specificity의 CSS를 해당 Palette 범위에서만 보정했습니다.
- 로컬 일정 저장/삭제 성공 시 인가된 Main/Palette에 payload 없는 변경 알림. 저장 중 알림의 pending refresh를 완료 후 drain하도록 수정했습니다. 실패/읽기에는 알리지 않습니다.
- Main·두 Preload에 목적 제한 알림 구독/해제만 추가했습니다. OAuth 보안·업무 저장 형식·권한을 바꾸지 않았습니다.
- Store 전용 Finance 제외·저장 경로·백업은 가져오지 않았습니다.

## 제품 경계
MY FINANCE, 기존 도구, DESK 로컬, BOGUNON 온라인 연결 유지. 일반판 userData 식별자는 그대로입니다.
Google Calendar는 capability=false, Main 생성/IPC 등록 없음, 두 Preload의 Google bridge 없음, UI·polling 경로 비활성, OAuth 파일 ASAR 미포함입니다. 기존 Google credential/cache 합성 파일 불변을 검사했습니다. 계정의 Google 로그인·YouTube·Gemini는 이 제외 대상이 아닙니다.
운영 SCHOOL WORKSPACE CLOSED 및 기존 업데이트 설정을 유지했습니다. 이번 QA에서 운영 BOGUNON/Google 서버를 호출하지 않았습니다.

## Cloud
- 집중 5파일 55 PASS: [47740427480](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47740427480), Source c5cf8d6c. 최종 제품 디렉터리 동일성을 확인하여 중복 실행하지 않았습니다.
- 최종 Source Electron Main/Preload/Renderer 및 테스트 strict TypeScript, production build PASS.
- git diff --check PASS, 최종 build tracked tree clean PASS.
- [단일 최종 패키징 47741450891](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47741450891): NSIS/Portable 생성, 실제 ASAR/source/dirty/config/native CLI 5개 해시 및 OCR PASS. 이 run의 전체 conclusion은 후속 QA controller 문제로 failure였으며 패키징 PASS와 구분합니다.
- 후속 검증은 위 파일을 암호문·ZIP·EXE 해시 및 GCM 2-pass 인증 후 재사용합니다. 재빌드/재패키징하지 않습니다.

## 최종 파일
| 파일 | 크기(bytes) | SHA-256 |
|---|---:|---|
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196088396 | `8B6F4E779BC187E3AF6AE408BE97A5A6467CFFE2A217327006D3BA2254226355` |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214988678 | `684174A2B1EB74DDFA860EE3DDF75B77327D10AF6DA80E0997F8C56A2453CAAD` |

두 파일 Authenticode NotSigned입니다. 미서명 beta의 공개는 별도 최종 승인 대상입니다.
[암호화 후보 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47741450891/artifacts/16026202390), 만료 2026-12-21 12:26:01 KST.
- 외부 Artifact ZIP: `9a16affa9251164d82e3ff908e382c35a8a33ef5ad10757d0b92849d0650dd66`
- candidates.zip.bogc: `59985983576BFC8EEB98020F929461F9BBB9A7B8D8249318B18ACE7BC668854C`
- 인증된 내부 ZIP: `BFCEC70D3D985B46F1AB4DBD3A6E59AC4D6A49CC716F1E23665C0156E431DDBB`
평문 EXE·개인키·사용자 토큰은 artifact에 게시하지 않았습니다.

## 실제 Windows QA

환경: GitHub hosted Windows Server 2025 10.0.26100 x64, 실제 패키지 Electron 창 + Playwright Electron. 브라우저 Mock이 아닙니다. 모든 프로필·APPDATA·TEMP는 작업별 격리 경로, 합성 데이터만 사용했습니다.
아래 run들은 모두 **동일 Product Source 7d3a67ac / 동일 NSIS·Portable 바이트**입니다. 전체 run conclusion과 개별 PASS를 구분합니다.

| 항목 | 결과 | 실행 근거 |
|---|---|---|
| 독립 시작 안내·4개 기본 위젯·Dock | PASS | 47741450891 및 최종 47744613665 |
| Main 빠른 업무 시작, 일정 편집 직접 진입 | PASS | 47741450891의 workspace-start-and-live-cross-window-calendar |
| Main UI의 로컬 일정 생성·수정·삭제 → 열린 월간/오늘 건수 즉시 반영 | PASS | 47741450891. 실제 로컬 IPC와 UI, 서버 호출 없음 |
| 1280×800·900×680·1440×900·최대화 캡처 | PASS | 47741450891 / 47744077591 |
| 6주 달력·+N 실제 클릭·선택일 9개 상세 | PASS | [최종 집중 run 47744613665](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744613665), 전체 conclusion success |
| 실제 위젯 이동·크기 제어 버튼·완료·취소 | PASS | 47744077591의 edit-cancel-save-and-dock |
| Dock Home 기존 창 복귀·최소화 복원 | PASS | 47744077591 |
| 재시작 후 사용자 배치·이전 Google 합성 파일 불변 | PASS | 47744077591 |
| 과거 제품 프로필→현재 제품 배치/파일 보존 | PASS | 47741450891의 existing-profile-upgrade |
| 실제 Portable wrapper 실행·정상 quit·wrapper 종료·잔여 0 | PASS | 47743316976 |
| 모서리 핸들을 연속 drag하여 resize | NOT RUN | 기본→custom grid remount 후 이전 좌표를 사용한 자동화는 유효한 증거가 아님. 실제 사용자 크기 제어 버튼으로 크기 변경·저장·복원을 확인 |
| OS DPI 125%·150% | NOT RUN | 시스템 DPI를 변경하지 않음. Electron 콘텐츠 확대 100/125/150% 캡처는 별개 |
| 현재 Source의 운영 BOGUNON/Google 실서버 호출 | NOT RUN / Google EXCLUDED | 과거 실연동 근거는 역사적 증거로만 보존 |

최종 셀 경계 실측: 1280×800 셀 높이 43.671875px / 900×680 42.953125px. 날짜는 18px, +N은 14px이며 모두 셀 내부입니다. 공간이 작은 6주 셀은 제목을 억지로 잘라 표시하지 않고 +N으로 상세를 엽니다. 일반 월의 실제 제목 표시와 CRUD 갱신은 47741450891에서 확인했습니다.
최종 측정의 devicePixelRatio=1은 콘텐츠 환경 기록이며 Windows 사용자 설정을 변경한 DPI 시험을 의미하지 않습니다.
모든 완료된 GUI 단계의 QA 실행 프로세스는 정상 종료 후 0개였습니다.

증거 ZIP와 개별 PNG 해시는 artifact 내부 SCREENSHOT-SHA256SUMS.txt로 연결됩니다.
- [전체 패키징·CRUD·설치 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47741450891/artifacts/16025968568) — SHA256 `5d3842c024c37dd65b37568b82c52826e72113b1cdf2be9664e25619125c973c`
- [Portable 종료·NSIS 정리 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47743316976/artifacts/16027480176) — `2807e8a216cb426b39f8abbe0a2304cc78455678f282883339414d10af01d81e`
- [위젯·Dock·재시작 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744077591/artifacts/16026908685) — `f76a7e66d72599457e91be485fe22a7fd8eac6599c4075e2204b26c472670e36`
- [최종 6주 달력·상세 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744613665/artifacts/16027616083) — `0882d9666efb050360d4f04d3d47ac34b0c1d601c40c6748e94347ac944a92c3`
위 증거 artifact 만료는 각각 2027-01-06 KST 12:31:26 / 12:39:08 / 12:43:48 / 12:47:59입니다.


## beta.15 업데이트와 데이터 보존
실제 공개 beta.15 NSIS(승인 SHA FBB3C709…615A4)로 설치한 runtime Source는 `dc0bf16f2ff5d7f02171e94fe35a7b978053a11e`입니다.
같은 Windows 사용자와 격리 QA userData에 합성 일정·할 일·메모·Finance 및 custom geometry/appearance/Dock을 생성했습니다.
최종 NSIS 인플레이스 업데이트, 재실행, 동일 버전 재설치, 제거 후 재설치에서 7개 영역 모두 정규화한 값의 SHA가 일치했습니다. 각 실행 잔여 프로세스 0개.
이 결과는 명시적 QA profile의 실제 설치 경로 검증이며 모든 운영 PC/제거 옵션/PC 교체의 자동 복구를 보장하지 않습니다.
초기 마지막 registry 정리 시점 검사는 비동기 uninstaller 완료 전에 판정하여 별도로 재검증합니다.
최종 NSIS cleanup-only 검증 47743316976에서 정상 uninstaller 완료 후 registry 0개를 확인했습니다. Portable 종료도 Main inspector detach 후 wrapper 종료와 잔여 프로세스 0개를 확인했습니다. 기존 데이터 보존 PASS 단계는 재실행하지 않았습니다.

## QA 지원 보완
제품 바이너리를 다시 만들지 않고 다음 controller 문제를 바로잡았습니다.
- +N 상세에서 제목 정규식이 다른 중첩 영역까지 세던 검사를 실제 선택일 agenda 9개 행으로 한정.
- 열린 패널의 닫힘을 확인하고 1280×800에서 실제 drag/resize 수행, 완료 후 저장 배치 확인.
- 정상 app.quit 요청 후 Main inspector를 detach한 뒤 Portable wrapper 종료를 확인.
- NSIS uninstaller의 비동기 registry 정리를 제한 시간 동안 기다린 뒤 확인.
창 크기 변경은 해당 Palette BrowserWindow의 unmaximize와 실제 bounds 일치를 기다리고, fonts.ready 및 레이아웃 안정화 후 셀 좌표를 재측정했습니다. 이 절차 없이 resize 직후 측정한 불안정 결과를 최종 PASS로 사용하지 않았습니다.
최초 run의 FAIL은 삭제하지 않고 증거로 보존합니다. 재검증에서 남은 제품 결함이 있으면 PASS로 바꾸지 않습니다.

## 보호 상태와 공개 계획
main b44c6c64, OAuth 심사 branch a0e9486e 유지. Draft 468583871은 draft=true, tag desktop-v2.0.0-beta.16, 기존 Source0d308296 및 8개 첨부 유지. beta.15/latest/피드/Google Cloud/Secrets 변경 없음.
공개 승인 후에만 최종 Source·해시를 표시한 Notes/설치 안내/실제 캡처와 함께 기존 Draft 교체 범위를 확정합니다. 이번에는 교체·태그 변경·main merge·publish하지 않았습니다.
서명된 자동 업데이트는 검증하지 않았습니다. 최종 승인 시 수동 NSIS 설치/Portable 다운로드 방식으로 안내하고 기존 피드는 건드리지 않습니다.

## 남은 범위와 판정
**CONDITIONAL — 최종 일반판 검수 후보 준비 완료, 공개 승인 대기.** 필수 제품 기능과 설치 데이터 보존 증거를 동일 실행본으로 확보했습니다. 미서명 beta 배포 위험 수용과 기존 Draft 교체·공개 승인이 남았습니다. 아래 특수 환경 미검증도 유지합니다.

최종 QA controller: 747e64fecde1a55b82493e6a8a4350699c2ee855. 이후 문서만 갱신하며 제품 Source와 패키지 바이트는 변경하지 않습니다.
OS DPI 125%·150% NOT RUN. Electron 콘텐츠 확대와 구분합니다. 기관 보안 정책, 다른 PC/다중 모니터, 실제 외부 서비스는 이번 Source에서 NOT RUN이며 이전 Source의 실연동 PASS를 자동 승계하지 않습니다.
Google OAuth 승인 대기는 이 Google 제외 일반판의 출시 차단 조건이 아닙니다.
미서명 beta 공개 및 기존 Draft 교체/게시에는 사용자 최종 승인이 필요합니다.

## 실제 변경 파일
- `.github/workflows/desktop-starter-preset-qa.yml`
- `electron-p0/desktop-surface-protocol.ts`
- `electron-p0/e2e/ux-onboarding-01.e2e.ts`
- `electron-p0/local-events.ts`
- `electron-p0/main/main.mts`
- `electron-p0/preload/palette-preload.cts`
- `electron-p0/preload/preload.cts`
- `electron-p0/renderer/P0App.tsx`
- `electron-p0/renderer/WorkspaceStart.tsx`
- `electron-p0/renderer/desktop-utilities/DesktopUtilities.tsx`
- `electron-p0/renderer/local-calendar/LocalCalendarPanel.tsx`
- `electron-p0/renderer/local-calendar/LocalCalendarProvider.tsx`
- `electron-p0/renderer/palette/PaletteApp.tsx`
- `electron-p0/renderer/palette/desktop-board.css`
- `electron-p0/renderer/palette/palette-ux-layout.ts`
- `electron-p0/renderer/palette/palette.css`
- `electron-p0/renderer/workspace-start.css`
- `electron-p0/tests/desktop-surface-mode.test.ts`
- `electron-p0/tests/local-calendar-ui.test.tsx`
- `scripts/release/beta16-final02-gui.mjs`
- `scripts/release/beta16-final02-inspect.mjs`
- `scripts/release/beta16-final02-install.ps1`
- `scripts/release/beta16-final02-installed-probe.mjs`
- `scripts/release/beta16-final02-portable.mjs`
- `src/components/dashboard/dashboardCanvasSupport.ts`
- `src/widgets/CalendarWidget.test.ts`
- `src/widgets/CalendarWidget.tsx`
- 위 목록 이후 추가/수정된 QA 전용 파일: `scripts/release/beta16-final02-reuse.ps1`, GUI/Portable/installer controllers와 기존 workflow. 제품 변경 없음.

## 기존 Draft와 차이 및 승인 후 교체 범위
기존 Draft의 Source는0d308296(업무 폴더 후보), 신규 Source는7d3a67ac(일반판 Google Calendar 제외 + Starter 최종 UX)입니다. 기존 Draft의 Google OAuth 포함 파일은 이번 일반 공개판으로 사용하지 않습니다.
승인 후 계획: 기존 8개 asset 보존·기록 후 승인된 교체 범위만 적용하고, 위 정확한 두 EXE·SHA256SUMS·최종 Notes/설치 안내·실제 캡처를 같은 Source로 맞춥니다. 태그 target 변경 여부와 beta prerelease/latest 표시는 승인 단계에서 확정합니다. 이번에는 어떤 Release asset도 변경하지 않았습니다.

실제 화면 인덱스: [SCREENSHOTS.md](../release/beta16-general/SCREENSHOTS.md). 공개용 파일 목록: [CANDIDATE-MANIFEST.json](../release/beta16-general/CANDIDATE-MANIFEST.json), [SHA256SUMS.txt](../release/beta16-general/SHA256SUMS.txt).
