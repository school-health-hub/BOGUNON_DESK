# BETA25-DIALOG-UX 통합 인계

## 최종 판정 (UX-02)

Windows 검수 대상 자체는 PASS했지만 **전체 beta.25 통합 후보 지정은 HOLD**한다. 이유는 다음 두 가지다.

1. 공개 beta.24 제품 Source `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`는 Electron release 계열이고, 본 구현의 제품 Source `004c2894f2d652d56c32a8576bae0d567cce4243`는 `origin/main`의 Tauri 계열이다. 공통 기준점 `a7717f1e1b2234a568f8877adae8c42f8a4d262b` 이후 beta.24 쪽 712개, 본 구현 쪽 7개 커밋으로 분기되어 있어 beta.24의 직접 후속 패치가 아니다.
2. 현재 Source에는 별도 다크 테마 전환 구현이 없다. 다이얼로그는 기존 토큰을 재사용하지만 실제 다크 모드 제품 검증은 수행할 대상이 없었다. Windows 실제 검수는 runner 기본 배율에서 수행했고, 150%는 합성 Playwright 검수다.

따라서 전체 통합 설계방은 beta.25의 기준 제품 계열을 먼저 확정하고 선택적으로 이 변경을 이식해야 한다. main 병합, Release, 운영 DB·홈페이지·자동 업데이트 변경은 계속 HOLD한다.

## 범위와 동결

- 작업 브랜치: `fix/beta25-dialog-ux`
- 제품 구현 동결 Source: `004c2894f2d652d56c32a8576bae0d567cce4243`
- Windows QA 하네스 Source: `a1d229e1f2b8e61cd97a5f941aa9de3e1f8bc1dc`
- `004c289..a1d229e`는 `.github/workflows`와 `scripts/qa`만 변경하며 제품 `src`, `src-tauri`, package manifest는 동일하다.
- 공통 자체 다이얼로그와 업무포털 실행 확인 UX만 변경했다.
- 공개 beta.24, 운영 DB, 홈페이지, 자동 업데이트 및 출시 채널은 변경하지 않았다.
- 이 문서 작성 시점부터 beta.25 통합 승인 전까지 본 변경의 기능 개발을 동결한다.

## 구현 계약

- 업무포털 URL은 실행 시 기기 설정에서 읽고, 학교명은 로그인 사용자의 학교 정보에서 읽는다. 값은 제품 코드에 하드코딩하지 않는다.
- 합성 QA 화면의 학교명·URL은 `src/qa/DialogQa.tsx`에만 있으며 운영 앱 번들 진입점에서 사용하지 않는다.
- 취소, ESC, 배경 클릭 시 네이티브 실행 IPC를 호출하지 않는다.
- 확인 후에도 기존 `execute_desktop_action` → Rust URL 파싱 → `browser_launcher` 계약을 그대로 사용한다.
- 로그인·인증정보 저장·자동 로그인·업무 자동화는 추가하지 않았다.
- 운영체제 파일 선택창, UAC, 인증·보안 승인창은 기존 네이티브 구현을 유지한다.

## 제품 변경 파일 (`b44c6c6..004c289`)

- 공통 다이얼로그/스타일: `src/components/dialog/AppDialogContext.tsx`, `src/components/dialog/AppDialogContext.test.tsx`, `src/styles/components.css`, `src/App.tsx`
- 업무포털 흐름: `src/components/dashboard/useDesktopNavigation.ts`, `src/components/dashboard/useDesktopNavigation.test.ts`
- 공통 확인창 적용: `DashboardCanvas.tsx`, `DesktopSettingsPanel.tsx`, `OfficialDocumentPanel.tsx`, `PurchaseDraftEditor.tsx`, `PurchaseHelperPanel.tsx`, `QuickMemoEditor.tsx`
- 합성 QA 및 자동화: `.github/workflows/beta25-dialog-ux-windows.yml`, `qa/dialog.html`, `src/qa/DialogQa.tsx`, `scripts/qa/beta25-dialog-visual.mjs`
- QA 의존성/인계: `package.json`, `package-lock.json`, 본 문서

후속 QA 전용 커밋은 `scripts/qa/beta25-dialog-native.mjs`, `scripts/qa/windows-beta25-dialog-native.ps1`과 workflow만 변경했다.

## 공통 적용

화면 배치 초기화/프리셋, 빠른 메모 삭제, 폴더 즐겨찾기 삭제, 구매 작업/템플릿/열 설정, 공문 원문 교체 확인을 공통 다이얼로그로 전환했다. 업데이트·AI·MY FINANCE의 기존 자체 다이얼로그와 OS 파일 선택창은 이미 제품 자체/운영체제 목적에 맞는 구현이므로 유지했다.

## 자동 검수와 증거

### 재사용한 동일 Source 회귀 결과

- Run `49674474198`, SHA `004c2894f2d652d56c32a8576bae0d567cce4243`: SUCCESS.
- 기존 182개 파일 / 1,199개 Vitest, Windows 프런트엔드 빌드, Rust launcher 테스트, 합성 시각 검수를 모두 통과했다.
- Evidence artifact `16943826152`, `beta25-dialog-ux-004c2894f2d652d56c32a8576bae0d567cce4243`, 110,337 bytes, 만료 `2027-01-14T23:43:54Z`.
- Run URL: `https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49674474198`

### 최종 Windows 제품 검수

- Run `49678924701`, SHA `a1d229e1f2b8e61cd97a5f941aa9de3e1f8bc1dc`: SUCCESS.
- GitHub-hosted `windows-2022`에서 프런트엔드와 `x86_64-pc-windows-msvc` Rust launcher 검사를 통과했다.
- 검수 바이너리: 해당 run이 같은 checkout에서 `npm run tauri build -- --target x86_64-pc-windows-msvc --no-bundle`로 생성한 unpackaged `school-health-desk.exe`. 설치형 beta.24나 운영 PC 바이너리가 아니다.
- 실제 Windows 제품 WebView에서 합성 URL `https://portal.example.invalid/qa-dialog`를 기기 설정 IPC로 저장한 뒤 명령 팔레트의 업무포털 메뉴를 실행했다.
- 실제 제품 판정값: URL 표시, 시스템명 표시, 로그인하지 않은 상태의 학교 정보 fallback, eVPN/자동 로그인 금지/공식 출처 미검증 안내, 화면 경계, ESC 취소, 취소 버튼, 확인 버튼 종료, 종료 후 MY FINANCE 위젯 사용 가능 여부가 모두 `true`였다.
- 동적 학교명은 운영 로그인 없이 `useDesktopNavigation.test.ts`의 사용자별 학교 상태 계약으로 검증했다. 실제 계정·학교·업무포털 로그인은 사용하지 않았다.
- Evidence artifact `16945194680`, `beta25-dialog-ux-a1d229e1f2b8e61cd97a5f941aa9de3e1f8bc1dc`, 330,195 bytes, 만료 `2027-01-15T00:27:19Z`. 실제 Windows 제품 캡처, 합성 100%·150% 캡처와 JSON 보고서를 포함한다.
- Run URL: `https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49678924701`

### 실패 이력과 수정

- Run `49674911911`은 제품 빌드·Rust·합성 검수까지 PASS 후, CDP 연결 WebView의 `page.viewportSize()`가 `null`인 QA 판정 결함으로 FAIL했다.
- 제품 코드는 변경하지 않고 WebView의 실제 `innerWidth/innerHeight`로 경계를 측정하도록 최소 수정했고 최종 run에서 PASS했다. 실패 artifact도 GitHub Actions에 보존했다.

### 검증 범위와 제한

- 라이트 모드: 합성 및 실제 Windows 제품 PASS.
- 다크 모드: 현재 제품 Source에 테마 전환 구현이 없어 NOT RUN. 테마 지원이 있는 다른 beta.25 제품 계열로 이식할 때 별도 실제 검수가 필요하다.
- 화면/DPI: 실제 Windows runner 기본 환경 PASS. 합성 1440×900 @100%, 820×620 @150% PASS. 실제 Windows 150% 및 멀티모니터는 NOT RUN.
- 설치 호스트: GitHub-hosted 일회용 Windows 2022 runner. unpackaged release 바이너리이며 NSIS 설치·업데이트·운영 데이터는 사용하지 않았다.
- 실제 확인 버튼은 합성 `.invalid` URL에만 실행했고 운영 사이트 로그인·업무 처리는 하지 않았다.

## 기존 통합 후보 충돌

`origin/fix/beta25-inventory-entry`, `origin/fix/beta25-sudari-menu`, `origin/fix/beta25-update-ux`는 모두 `a7717f1` 기준의 대규모 분기다. 세 후보 모두 본 변경과 `package.json`, `package-lock.json`, `src/components/dashboard/DashboardCanvas.tsx`, `src/components/desktop/DesktopSettingsPanel.tsx`, `src/components/desktop/QuickMemoEditor.tsx`, `src/styles/components.css`가 중첩된다. Git merge-tree에서 package manifest/lock과 공통 CSS의 실제 content conflict가 확인되었다. 자동 병합하지 말고 확정된 beta.25 기준 Source에 선택 이식한다.

통합 승인자는 Actions artifact, 전체 테스트 결과, `git diff --check`를 확인한 뒤 별도 beta.25 통합 설계 승인 절차를 진행한다.
