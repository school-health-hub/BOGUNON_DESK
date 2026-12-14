# WORKSPACE-UX-01 → B19-FINAL-INT HANDOFF

## 통합 입력

- Base: `ffbe1addd2c64b4c5d580d03404727e88602a415`
- 제품 Source: `a4569ee0e68491806c5b72a52613e31aaa9a7c5c`
- 브랜치: `feature/workspace-ux-01`
- SUDARI-UX-02 제품 Source: `1c1216e2`
- SUDARI-UX-02 보존 HEAD: `1cb43271df76393865712d09468459bf9a0458f5`

## 실제 겹침과 통합 주의사항

SUDARI-UX-02 제품 diff(`fa48787c..1c1216e2`)와 이 작업의 제품 diff는 아래 세 파일에서 겹친다.

1. `electron-p0/main/desktop-surface-controller.ts`: Palette window/IPC 등록에 SUDARI assistant host 추가와 Palette Only mode migration·폭 reconcile을 모두 보존해야 한다.
2. `electron-p0/main/main.mts`: SUDARI assistant wiring과 WORKSPACE-UX-01의 mode-only migration, 트레이/중복 실행 Palette 복귀, retry/exit를 수동 통합한다. 일반 Dashboard 메뉴를 되살리지 않는다.
3. `electron-p0/preload/preload.cts`: SUDARI assistant bridge와 `setWorkspaceWidth`를 함께 유지한다. Palette Renderer에 workspace 업무 IPC 전체를 노출하지 않는다.

두 브랜치를 임의 병합하지 않았으며 위 겹침은 최종 통합에서 수동 검토 대상이다. RC 패키징 diff는 `builder.json`, `electron-p0/package.json`만 변경하므로 제품 UX와 직접 충돌하지 않는다.

## 불변 계약

- `workspaceWidth`는 선택적이며 누락 시 기존 표시 폭을 유지한다.
- 폭 선택/초기화는 위젯 layout, visibility, ownership, dormant monitor, boardPlacement, dockProfileKey를 변경하지 않는다.
- mode migration은 `mode`만 palette로 바꾼다.
- 설정/업무 도구는 기존 BrowserWindow와 WorkExitCoordinator/UpdateWorkGuard/RendererExitGuard를 계속 사용한다.
- Dashboard Source 삭제, RC/integration/main 변경, 배포 패키징, 실제 AI API 호출은 수행하지 않았다.

## 권장 통합 순서

1. B19-FINAL-INT 후보에 SUDARI-UX-02 제품 Source를 수동 통합한다.
2. 위 세 겹침 파일에 WORKSPACE-UX-01 제품 diff를 수동 적용한다.
3. `workspace-ux-01.test.ts`, bounds/mode/Modern Rose 집중 검사를 실행한다.
4. AUTO-QA-01 영향 선택에서 desktop, launcher, settings, exit, boundary, sudari를 실행한다.
5. Windows runner에서 Host lifecycle과 실제 캡처를 수집하고 artifact SHA/만료일을 기록한다.

## 출시 HOLD

integration/beta19, RC, main 병합, 신규 Windows 패키징, 공개 Release, 운영 업데이트 송출은 별도 최종 승인 전 HOLD다.
