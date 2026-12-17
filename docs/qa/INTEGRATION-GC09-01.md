# INTEGRATION-GC09-01 — 제품 통합 기준선

## 기준 판정

제품 소스 기준을 `efc3c983ab09e5fe565c5f49b79b5344bf9006ab`로 확정한다. 전체 제품 QA 및 공개 릴리스는 HOLD다. 이 체크포인트의 변경 범위는 감사 문서 한 건이다.

`git ls-remote --heads origin`으로 GC-09와 beta.16 원격 HEAD가 인계 SHA와 일치함을 확인했다. `git merge-base c77f717 efc3c98`의 결과는 beta.16 `c77f717abceffff70a57bee219240f5be941fb1b`이며 `git rev-list --left-right --count c77f717...efc3c98`는 0 / 6이다. 따라서 두 제품 후보 사이에 병합이 필요하지 않다. Diff는 66개 파일, 추가 3,679줄, 삭제 81줄이며 삭제된 파일은 없다. 원격 main은 `b44c6c64995738af13a969352b4ccdac87af16e9`로 별도 계보다.

## 기능 보존과 위험

| 영역 | 소스 및 인계 근거 | 통합 검증 초점 |
| --- | --- | --- |
| Desktop Palette · Dock | `electron-p0/renderer/palette/PaletteApp.tsx` 변경, `src/dock/dockRegistry.ts` 유지 | 소형 달력 패널 상태에서 Dock 액션과 포커스 |
| Surface · 위젯 배치 | `ba8a5e1` 포함. `desktop-surface-controller.ts` 및 공통 스타일 변경 | 기존 위젯 ID·좌표·모니터 저장 복원 |
| 기존 BOGUNON 일정 | `src/workspace-data/WorkspaceDataContext.tsx`, `renderer/adapters/workspace.ts`, 오늘·예정 위젯 접점 변경 | 기존 데이터 표시, Google 일정과 중복·분류 확인 |
| 로컬 일정 · 할 일 · 메모 | `main/local-events.ts`, `LocalCalendarPanel.tsx`, `P0App.tsx` 접점 변경 | 로컬 일정 CRUD, 미저장 원고, 할 일·메모 진입 |
| Google Calendar GC-09 | `main/google-calendar/`, `renderer/google-calendar/`, `CalendarWidget.tsx`, [GC 통합 QA](GOOGLE-CALENDAR-PRODUCT-INTEGRATION.md) | 승인된 월간 위젯과 날짜별 소형 패널 유지 |
| 공문 · 구매 · 물품관리 | `main/official-document-files.ts`, `main/purchase-excel.ts`, `renderer/inventory-preview/InventoryHost.tsx` 유지. 공통 Main/Preload와 패키지 변경 | 진입·파일 대화상자·권한 회귀 |
| 보건소식지 · Finder | `main/newsletter-project-ipc.ts`, `main/finder-search.ts` 유지, UX-CLEANUP-02 `fb22ef9` 포함 | 진입·닫기·초안 유지 |
| Soft Rose 업무 팝업 | [업무 팝업 QA](POPUP-UX-IMPLEMENT-02.md), `SurfaceDialog.tsx` 및 공통 CSS 변경 | 작은 창, 취소·포커스, 원고 보호 |
| Windows 로그인 · 종료 | `23096e3` 포함, [수명주기 QA](WINDOWS-LIFECYCLE-01.md), `main.mts` 변경 | 창 종료·트레이·재실행 회귀 |
| 업데이트 무결성 및 UI | `main/update-signature.ts`, `main/update-service.ts`, `main/update-installer.ts` 유지. `3e8905e` 포함 | 승인·검증·설치 순서 및 기존 업데이트 화면 회귀 |
| 설치형 · Portable | `electron-p0/builder.json`, `scripts/electron-p0/build.mjs`, ASAR 테스트 변경 | 두 형태의 설정 공급 및 런타임 포함 확인 |

표는 소스 보존 감사다. 공통 Main·Preload·설정·스타일 변경을 거치는 런타임 기능은 최신 통합 Windows QA 대상이다. 이전 ASAR PASS는 `b9f2df3`에 귀속한다. 최종 GC-09 ASAR, 신규 빌드, Windows 회귀, 실제 Google 변경 및 다른 PC 복원은 이번 단계에서 NOT RUN이다.

## Guardian V3

학교 PC의 전역 및 제공된 프로젝트 지침은 작업별 RAM 기준을 사용한다. 정책 checkpoint `fb7f926` 및 공개 브랜치 checkpoint `b9aa388`은 GC-09의 조상이 아니며, `scripts/build-environment.mjs`는 GC-09 트리에 없다. 별도 checkpoint에서 두 정책의 문서·스크립트·테스트를 비교해 반영한다. 경량 작업에 공통 2.5 GiB 하한을 두지 않는다. C: 10 GiB, F: 30 GiB 및 F: 출력 격리를 유지한다. 실제 시스템 불안정 시 해당 작업을 멈춘다.

## Dock 복원 계약

`PaletteApp.tsx`의 `runAction` 말단에 있는 공통 `openWorkspace()` 호출은 beta.16에도 있다. Main 창 표시 경계는 `electron-p0/main/desktop-surface-controller.ts`에 있다. 기존 구현에서 관찰한 동작과 후속 복원 계약을 구분한다.

| 버튼 | 현행 근거 및 후속 기대 동작 |
| --- | --- |
| 홈 | Palette에서 공통 Workspace 호출. 후속 계약은 Palette 홈이며 세부 복원 동작은 승인 기록 대조 필요 |
| BOGUNON | Palette에서 공통 Workspace 호출. `P0App.tsx`의 내부 홈 전환은 관찰됐으나 그 자체로 승인된 보건온 연결 목적지를 입증하지 않는다. 승인된 연결을 확인한 뒤 명시적으로 연결 |
| AI 도구 | 승인된 AI 도구 패널로 연결. 버튼 ID와 기존 진입점 매핑 확인 필요 |
| 업무 도구 | 기존 Palette의 `toolbox` 패널 토글 유지 |
| 업무 폴더 | Palette에서 공통 Workspace 호출. 후속 계약은 설정에 지정된 폴더를 탐색기로 열기. 미설정·유효하지 않은 경로는 재설정 안내 |
| 빠른 메모 | `P0App.tsx`의 `QuickMemoSurface`와 `MemoWidget` 재사용 후보. Palette에서는 공통 Workspace 호출을 승인된 메모 진입으로 교체 |
| 설정 | 기존 `openSettings()` 유지 |
| 전체 일정 · 명시적 Workspace | 현재 승인된 진입 경로 유지. 미등록 액션은 실행 차단 또는 안내 |

## 업데이트 플로팅 카드와 다음 작업

[UPDATE-UX-UNIFIED-01](UPDATE-UX-UNIFIED-01.md)의 기존 compact 창과 설치 확인을 시작점으로 사용한다. `renderer/update/main.tsx` 및 `update.css`의 표시 계층, `preload/update-preload.cts`와 Main의 업데이트 창/상태 공급을 조사해 Dock 인접 배치를 구현한다. 실제 데이터가 제공될 때만 진행률·용량·속도를 표시한다. 발견, 다운로드, 완료, 설치 준비, 나중에, 사용자 설치 확인, 오류·재시도를 구분한다. 기존 sender 검사, 서명 및 유효기간, 원고 보호, 종료·설치 순서를 보존한다.

1. Guardian V3의 후보 적용 및 경량 정책 테스트.
2. Dock 액션 복원 단독 checkpoint와 Palette 포커스 회귀 검증.
3. 업데이트 카드 단독 checkpoint와 설치 승인·실패 회귀 검증.
4. 최종 SHA의 제한 ASAR 및 Windows 설치형·Portable 회귀. 공개 OAuth와 출시 승인은 별도 단계.

OAuth 인증·Vault·일정 및 운영 설치본을 조사 범위에서 제외했다. 문서에는 비밀값, 개인 일정, 캡처 또는 빌드 산출물을 포함하지 않는다.

## Git 보존과 확인

전용 브랜치 `codex/integration-gc09-01`를 고정 GC-09 SHA에서 시작한다. 기존 GC-09 worktree의 미추적 `build/` 및 기본 worktree의 변경을 보존한다. 게시 후 `git status --short --branch`, `git rev-list --left-right --count HEAD...@{upstream}`, `git ls-remote --heads origin codex/integration-gc09-01`로 최종 커밋과 원격 동기화를 확인한다.
