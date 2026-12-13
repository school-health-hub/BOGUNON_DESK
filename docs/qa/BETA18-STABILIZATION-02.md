# BETA18-STABILIZATION-02 — C01 전체 업무 창 종료 보호

기준: `bc5e1bce5c5217b9b39de5bdcfbf491cb92c5ea4` (D01·D02 제품 `99ed065f0c10de6381968906ed9be42034d18681`). 기존 `fix/beta18-stabilization`에서만 작업.

## 판정 및 Source

**C01 확인 범위 PASS / 안정화 통합 소스 후보 CONDITIONAL.** 전체 production Main 종료와 실제 NSIS 업데이트는 실행하지 않았으며, 병합·재패키징·출시는 HOLD다.

- 제품 Source: `28fde9bce0771d1032ae6a3f2e0c448e0c030971`
- 다중 창 7개 PASS Source: `679783f1705b0e327a59595dc68dce0dcf550589`
- 남은 모듈 묶음 PASS Source: `9d5a1c2c17908bc70f8cc072db11c5fa26c03d77`
- 두 검수 Source의 제품 및 emit 해시는 동일하다. 후속 workflow는 앞선 Source와 제품·Host Main·Host Renderer·빌드 스크립트 diff가 0인지 확인한 뒤에만 7개 결과를 재사용한다. [재사용 검증 JSON](beta18-stabilization-02/SOURCE-REUSE.json)
- [통합 캡처·검사 기록](beta18-stabilization-02/README.md)

## 집중 검증 결과

Cloud `windows-2025`, Node 24, 격리 profile, 합성 자료, 외부 네트워크 차단, 1 worker. 원래 ASAR JS는 제거하고 현재 Source에서 Main/Preload를 emit했다. 실제 설치본을 재생성하지 않았다.

|검사|결과 / 근거|
|---|---|
|변경 제품 allowlist·git diff --check|PASS — 승인 19개 제품 파일 외 변경 없음|
|제품 Renderer·개발 Host TypeScript|PASS|
|Main 및 두 Preload 현재 Source emit / 의존 import|PASS|
|제품 및 Host Renderer Vite build|PASS — 설치본 패키징 아님|
|coordinator·소유권·stale 응답·통신 실패·Main wiring Node 계약|4 PASS|
|실제 Electron 격리·IPC 경계|1 PASS|
|모든 창 승인 후 실제 개발 Host app.quit|PASS — 두 창 closed·will-quit·프로세스 종료, fixture 강제 종료와 구분|
|명시적 구매 세션 닫기·취소·재열기|PASS — 유지된 자료 재열기 시 guard 복원, 자동 삭제 없음|
|실제 3 BrowserWindow 승인 예약·전역 취소·합성 업데이트 handoff 실패 복원|PASS|
|실제 Palette Preload + Composer 미저장·닫기 취소·명시적 입력 닫기|PASS|
|독립 TaskEditor 저장 후 종료 허용·닫힌 참가자 제거|PASS|
|다른 창 저장 중 차단·저장 실패 입력 보존·성공 재시도|PASS|
|응답 누락·중복 요청·Renderer prepare 오류|PASS — 안전 보류 및 입력 활성 복원|
|공문·구매·Inventory·Finance·완성 소식지 guard 연결|PASS — 한 개 묶음 시나리오 안에서 실제 5개 제품 모듈 확인|
|D01·D02 영향 회귀|기존 2 PASS 재사용 — 아래 원본 run 보존, AI 서비스/분류/TaskEditor 제품 코드 변경 없음|

위 Electron C01 8개 시나리오는 **7 PASS 재사용 + 남은 모듈 묶음 1 PASS**다. 한 번의 8 PASS 실행이라고 표시하지 않는다. 앞선 suite의 마지막 소식지 검사에는 합성 프로젝트 생성 전제가 누락되어 FAIL이 남아 있다. 해당 원본 실패를 지우지 않고 프로젝트 생성 절차를 보완한 뒤 그 묶음만 다시 실행했다. 실제 사용자 기능 결함으로 분류하지 않는다.

- 7 PASS 원본: [Actions 49090599476](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49090599476), [Artifact 16666358229](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49090599476/artifacts/16666358229), 1,422,956 bytes, SHA-256 `2aaa45c2e8dcd0ca140ec12b2dfb2db714f52f7e4b0090763b1fbf3e38284971`. 만료 2027-01-12 18:07:45 KST.
- 나머지 묶음 PASS: [Actions 49091091484](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49091091484), [Artifact 16667160023](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49091091484/artifacts/16667160023), 834,650 bytes, SHA-256 `c8d022de762e85d124b732c2f769e17bad2b777ad6768792825fd72b97364744`. 만료 2027-01-12 18:12:36 KST.
- 두 run 모두 종료 후 소유 QA Main·Renderer·native helper 잔여 프로세스 0. Artifact는 합성 검수 증거이며 NSIS·Portable 실행본이 아니다.

## 확인된 원인과 수정

기존 UpdateWorkRegistry는 Renderer별 메모리이며 Main 종료 동의는 주 업무 창 하나만 요청했다. Palette의 미저장 입력은 다른 registry에 있어 전체 종료 승인에 반영되지 않았다. LocalTaskComposer, 일정 편집, 빠른 메모, Palette 편집/설정의 global guard 누락도 확인했다.

제품의 업무 도구들은 주 업무 Renderer 내부의 NativeWorkspace로 열리며, 독립 할 일 등록은 Palette 내부 컴포넌트다. 모니터별 Palette는 별도 BrowserWindow다. 업데이트 알림 창은 업무 입력을 소유하지 않는다.

Main의 WorkExitCoordinator가 등록된 주 업무 창과 모든 모니터의 Palette를 모두 소유자·정확한 URL·메인 프레임으로 확인한다. 순서대로 요청하며 주 업무 창은 마지막에 기존 소식지 저장·폐기 확인을 진행한다. 각 승인 창은 body inert와 native window 비활성화로 입력을 예약한다. 모든 현재 참여 창이 승인하고 저장 작업이 없을 때만 종료/업데이트 helper 단계로 넘어간다. 타임아웃(제품 120초), 준비 미완료, 통신 실패, 응답 오류, Renderer 종료/재탐색은 승인으로 간주하지 않는다. 중복 종료 요청은 거부하고 닫힌 창은 registry에서 제거한다.

어느 창이 거부하거나 업데이트 준비가 실패하면 전체 예약을 해제한다. 새 미저장 상태가 발생하면 이전 승인도 철회한다. 자동 저장·입력 폐기는 하지 않는다. 소식지 Scene의 기존 저장/폐기 확인을 재사용하고 취소 신호는 확인 UI만 닫으며 원고를 지우지 않는다.

업데이트는 기존 승인·검증·helper 계약을 유지한다. 전체 동의 이후에만 lease를 확정하며 helper 실패 시 입력을 복원한다. 실제 NSIS 설치 성공을 개발 Host 결과로 주장하지 않는다.

## 모듈별 적용 범위

|대상|연결|
|---|---|
|주 업무 창·Desktop Palette|각 Renderer endpoint와 Main 전체 종료 lease|
|LocalTasksPanel|D01 dirty/saving 계약 유지, global endpoint로 전달|
|LocalTaskComposer|미저장/미리 채운 제목·저장 중·pending task guard 및 기존 명시적 취소|
|일정 편집|DESK·BOGUNON·Google 편집 dirty와 저장 중 상태, 기존 native close 재사용|
|빠른 메모|읽기/저장 중, 마지막 성공 저장 값과 현재 입력 비교|
|공문작업실·공문 AI|기존 원문/이미지/분석/후보/저장 guard 재사용|
|Purchase Helper|기존 세션 guard + 가져오기/이미지/출력/미적용 편집 작업. 확인 전 session invalidate 제거. 숨겨진 채 유지되는 세션의 명시적 닫기 승인은 해당 내용 snapshot에만 적용하고, 다시 열거나 내용이 바뀌면 보호 복원(자료 삭제 없음)|
|NEWSLETTER 완성 이미지|기존 등록/교체/승인/복원/출력 guard 및 Main pending 재확인|
|NEWSLETTER Scene|기존 저장·폐기·취소 확인을 마지막 참가자의 prepare에 연결|
|생활기록부·Inventory|기존 guard와 NativeWorkspace close 재사용|
|Finance|기존 보수적 편집 guard 유지, native close에 처리 중/대화상자/편집 확인 연결|
|SUDARI|기존 설정 flush 유지, 새 저장 형식 없음|

## 검증 경계

수정한 Main 모듈과 두 Preload를 현재 Source에서 TypeScript로 새로 emit한다. 과거 ASAR JavaScript는 제거하며 기존 승인 Artifact에서는 native CLI 자원만 재사용한다. 개발 Host는 실제 복수 BrowserWindow와 실제 IPC를 사용하되 일반 불투명 프레임 창, 격리 합성 자료, 외부 네트워크 차단 상태다. Palette 역할 창은 실제 Palette Preload와 공용 제품 입력 컴포넌트를 사용한다.

production Main 전체 entry의 tray/OS 종료/서비스 전체 flush/실제 투명 Palette는 Host에서 실행하지 않는다. production Renderer는 별도 타입 검사와 Vite build, source wiring 검사 대상이다. Scene 소식지의 실제 사용자 저장·폐기 modal 상호작용, 생활기록부 실제 파일 작업, Windows 세션 강제 종료, 실제 업데이트 NSIS 인계·서명·설치·재실행은 NOT RUN이다.

실제 공문 AI 현장 실패 원인은 여전히 미확정이다. D02 공급자 분류·개인정보 비노출·승인·입력 보존 계약과 기존 증거를 보존한다. 완료 업무 제목 접두사 selector 불일치는 별도 결함으로 유지하고 변경하지 않는다.

## 보호 및 HOLD

사용자 저장 schema, 계정/OAuth, 디자인, 공식 PNG, 서명키/피드/버전은 변경하지 않는다. 기존 D01·D02 보고서와 실패/성공 증거는 보존한다. 기존 beta.18 실행본과 통합/독립/main 브랜치도 변경하지 않는다.

설치본 생성·통합 브랜치 병합·main 병합·공개 Release·운영 피드는 HOLD. 이 결과는 안정화 소스 후보이며 공개 출시 승인이 아니다.

## 실제 제품 변경 파일

- `electron-p0/main/work-exit.ts`
- `electron-p0/main/main.mts`
- `electron-p0/main/desktop-surface-controller.ts`
- `electron-p0/preload/preload.cts`
- `electron-p0/preload/palette-preload.cts`
- `electron-p0/renderer/bridge.d.ts`
- `electron-p0/renderer/P0App.tsx`
- `electron-p0/renderer/palette/PaletteApp.tsx`
- `electron-p0/renderer/local-tasks/LocalTaskComposer.tsx`
- `electron-p0/renderer/local-calendar/LocalCalendarPanel.tsx`
- `electron-p0/renderer/adapters/PersistentMemo.tsx`
- `electron-p0/renderer/purchase/PurchaseSession.tsx`
- `electron-p0/renderer/purchase/PurchaseImportControls.tsx`
- `electron-p0/renderer/purchase/PurchaseImageImport.tsx`
- `electron-p0/renderer/purchase/components/desktop/PurchaseHelperPanel.tsx`
- `src/components/workspace/UpdateWorkGuard.ts`
- `src/components/workspace/RendererExitGuard.ts`
- `src/newsletter/NewsletterStudio.tsx`
- `src/my-finance/FinanceScreen.tsx`

검수 도구 변경은 `scripts/qa/electron-host/{main.mjs,renderer.tsx,host.spec.mjs,rebuild-runtime.mjs,c01.test.mjs}` 및 scoped Actions workflow다. 해당 인터페이스는 개발 Host에만 존재하며 설치본에 넣지 않는다.

[기존 D01·D02 결과](BETA18-STABILIZATION-01.md). D01의 제품 TaskEditor 및 D02 분류/파서/서비스 코드는 C01에서 변경하지 않았다. Renderer 종료 endpoint 영향이 있는 D01 편집과 D02 오류 안내만 집중 재검증하며, 기존 실제 AI 미실행·현장 원인 미확정 판정도 유지한다.

## 이전 실행 실패의 보존

- `7c291d7e11a7f6bd4af06244892105d5f6d44253`: C01 최초 제품 변경. Main/두 Preload emit, 타입 검사, 제품 Renderer build, coordinator 4건 통과. 보안 probe는 미등록 호출의 거부 방식을 반환형 오류로 기대해 실패했으며, 차단 자체를 완화하지 않고 테스트 기대를 수정했다.
- `02c9bedc438292b8961c179c797a7d26e8f8cb87` / [run 49084414404](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49084414404): D01·D02 영향 회귀 2 PASS. 다중 창 보호의 assertion과 캡처 후 Host teardown에서 정지했다. suite 전체 PASS로 산입하지 않는다. [당시 증거](beta18-stabilization-02/diagnostic-02c9bedc438292b8961c179c797a7d26e8f8cb87/README.md). 원본 Artifact 16664077571 SHA-256 `a9c4f94a681a5cde63b14d33dc437740222deb5e9a32f06d47ff381e190ca30a`.
- `1aaf0744ccfcfbdf44bd2a0749e923c0c9c20d9b` / [run 49088182014](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49088182014): 모든 Renderer 승인·lease seal 뒤 네이티브 종료 probe가 타임아웃. 잔여 QA Electron 프로세스 3개로 정리 검사도 FAIL. 후속 7건은 fail-fast에 따라 NOT RUN. [실패 trace와 프로세스 증거](beta18-stabilization-02/diagnostic-1aaf0744ccfcfbdf44bd2a0749e923c0c9c20d9b/README.md). Artifact 16664964810 SHA-256 `fb955570cb37a0a4efac95ec79d6cf6115c874bd44b469e142c72f3a8108c0fc`.

Host는 제어 함수를 Renderer load 전에 등록하고, 제품 종료 승인과 합성 fixture 정리를 분리했다. 강제 fixture 정리가 필요하면 정확한 자체 QA PID 트리만 대상으로 하며 그 실행을 정상 종료 PASS로 인정하지 않는다. 네이티브 종료 검사는 fixture app.exit와 별도로 app.quit·창 closed·will-quit 및 잔여 프로세스를 확인한다. Git에 보존한 JSON/TXT는 줄바꿈을 LF로 정규화했으며 원본 바이트와 실패 trace ZIP은 원본 Artifact에 남아 있다.

## Host 종료 정지 원인

다중 창 검증 중 Host의 `child.on('closed',()=>owners.delete(child.webContents.id))`가 창이 파괴된 뒤 WebContents를 참조했다. 창 ID를 생성 시 보관하여 `owners.delete(childId)`로 정리하도록 수정했다. 제품 Palette는 이미 캡처한 senderId를 사용하는 구조라 이 Host 결함을 제품 결함으로 분류하지 않는다. 네이티브 창 활성화가 원인이라는 가설로 작성했던 실험 변경은 최종 제품에서 제거했다. 해당 실패 run과 Git 이력은 보존한다.

네이티브 종료 검사는 공유 종료 coordinator의 승인·seal 후 실제 개발 Host의 `app.quit()`, 두 창의 `closed`, `will-quit`, 프로세스 종료 및 잔여 프로세스를 확인한다. fixture 프로세스를 강제로 정리한 경우에는 정상 종료 PASS로 인정하지 않는다.

## 잔여 NOT RUN 및 별도 결함

- production Main entry의 tray/OS 종료부터 모든 서비스 flush까지의 전체 lifecycle, 실제 업데이트 창 승인·취소 및 NSIS helper 인계·설치·재실행.
- production Palette 전체 React tree의 투명 창·Dock·모니터 전환·DPI, 절전 복귀. Host의 Palette 역할 창은 실제 Palette Preload와 공용 입력 컴포넌트이지 실제 투명 Desktop Surface가 아니다.
- Scene 소식지의 실제 저장·폐기·취소 UI 전 과정을 전역 종료와 결합한 검증, 생활기록부 실제 파일 가져오기·출력, 실제 파일 선택/저장 대화상자, 실제 AI·OAuth·운영 계정/서버 CRUD.
- 공문 이미지/미등록 후보, 각 도구 출력 중·Finance planning/백업/복원 등은 기존 guard와 새 전역 endpoint의 소스 연결을 확인했으며 모든 하위 작업 상태를 개별 Windows GUI로 다시 실행한 것은 아니다.
- 실제 Windows 강제 세션 종료·전원 차단·스토어 flush 실패 복구는 이 정상 종료 승인 검증과 구분한다.
- 완료 업무 제목 접두사 selector 불일치는 별도 미해결 항목. 실제 달력 완료 체크·취소선 UX와 비교 전 수정하지 않았다. 실제 현장 공문 AI 실패 원인은 여전히 미확정.

다음 승인 단계에서만 통합 브랜치 반영 및 하나의 새 검수 설치본을 검토한다. 기존 실행본·사용자 자료·beta.17·통합/독립 브랜치·main·OAuth·Ed25519 키·공개 Release·운영 피드는 변경하지 않았다.

## 최종 원격 보존 확인

제품 및 emit 해시 동일성 검증 후 증거 commit `ada933fce4b549228de42d065fd092075238c051`에 두 검수 Source와 PNG 33장(종료 시 캡처 포함)을 보존했다. [갤러리](beta18-stabilization-02/README.md)의 캡처는 합성 자료를 사용하는 실제 개발 Electron Renderer이며, production OS 합성 화면의 시각 PASS를 뜻하지 않는다. 구매 도우미의 빈 합성 품목과 Host 설정 연결 경고는 종료 보호 검수 상태이며 가져오기·설정 저장 성공 증거로 해석하지 않는다.

정상 종료는 실제 `app.quit`·두 창 `closed`·`will-quit`·ElectronApplication close·최종 소유 프로세스 0으로 확인했다. 원본 `C01-NATIVE-HOST-QUIT.json`의 `diagnostic.exitCode:0`은 검수 코드가 close 이벤트 성공을 0으로 표현한 값이다. OS 프로세스 종료 코드를 별도로 측정한 값으로 주장하지 않는다. [측정 의미](beta18-stabilization-02/NATIVE-QUIT-INTERPRETATION.json)

최종 제품 Source 이후 제품 경로 diff 0을 재확인했다. 다음 보호 브랜치는 작업 전후 SHA가 같다. 모든 소스 및 증거 push는 `fix/beta18-stabilization`의 fast-forward만 사용했다.

|보호 브랜치|확인된 SHA|
|---|---|
|`integration/beta18-sudari-newsletter`|`9a2654921c6a383b72addf2b55be6b31b1326534`|
|`codex/final-product-experience-fixes`|`cce545a90c75c54891f8ed285b129ceb4c7df174`|
|`main`|`b44c6c64995738af13a969352b4ccdac87af16e9`|
|`feature/sudari-beta18`|`100a20d598a1507fed9d9ee1a9d316159b9e6710`|
|`feature/newsletter-final-integration`|`5956077299a54ead1f4635ecdb9cb9cea8a0ac3f`|

통합 브랜치 병합·Windows 재패키징·main 병합·공개 Release·운영 업데이트 송출은 계속 HOLD다.
