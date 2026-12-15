# BETA25-UPDATE-UX-01 integration handoff

## Boundary

- Base: public source tag `v2.0.0-beta.24` (`e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`)
- Branch: `fix/beta25-update-ux`
- Candidate identity: `2.0.0-beta.25`
- Production release, updater pointer, website, database, mobile sync and I-eum Office remain unchanged and on HOLD.
- BETA25-INVENTORY-01 and BETA25-SUDARI-UX-01 are not merged here.

## Root cause

After update consent, beta.24 detached `cmd.exe` and Windows PowerShell to wait for the app, run NSIS and restart DESK. `windowsHide` could not guarantee that these shells stayed invisible under UAC or institutional policy. The in-app update card also died with the app, leaving no branded progress surface during installation.

## Change

- Replace the shell trampoline with a bundled Windows GUI-subsystem helper.
- Keep the existing signed manifest, Ed25519 verification, SHA-256 download verification, work-save confirmation, Sudari routing and NSIS installer.
- Recheck SHA-256 in the helper after the app exits and before NSIS starts.
- Keep a BOGUNON DESK update window alive through parent shutdown, install and relaunch.
- Show determinate progress only while bytes and total size are known. NSIS uses an indeterminate progress bar and explicit wording.
- Add a per-user mutex, 120-second parent-exit bound and 20-minute observation bound. A timed-out installer is not killed or automatically retried.
- Preserve result receipts for completed, duplicate, timeout, verification, installer and restart failures so the relaunched app can show recovery guidance.

## Verification model

The Windows workflow keeps two evidence classes separate:

1. `host-overlay-contracts`: source-level beta.24 compatibility and native helper contracts. This is not an exact public beta.24 package upgrade.
2. `candidate-package`: the actual beta.25 NSIS candidate and bundled helper hashes. It never publishes or promotes updater metadata.

Actual installed beta.24-to-candidate end-to-end screenshots, console-window enumeration, UAC-policy cases, interruption/reboot recovery and successful new-version relaunch must be PASS before integration freeze. A green source/package workflow alone is not release approval.

## Data protection

The update code does not change profile paths, AppData, settings, login/session storage, school connection configuration or uninstall policy. NSIS remains per-user with `allowElevation: false`; Windows and institutional policy may still require or deny elevation without being bypassed.

## Integration notes

- Do not resolve conflicts by restoring the former PowerShell bootstrap.
- Keep `update-config.json` keys and release signing outside this branch.
- Re-run the combined candidate after INVENTORY-01 and SUDARI-UX-01 integration because both can affect shutdown consent and packaged contents.

## Preserved prior integration handoff

The beta.24 source carried the following B19 handoff. It remains historical context and is not an authorization to release beta.25.

### B19-FINAL-INT 인계

최종 통합 브랜치는 `integration/beta19-final`이다. 보호 RC `fa48787c59628cdc9383c8002dbe614e435b3523`에서 출발했다. 제품 변경과 검수 결과는 [통합 보고서](B19-FINAL-INTEGRATION-REPORT.md)를 참조한다.

#### B19-RELEASE-RC

1. 별도 패키징 승인 후 통합 보고서에 기록한 제품 Source를 고정한다. 보호 RC의 버전, 설치 계약, 승인 Desktop OAuth 설정 및 기존 빌드 입력의 provenance를 재사용한다.
2. 승인된 Storage Guardian 기준의 Windows runner에서 NSIS·Portable 한 쌍을 만들고, 각 실행 파일의 SHA-256과 내장 Source, 서명, 업데이트 설정, Google Calendar 제품 설정 및 수다리 projection CJS 포함을 확인한다.
3. 격리 프로필에서 Palette Only, Wide 그리드, 설정과 개별 업무 창, 수다리 인접 배치, 다른 창의 미저장 입력 보호 및 사용자 자료 이관을 집중 검수한다. 실제 OS DPI, 작업표시줄과 다중 모니터를 Linux 화면 증거와 구분한다.
4. 실제 Google 계정 동의 및 일정 읽기·쓰기·해제, 실제 AI, 최신 후보 업데이트는 각각 승인된 범위에서 실시한다. 기존 공개 Release, 운영 업데이트, 운영 DB 및 모바일 활성화는 HOLD다.
