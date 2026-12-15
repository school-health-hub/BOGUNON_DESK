# BETA25-INVENTORY-01

- 기준 v2.0.0-beta.24 e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6
- 독립 후보 fix/beta25-inventory-entry
- Renderer Source 1ec71dbca0aed8f021714a7b3cf93a3afd68e8d0
- 최종 제품 Source 7762aa6320bb2e5db13b0dee42f104ace6d4e101

## 수정 범위

electron-p0/renderer 아래 6개 파일과 Main 창 관리 파일 1개를 변경했다.

- P0App.tsx — Dock과 업무 도구의 기존 inventory-local 식별자를 유지하고 학교 공간 재고 탭으로 연결한다. 학교 창과 개인 재고가 모두 닫힐 때만 해당 도구의 종료를 보고한다. 창 닫기 요청은 두 화면을 함께 정리한다.
- DesktopWorkspaceHost.tsx — 복수 학교 선택 시 재고 탭 유지, 조회 권한 부족·조회 실패 안내 및 개인 관리 선택. 기존 학교 선택과 서버 권한을 사용한다.
- WorkspaceProductHost.tsx — 기존 DesktopWorkspaceHost에 개인 화면 전환 콜백 전달.
- WorkspaceConnectionCard.tsx — 상태 조회 예외가 계속 확인 중으로 보이던 문제 수정.
- PersonalInventorySchoolNotice.tsx — 로컬 저장 경계와 학교 관리로 돌아가는 버튼을 연결 상태와 독립적으로 표시.
- toolbox/toolDefinitions.ts — 학교 공동 및 개인 관리 설명.

- electron-p0/main/desktop-surface-controller.ts — Palette 준비가 늦게 끝나도 이미 진행 중인 도구와 설정 창 전환을 숨기지 않는다.

서버, RPC, 재고 원장, 파서 및 Preload 변경 없음. 개인 재고를 공유하거나 자동 이전하지 않는다.

## 자동 검수

- [Linux 통합 49569132381](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49569132381) PASS. 기존 DESK19 workflow를 독립 브랜치에 적용. Renderer TypeScript, 집중 회귀 79건, 앱 및 Electron Renderer 빌드. 격리 PostgreSQL에서 초기 등록과 재시도, 기존 재고 보호, 구매 예정 수량 미반영, 실입고 및 경합 시 중복 차단, 학교 격리 및 강사 권한 확인.
- [Windows 49569386452](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49569386452) PASS. [화면과 단계별 기록](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49569386452/artifacts/16895261961). 관리자, 교사, 강사, 미연결, 오류, 복수 학교, flow 차단 상태를 확인했다. Dock에서 업무 도구를 클릭하고 세 파일 형식의 미리보기와 확인 전 등록 차단을 확인했다. 개인 화면과 공동 화면 전환 후 같은 BrowserWindow의 isVisible 및 isMinimized 상태를 검증했다. 창 닫기와 재진입 및 합성 개인 재고 JSON 바이트 보존을 확인했다.
- 구조상 일반 설치 검수와 구분한다. GitHub-hosted Windows 일회용 VM에서 SHA-256을 대조한 기존 beta.24 NSIS를 설치한다. 원본 ASAR를 보관한 채 임시 설치 경로의 추출본에 후보 Renderer와 최종 검수의 경우 변경된 Main 창 관리 모듈 한 개를 적용한다. 기존 EXE, 나머지 Main, Preload와 실제 Electron 창을 사용한다. 앱 외부 통신을 차단하고 QA 프로필로 실행한다. 계정과 학교 조회 응답은 시험용 Main IPC 대역이다. 인증 서버 실연결, 운영 쓰기 및 공식 beta.25 설치 파일 검수는 수행하지 않았다.
- 검수 전용 파일은 .github/workflows/beta25-inventory.yml, .github/workflows/beta25-windows.yml, scripts/qa/beta25-inventory/run.ps1 및 ui.mjs에 있다. Windows 검수는 독립 CI에서만 실행한다.

## 추가 검수 중 발견한 창 가시성 문제

[49569922408](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49569922408) FAIL. 첫 진입에서 공동 관리 DOM과 엑셀 가져오기가 렌더링되었으나 Electron 가시성 검사가 실패했다. 첫 Windows 성공으로 해당 실패를 대체하지 않는다. 이 실행에서 정확한 hide 호출 스택은 수집되지 않았다. 소스에서 activatePalette가 비동기 준비 완료 직후 소유권 확인 없이 창을 숨기는 경로를 확인했다. 도구 또는 설정 창으로 소유권이 넘어간 경우에만 숨김을 생략한다. 일반 유휴 시작 시 기존 동작을 유지한다. electron-p0/tests/inventory-handoff.test.ts에서 실제 클래스의 비동기 순서와 4가지 소유권 상태를 검사한다. Windows의 동일 가시성 검사와 시간 제한은 유지했다.

## 최종 결과 및 동결

- [49570674281](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49570674281) 장시간 응답이 없는 이전 CI 실행 취소. [49572019046](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49572019046) FAIL. 첫 실행, 종료, 개인 파일 보존까지 성공했으나 재실행 후 보건실 홈에서 시험이 진행되지 않았고 종료 처리 중 검수기 시간 제한에 도달했다. 최초 예외는 기록되지 않았다. 누락된 홈의 활동·강사 조회 대역을 추가하고 공동 메뉴 선택자를 해당 탐색 영역으로 한정했다. 실패 진단을 종료 처리 이전에 기록하도록 했다. 이후 제품 변경 없음.
- 최종 검수 커밋 cc71b71b6cae53f5df5d0f67e6d3fc1518df3b43. [Linux 49570674229](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49570674229) SUCCESS. Renderer 타입 검사, 79/79, 격리 DB 및 빌드 통과. [Windows 49572983782](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49572983782) SUCCESS. Main 컴파일, 창 전환·Palette 집중 검사 29/29, 실제 설치 호스트 검수 통과. 두 테스트 수는 별도 집계한다.
- Windows 첫 실행의 Dock → 업무 도구 → 물품 관리, 엑셀 3형식 미리보기, 개인 전환과 공동 복귀, 닫기·재진입, 학교 선택, 권한 차이와 연결 오류 처리 PASS. 기존 호스트 종료 후 프로세스 잔류 검사, 동일 합성 프로필 재실행 → 우리 보건실 → 물품·의약품 관리 → 개인 → 공동 복귀, 종료 및 개인 재고 바이트 일치 PASS. 합성 자료 외 운영 사용자 파일은 검사하지 않았다.
- [Windows 화면·단계별 JSON](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49572983782/artifacts/16895394692) 1,849,312 bytes, GitHub SHA-256 a9a94775977879eaa8863743a811ef6597d4a98039852b4c7a0a9fec6d98c392. 만료 2027-01-15 00:15:28 KST. 아래 로그 발췌는 만료 후에도 보존한다.
- 독립 통합 후보 동결. 운영 DB, 서버, 홈페이지, 공식 설치 파일, 자동 업데이트 무변경. DESK17 및 이음오피스 HOLD 유지.

### Actions 단계별 원문 발췌

```text
Job 152635037510
2026-12-15T15:03:50.1616124Z       Tests  79 passed (79)
2026-12-15T15:04:04.5794694Z PASS initial import and same-file/request retries
2026-12-15T15:04:04.5795311Z PASS atomic rollback and existing stock protection
2026-12-15T15:04:04.5795803Z PASS assistant and cross-school write denial
2026-12-15T15:04:04.5798103Z PASS purchase retry deduplication and unchanged actual stock
2026-12-15T15:04:04.5798535Z PASS actual receipt quantity and double receipt protection
2026-12-15T15:04:04.5798904Z PASS assistants receive no purchase authority
2026-12-15T15:04:04.5799287Z PASS delegated assistant use visible in the shared teacher ledger
2026-12-15T15:04:04.5799703Z PASS concurrent double receipt changes stock exactly once
2026-12-15T15:04:04.5800056Z PASS cancellation cannot increase stock or be received
2026-12-15T15:04:04.5800474Z PASS duplicate rows rejected by server with full rollback
2026-12-15T15:04:04.5800791Z PASS all DESK18 isolated DB cases
Job 152643266094
2026-12-15T15:14:31.2205614Z       Tests  29 passed (29)
2026-12-15T15:15:11.1059787Z PASS profile isolated seed
2026-12-15T15:15:14.1982062Z PASS admin
2026-12-15T15:15:14.8265682Z PASS xlsx
2026-12-15T15:15:15.3892090Z PASS xls
2026-12-15T15:15:15.9379784Z PASS csv
2026-12-15T15:15:17.3368074Z PASS local
2026-12-15T15:15:17.9235322Z PASS returned
2026-12-15T15:15:17.9924663Z PASS closed
2026-12-15T15:15:18.7643557Z PASS teacher
2026-12-15T15:15:19.5497545Z PASS assistant
2026-12-15T15:15:20.3104325Z PASS closed
2026-12-15T15:15:21.1393282Z PASS multi
2026-12-15T15:15:21.9447897Z PASS offline
2026-12-15T15:15:22.7069451Z PASS error
2026-12-15T15:15:22.9941334Z PASS reopened
2026-12-15T15:15:23.1276097Z PASS host closed seed
2026-12-15T15:15:23.1287123Z PASS local unchanged
2026-12-15T15:15:25.0862060Z PASS profile isolated resume
2026-12-15T15:15:26.9376536Z PASS relaunch-school-menu
2026-12-15T15:15:27.8899482Z PASS relaunch-return
2026-12-15T15:15:28.2753380Z PASS host closed resume
2026-12-15T15:15:28.2763839Z PASS local unchanged
```
