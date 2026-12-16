# BETA25-DIALOG-EL-01 통합 인계

## 1. 종합 판정

**PARTIAL**

승인 범위의 Electron 공통 다이얼로그 구현, 보안 계약 검사, 관련 자동 회귀, Windows 제품 빌드 및 실제 Electron 실행 검수는 통과했다. 다만 기준선 전체 Electron 테스트에는 이번 변경과 무관한 기존 실패가 있으며, 물리 다중 모니터·운영체제 표시 배율 변경 및 다크 모드는 검수하지 못했다. 따라서 전체 통합 후보 PASS로 과장하지 않고 PARTIAL로 동결한다.

전체 beta.25 통합, main 병합, 버전 변경, Release, 자동 업데이트, 운영 DB 및 홈페이지 변경은 모두 HOLD다.

## 2. Source와 브랜치

- 저장소: `school-health-hub/BOGUNON_DESK`
- 기준 Release: `v2.0.0-beta.24`
- 기준 Source: `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`
- 독립 브랜치: `fix/beta25-dialog-electron`
- 제품 구현 commit: `fec76f6dfaa843430bf439bfbb3deae930a1eb83`
- Windows QA 대상 commit: `1c0977e96cccc3bedae75195d9b65cf1174aa5bf`
- 이 문서가 추가된 최종 HEAD: 문서 동결 commit 참조

독립 worktree를 기준 Source에서 직접 생성했으며 Tauri 계열 main을 개발 기준으로 사용하지 않았다. 원래 `fix/beta25-dialog-ux` 작업 트리와 기존 승인 브랜치는 변경하지 않았다.

## 3. 구현 및 변경 파일

제품 구현:

- `electron-p0/admin-protocol.ts`
- `electron-p0/main/admin-ipc.ts`
- `electron-p0/main/main.mts`
- `electron-p0/preload/preload.cts`
- `electron-p0/preload/palette-preload.cts`
- `electron-p0/renderer/AdminReviewDialog.tsx`
- `electron-p0/renderer/SurfaceDialog.tsx`
- `electron-p0/renderer/bridge.d.ts`
- `electron-p0/renderer/main.tsx`
- `electron-p0/renderer/palette/main.tsx`
- `electron-p0/renderer/soft-rose.css`

검수:

- `electron-p0/tests/admin-review-dialog.test.tsx`
- `electron-p0/tests/school-portal-wiring.test.ts`
- `electron-p0/e2e/dialog-electron-qa.e2e.ts`
- `.github/workflows/beta25-dialog-electron-windows.yml`
- `docs/BETA25_DIALOG_EL_01_HANDOFF.md`

## 4. 구현 범위

기존 `SurfaceDialog`를 확장해 BOGUNON의 아이보리·뮤트 로즈 토큰, 둥근 모서리, 내부 스크롤 및 화면 경계 대응을 유지했다. `AdminReviewDialog`는 다음 계약을 제공한다.

- 한 번에 하나의 검토 요청만 활성화
- 안전한 기본 포커스를 취소에 부여
- ESC, 취소 버튼, 배경 클릭 취소
- Tab/Shift+Tab 순환과 닫기 후 이전 포커스 복원
- 중복 확인 및 중복 응답 방지
- 컴포넌트 해제 시 안전한 취소
- 접근성 이름과 설명
- 실제 대상 시스템, 현재 학교 또는 학교 미등록, 설정 URL, 학교망/외부망 표시
- eVPN 가능성, 자동 로그인 미지원, 인증서·비밀번호 미저장, 사용자 등록 URL 출처 미보증 안내

일정 상세 화면과 일정 데이터 기능은 구현하지 않았다. 공통 토큰, 프레임 및 경계 처리만 향후 재사용 가능하다.

## 5. Tauri 후보에서 선택적으로 참고한 범위

`fix/beta25-dialog-ux`의 시각 언어, 사용자 확인 순서, 접근성 및 화면 경계 테스트 의도만 참고했다. Tauri 브랜치 병합·일괄 cherry-pick·런타임 코드 복사는 하지 않았다. Electron의 기존 Main/Preload/Renderer 경계를 기준으로 별도 구현했다.

## 6. Electron 보안 계약 보존

- Renderer에는 임의 URL 또는 임의 IPC 채널 권한을 추가하지 않았다. Preload는 고정된 검토 요청 수신/응답 API만 노출한다.
- Main의 기존 URL 허용 규칙, 실행 권한, sender/frame/URL 검증을 유지했다.
- 검토 응답은 요청 ID와 원래 WebContents/프레임에 결합되며 중복·오래된·다른 발신자의 응답은 무시된다.
- 사용자 승인 뒤에도 학교·환경·URL을 다시 읽고 재검증한다.
- 기존 비로그인 HEAD 연결 검사와 추가 동의 절차를 유지했다.
- 취소, ESC, 배경 취소, 창 파괴 및 timeout에서는 `shell.openExternal`을 실행하지 않는다.
- 실제 로그인, 인증정보 입력·저장, 자동 로그인 및 업무 처리는 수행하거나 추가하지 않았다.
- OS 파일 선택, UAC, 인증서 및 보안 승인창은 변경하지 않았다.
- 제품 전체 `window.confirm` 일괄 교체는 하지 않았다.

## 7. 자동 검사 결과

### PASS

- 로컬 관련 Vitest: 4 files / 21 tests PASS
- 로컬 `npm run electron:p0:build`: PASS
- `git diff --check`: PASS
- Windows Rust 계약: 59 + 16 tests PASS
- Windows 관련 Electron 회귀: 6 files / 32 tests PASS
- Windows production build: PASS
- Windows 실제 Electron E2E: 1 test PASS (10.7초)
- 동적 학교명 `QA 긴 학교명 ...`, 설정 URL, 외부망 문구 표시
- ESC 및 배경 클릭 취소, 중복 응답 방지, 경계 내 표시
- 공통 다이얼로그 단위 검사의 취소·확인 1회·포커스 순환/복원·미등록·해제 취소
- 포털 wiring 검사의 URL 오류, 연결 실패, 설정 진입, 추가 동의 및 승인 전 외부 실행 금지

성공 workflow:

- Run: [49692701285](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49692701285)
- Source: `1c0977e96cccc3bedae75195d9b65cf1174aa5bf`
- Windows Server 2025 / GitHub-hosted runner
- Artifact: `BETA25-DIALOG-EL-01-1c0977e96cccc3bedae75195d9b65cf1174aa5bf`
- Artifact ID: `16952191102`
- Artifact ZIP SHA-256: `51995690064bb61e95b660a58b9d2409a4d56b7aaaba3ed75d7f2ad5f7b936ac`
- 보존 기간: 14일

### FAIL — 기준선 기존 전체 회귀

전체 Electron 회귀를 같은 계열 Source에서 별도로 실행한 run `49689318413`은 실패했다. 실패는 이번 변경 파일 밖의 기준선 기존 불일치로 확인했다.

- `ai-ui.test.tsx`: 과거 버튼 문구 `클립보드 API Key로 연결`을 기대하지만 제품 문구는 `복사한 API 키로 연결`
- P0 dashboard 계열: 기존 `WorkspaceDataProvider가 필요합니다` 예외
- record helper 계열: 기존 AI 차단 상태 기대 불일치

요청 범위가 실제 결함의 최소 수정으로 제한되어 있고 다이얼로그 변경과 인과관계가 없으므로 이 브랜치에서 수정·리팩터링하지 않았다. 이후 성공 workflow는 변경 영향 범위와 보안 경계의 관련 회귀를 명시적으로 실행한다.

### NOT RUN

- 물리 다중 모니터 배치
- Windows 설정을 실제 변경한 물리 DPI 배율별 검수
- 다크 모드: 기준 Electron 제품 지원 범위가 확정되지 않아 PASS 처리하지 않음
- 설치 패키지로 설치된 호스트: workflow의 같은 checkout에서 만든 unpackaged `build/electron-p0-app`을 Electron 45.2.1로 실행함
- 실제 운영 사이트 로그인, 업무 처리 및 실제 외부 브라우저 열기

## 8. 실제 Windows 화면 증거

실제 Windows runner에서 제품 build를 Electron으로 실행하고 `--force-device-scale-factor=1.5`를 적용했다. 740×620 창을 주 작업영역 우하단에 배치한 뒤 실제 다이얼로그의 긴 학교명, 실제 설정 URL, 외부망 안내 및 버튼 가시성을 확인했다.

캡처 `portal-review-150dpi-small-window.png`와 `qa-result.json`은 위 artifact에 보존했다. 이는 합성 DOM 스냅샷이 아니라 Windows의 실제 Electron 프로세스 캡처다. 단, 150%는 Chromium 강제 배율이며 물리 모니터/Windows 표시 설정 변경 검수와 동일하다고 주장하지 않는다.

## 9. 기존 기능 보호 범위

Palette 및 주 제품 Renderer 양쪽에 host를 장착했으며 기존 Dock, MY FINANCE, 수다리, 개인 업무 도구, 학교 공간, 학교 전환, 설정 및 업데이트 경로를 변경하지 않았다. 공통 `SurfaceDialog`의 기본 배경 동작은 그대로 두고 관리자 검토에서만 opt-in했다. 관련 soft-rose surface, native workspace, TD2 workspace 테스트가 Windows 관련 회귀 묶음에서 통과했다.

화면 배치, 메모, 폴더, 구매 도우미, 공문 교체 기능 자체의 전체 수동 Windows 시나리오는 NOT RUN이다. 이 영역의 파일은 변경하지 않았고 기존 사용자 확인 절차도 일괄 교체하지 않았다.

## 10. Storage Guardian 및 산출물 출처

- Windows workflow에서 C/F 여유 공간과 RAM을 먼저 검사했다.
- `subst F:` 아래에 npm cache, Cargo home/target, 빌드 target, QA profile 및 증거를 격리했다.
- 기존 캐시를 삭제하지 않았다.
- 검수 바이너리는 성공 run의 `1c0977e...` checkout에서 production build한 unpackaged Electron 앱이다.
- 공개 beta.24 바이너리, 운영 설치 호스트, 운영 DB 및 업데이트 채널은 변경하지 않았다.

## 11. 예상 충돌

`fix/beta25-inventory-entry`, `fix/beta25-sudari-menu`, `fix/beta25-update-ux`는 기준 Source와의 변경 파일 교집합이 없어 직접 충돌 가능성이 낮다. Tauri 다이얼로그 후보는 아키텍처와 구현 경로가 다르므로 병합 대상이 아니다.

향후 Electron Renderer shell, `SurfaceDialog`, `soft-rose.css`, preload 또는 `main.mts`를 함께 변경하는 후보와는 의미 충돌 가능성이 있다. 통합 시 아래 파일을 기능 단위로 선별 반영하고 보안 경계 테스트를 다시 실행해야 한다.

## 12. 통합 시 선별 반영 범위

1. 프로토콜 및 Main review handshake: `admin-protocol.ts`, `main/admin-ipc.ts`, `main/main.mts`
2. 최소 Preload bridge: 두 preload 및 `renderer/bridge.d.ts`
3. 공통 UI: `AdminReviewDialog.tsx`, `SurfaceDialog.tsx`, 두 renderer mount, `soft-rose.css`
4. 보안/상호작용 테스트와 Windows workflow

제품 implementation commit 이후의 QA commit들은 Windows workflow 및 E2E 창 식별 안정화만 포함한다. 통합 담당자는 이 문서를 포함한 브랜치 HEAD를 검토하되 Tauri 후보를 병합하지 않는다.

## 13. 잔여 위험과 동결 상태

- 기준선 전체 Electron suite의 기존 실패가 해소되기 전에는 전체 회귀 PASS가 아니다.
- 물리 DPI, 다중 모니터, 다크 모드 및 설치 패키지 호스트는 후속 실제 장비 검수가 필요하다.
- GitHub-hosted runner의 캡처는 14일 후 만료되므로 통합 설계방에서 장기 보존이 필요하면 승인된 증거 저장소로 이전해야 한다.
- Actions가 사용하는 일부 공식 action의 Node 20 deprecation 경고가 있으나 이번 run 결과에는 영향이 없었다.

이 브랜치는 독립 개발 결과로 동결한다. 후속 총괄 승인 전 main 병합, beta.25 통합 및 출시는 진행하지 않는다.
