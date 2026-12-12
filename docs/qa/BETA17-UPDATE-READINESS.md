# BETA.17 UPDATE READINESS

## 2026-12-12 동결 후보 및 업데이트 출시 준비 재확인

이 절이 현재 상태이며 아래 내용은 과거 구현·검증 이력으로 보존한다.

- 시각 동결 후보: **d860b0350a712abc88152c7b14e40ef909564583**. 출발 증거 HEAD: **d27535d9b69163c84587afb0f416bd8cd0f3fbfb**. 사용자 최종 시각 승인 전 확정 출시 Source로 취급하지 않는다.
- 이번 패키징 준비 Source: **21fb635f935bc839cfe7ee2cd85c068bed624f2c**, 버전 **2.0.0-beta.17**. 화면/기능/저장 schema/계정/Google 설정은 동결 후보와 동일하다.
- 확인된 출시 차단 결함 한 건만 수정: Main의 local-tasks.js가 runtime import하는 루트 task-links.js가 builder files whitelist에서 빠져 있었다. 기존 tsc 출력 구조를 유지하고 해당 파일만 포함했다. UI 재설계나 새로운 updater는 없다.
- 변경 파일: electron-p0/builder.json, scripts/electron-p0/runtime-package.test.mjs, scripts/qa/beta17-update-release-preflight.mjs, .github/workflows/final-product-experience-checks.yml. 마지막 세 파일은 검사 전용이다.
- **패키징 HOLD / 운영 자동 업데이트 HOLD**. 이번에는 installer/ASAR 생성·EXE 다운로드·키 사용·피드 변경을 수행하지 않는다.

### 실제 출시 조건과 해결 방안

|항목|현재 확인한 사실|필요한 다음 작업|
|---|---|---|
|Ed25519 키|beta.15 실제 서명 증거가 존재한다. “키 없음”으로 단정하지 않는다. 기존 signer는 보호된 Windows CurrentUser DPAPI 저장소 또는 BOGUNON_UPDATE_SIGN_KEY 입력을 지원하며 내장 public-key pin과 일치해야 한다.|원래 승인된 서명 머신/키 관리자가 현재 복호화 가능·pin 일치를 비밀값 없는 결과로 확인. 새 키 임의 생성·키 교체·DPAPI blob의 runner 복사는 금지.|
|CI 승인 경로|추적 중인 workflow에는 Electron manifest signer 호출이나 해당 Secret binding이 없다. GitHub Secret 등록 존재·환경 승인 권한은 현재 connector에서 확인할 수 없으므로 NOT VERIFIED.|관리자가 승인한 protected job/환경에 기존 키 사용 경로를 연결하고 승인 주체·접근 범위 확정. 개인키/Secret 값을 채팅으로 제출하지 않는다.|
|다른 서명 workflow|기존 main 전용 Tauri release workflow의 TAURI_SIGNING_PRIVATE_KEY는 별개 계약이다.|Electron 키로 오인하거나 main 보호를 우회하여 실행하지 않는다.|
|Authenticode|builder signExecutable=false, feed에 publisherSubject pin 없음. Ed25519 manifest는 배포 metadata 무결성이며 Windows 게시자 신뢰를 대신하지 않는다. 현재 schema2는 pin이 없으면 미서명 EXE도 검증 경로를 통과할 수 있다.|일반 사용자 자동 송출 전에 승인된 신뢰 가능한 게시자 서명과 검증 정책 확정이 필요하다. QA 자체 서명을 정식 서명으로 대체하지 않는다. 유료 서비스 신청은 하지 않았다.|
|NSIS 이전 호환성|appId kr.sungandi.schoolhealthdesk.electronp0, 사용자별 설치·승격 없음·설치경로 변경 UI 없음·제거 시 appData 삭제 false 유지.|격리 Windows에서 기존 설치 등록 경로를 실측하고 동일 경로 업그레이드를 확인한다. QA profile만 분리해도 설치 등록 충돌까지 격리되지는 않는다.|
|공개 beta / Preview|현재 저장소와 beta feed는 공개이며 beta는 비공개 접근 제어가 아니다.|비공개 Preview는 승인 계정 기반 broker와 단기 다운로드 권한 등 별도 승인 설계가 필요하다. 공용 PAT/관리자 키 내장은 금지. 그 전 암호화 QA Artifact는 예외적 검수 수단으로만 유지.|
|현재 공개 후보|v2.0.0-beta.15 공개 immutable prerelease, desktop-v2.0.0-beta.16은 Draft. 공개 beta.17 없음.|기존 Draft/태그/latest를 보존. beta.17도 prerelease이므로 stable 채널로 명칭만 바꾸지 않는다.|
|패키징 workflow|기존 승인 OAuth QA job의 Source/version gate는 과거 beta.16에 고정되어 있다.|패키징 승인 뒤 새 Source/beta.17을 허용하는 좁은 opt-in gate만 보완. 기존 native helper·OAuth secret 변환·암호화 경로 재사용. 무수정 실행 가능하다고 보고하지 않는다.|

키 실값, 인증 토큰, Vault 및 사용자 자료는 이 검사에서 읽지 않았다. 현재 Authenticode 조건이 미확정이므로 서명 manifest만으로 일반 자동 업데이트 출시 가능 판정을 내리지 않는다.

### 재사용되는 updater 및 보호 범위

기존 update-service / update-contract / update-installer / update-signature를 유지한다. numeric prerelease 비교로 beta.17 > beta.16을 판단한다. 공개 catalog는 non-Draft·immutable release, 정확한 NSIS asset와 bogunon-update.json을 요구한다. HTTPS/redirect 제한, channel·버전·만료·발행 시각·Ed25519·파일 크기·SHA-256·재생 방지 watermark를 검증한다. 동일 버전 수동 교체는 상위 버전 업데이트가 아니다.

다운로드는 partial 파일을 거쳐 검증하며 취소 시 해당 임시 파일을 정리한다. 설치 승인 전후 파일을 다시 검증한다. Main 종료 보호와 UpdateWorkGuard는 공문/이미지 입력·검토·미등록 후보, 구매, 생기부, 물품, Finance, 제작소의 기존 미저장/처리 상태를 활용한다. Renderer 준비 실패·응답 지연도 fail closed이다. 사용자가 기존 저장·내보내기 또는 명시적 편집 취소를 해야 재시도할 수 있다. 세션 자료가 자동 저장·복원된다고 안내하지 않는다. 기존 집중 15 PASS 및 후속 공문 guard 증거를 재사용하며 전체 검사를 반복하지 않는다.

bootstrap은 부모 종료 후 대기·파일 검증·NSIS 적용·설치 버전 확인·재실행을 수행한다. 실패 시 기존 실행 파일이 여전히 이전 버전으로 남아 있으면 재실행할 수 있지만 **부분 설치 손상을 되돌리는 완전 binary rollback이나 사용자 DB rollback은 구현되어 있지 않다**. 승인된 복구 설치본과 사전 백업이 필요하며 downgrade watermark를 임의 우회하지 않는다.

### Portable → 최초 1회 NSIS 전환

Portable 여부는 updater 지원을 차단하는 조건이며 Portable 옆 폴더를 자동 userData로 사용하는 계약이 아니다. 일반 기본 userData는 %APPDATA%/BOGUNON-DESK-ELECTRON-P0이다. 동일 Windows 사용자·동일 기본 profile이면 NSIS 전환은 통상 데이터 복사 없이 같은 profile을 사용한다. 실제 현재 profile을 확인하지 않고 보존 성공을 선언하지 않는다.

후속 로컬 Codex/격리 QA 담당자는 읽기 전용으로 현재 appData/userData/sessionData, Windows 사용자, TEST_RUN 및 승인 QA wrapper를 식별한다. 정상 종료와 승인된 비공개 백업 후 NSIS를 한 번 설치하고 동일 profile을 사용한다. 기존 F: QA root가 따로 있다면 일반 운영 profile로 자동 이전하지 않는다. 계정 Vault/token 복사·초기화 금지. 같은 Windows 사용자/머신에서도 실제 복원을 확인하고, 새 PC/사용자는 재인증을 전제로 한다.

전체 일반판 암호화 백업 UI는 후속 #35이며 현재 전 모듈 백업을 보장한다고 안내하지 않는다. 구매 영구 초안 #36, 제작소 이미지 재연결 #37도 별도 트랙이다.

중요: installer bootstrap 재실행 환경은 allowlist로 제한되며 임의 QA 환경변수를 전달하지 않는다. 따라서 실제 자동 재실행/profile 보존 시험은 **별도 disposable Windows VM의 기본 profile에 합성 데이터만 넣어** 수행한다. 현재 사용자 QA wrapper를 일반 실행으로 대체하거나 allowlist를 임의 확대하지 않는다. Portable은 검수/복구용, 앱 내 installer 업데이트는 NSIS 설치판을 기준으로 운영한다.

### 다음 한 번의 통합 후보와 실제 Windows 검증

사전 조건: 최종 시각 승인·위 준비 Source 동결, 기존 키 승인 경로 확인, QA/일반 게시자 신뢰 정책 확정, 후보 생성 승인. 현재 어느 것도 포장된 출시 승인으로 간주하지 않는다.

1. 기존 beta.16 NSIS의 Source/해시 증거를 확보한다. 없으면 적법한 beta.15 설치본 사용 여부를 별도 명시하고 beta.16→17 PASS라고 쓰지 않는다.
2. 생산 계정·설치 등록·개인 자료가 없는 격리 Windows x64에 기존 설치본을 설치한다. 일정·할 일·메모·학교 정보·위젯 배치의 합성 기준값과 profile/설치 경로를 기록한다.
3. 승인 후 최종 beta.17 NSIS 한 세트만 생성한다. Source 내장, appId, OAuth/업무 구성, 해시·서명·암호화 Artifact를 확인한다. Portable은 검수/복구용이다.
4. 운영 feed를 사용하지 않는 승인된 격리 feed/서명 fixture에서 beta.16→17 감지·변경 내역·사용자 승인·다운로드 진행률·manifest/파일 검증을 확인한다. beta.16 내장 trust/config가 test key/feed를 허용하지 않으면 인증을 우회하지 말고 해당 end-to-end 항목을 NOT RUN으로 남긴다.
5. 미저장 각 모듈과 이미지 검토/후보에서 설치가 차단되는지 확인하고 기존 저장/취소 후 NSIS 적용·재실행·기준값 보존을 확인한다.
6. 계정 복원·Windows 보안 저장소는 기존 승인 계정에서 사용자 직접 인증이 필요한 범위만 수행한다. 현재 실제 오류 원인은 Windows 진단 전 미확정이다.
7. 중단/손상 EXE/잘못된 서명/만료 manifest를 격리 fixture로 확인한다. installer 실패 시 기존 profile과 입력 보호, 지원되는 기존 실행본 복귀 범위를 관찰한다. 손상된 NSIS를 운영 profile에 적용하지 않는다.
8. 실제 native 창·파일 대화상자·OS DPI·다중 모니터도 실행 환경별 결과로 구분한다. 증거 없이 PASS를 부여하지 않는다.

현재 **beta.16→17 실제 설치·자동 재실행·데이터/계정 보존·Windows DPAPI 원인·실제 실패 복구 모두 NOT RUN**. 과거 Cloud 합성 15 PASS와 공개 beta.15 검증은 이 실제 결과를 대신하지 않는다.

학교 PC 명령 실행은 요청하지 않는다. 로컬 인계가 필요하면 기존 Guardian 기준과 현재 승인 wrapper를 지키는 로컬 Codex 작업으로만 제공한다. 수다리 [DESK]16, 홈페이지 [DESK]14, SIGNAGE·제작소의 독립 트랙은 변경하지 않는다.

### 이번 실행 결과

[Windows Actions 48951157304](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48951157304): **SUCCESS**. 새 파일 선택 회귀 1 PASS; 기존 ASAR/전체 제품 검사는 이름 필터로 실행하지 않았다. 원래 의존성 npm ci 및 diff 검사 성공. 제품 build/installer 생성 없음.

기존 실제 updater로 공개 feed를 GET 조회하여 beta.14 기준 beta.15 available, 기존 Ed25519 pin·만료·catalog 검증 통과를 확인했다. beta.17 > beta.16 비교도 true. 이것은 역사적 공개 manifest의 현재 검증이며 현재 개인키 접근 가능성이나 beta.16→17 설치 PASS가 아니다.

[검사 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48951157304/artifacts/16607176389): 848 bytes, SHA-256 `5e3bba5b724664803bee4934f7b0cec5efc4a5becc69de7cc5347219d5c2e2a0`, 만료 **2027-01-11 08:15:06 UTC / 17:15:06 KST**. 검사 JSON/로그만 포함하며 설치본·키·사용자 자료는 없다.

이 보고서 커밋의 부모가 위 준비 Source다. 이후 문서만 추가하며 제품 파일 동일성을 유지한다. 원격 최종 HEAD는 이 문서가 포함된 GitHub commit/ref에서 확인할 수 있다.

---

## 보존: 이전 업데이트 준비 이력

2026-12-12 KST. 기존 브랜치 `codex/final-product-experience-fixes`.
디자인 승인 Source `d957ba81a18e32f97ac74c879fd230b441b2827e`/이전 증거 `2c1f46e7146656c53f04ce876e021a1935133e4e` 보존.
새 제품 Source: **53d61a6b1b3880d224bf409c672ef9ced3c24626**. Electron 제품 버전 **2.0.0-beta.17**.
**조건부 준비 / 운영 자동 업데이트 HOLD**. 새 디자인·이미지 기능·백업 시스템·DB 변경 없음.

## 실제 준비와 보호 수정

- `electron-p0/package.json`만 제품 버전을 beta.17로 증가. root package.json/Tauri/Store 버전은 별개이며 변경하지 않음.
- `update-service`, Ed25519 manifest, NSIS installer bootstrap, update card/승인 IPC를 재사용. 새 업데이트 service를 만들지 않음.
- 기존 설치 계약 보존: appId `kr.sungandi.schoolhealthdesk.electronp0`, productName BOGUNON DESK, 사용자별 NSIS/perMachine=false/allowElevation=false/설치경로 변경 UI 없음/deleteAppDataOnUninstall=false.
- 일반판 userData는 `%APPDATA%/BOGUNON-DESK-ELECTRON-P0`, TEST_RUN/승인 QA profile은 기존 qaProfilePaths 규칙 유지. 설치 파일과 profile 경계를 혼동하지 않음. 실제 설치 등록 경로는 해당 Windows 격리 실행에서 확인해야 하며 여기서 임의 경로로 이전하지 않음.
- 디자인/CSS/Dock/Launcher/위젯 geometry/학교 주소/계정/Google OAuth/Finance 계산·DB·암호화 포맷·builder/config/운영 feed 불변.
- 기존 Main의 설치 전 종료 보호는 제작소만 확인하는 공백이 있었다. `UpdateWorkGuard`에 **메모리의 모듈 이름/boolean만** 등록한다. 문서·제목·금융값·이미지·인증정보를 저장/전송/로그로 보내지 않는다.
- 기존 app quit request/resolve 경계를 재사용. 다른 업무에 남은 입력/처리가 있으면 false로 답하고 installer launch를 막는다. 새 닫기/폐기 확인을 업데이트가 대신 승인하지 않는다. Renderer 보호 준비가 없거나 사라진 상태도 Main이 fail closed.
- 승인 후 설치 직전 hash 재검사/installer 준비 중에는 업무 창 입력을 잠그고, 실패 반환 시 다시 활성화한다. 실제 Windows setEnabled/포커스/재활성화는 NOT RUN.

## 미저장 자료 보호 범위

|모듈|연결한 기존 상태|사용자 처리|
|---|---|---|
|공문|기존 close의 원문/작성정보/AI dirty/미저장 원고 snapshot + 파일/AI 처리 중|기존 파일 저장/내보내기 후 닫기 또는 기존 취소 확인. 입력정보·원문도 세션 자료이므로 저장된 원고가 있어도 보수적으로 차단할 수 있음|
|구매|세션 품목/원고/정산, 설정 저장/드롭 처리, 이미지 선택/검토·분석 중|CSV/XLSX/문안 등 기존 내보내기를 직접 확인하고 기존 새 작업/취소로 정리. 영구 초안 저장/자동 복원 없음|
|생기부|기존 보고서 목록/가져오기 상태(편집 여부보다 보수적인 보고서 존재 판정); 기존 hasRecordHelperUserWork 기반 폐기 확인은 유지|기존 복사/내보내기 및 기존 폐기 확인. 원본만 읽은 보고서도 세션 소실을 막기 위해 보수적으로 차단|
|물품|기존 dirty(editor/action) + saving|기존 저장 성공 또는 편집 취소 후 재시도. 저장 실패 시 계속 차단|
|Finance|기존 dirty/busy/editor/confirmation, transfer 열림, planning 화면|기존 저장·백업/복원 완료·편집 취소. 하위 세금/투자/자산 폼의 독립 상태를 임의 해석하지 않고 planning 화면이 열려 있으면 보수적으로 차단. 작업을 정리하고 기존 복귀 경로로 닫아야 함|
|제작소|기존 newsletterLoaded/closeRequest/exitingApp/pending guard 그대로|기존 저장 후 나가기/계속 편집/명시적 폐기 확인, 임시 원고·unapplied·busy 보호 유지|

차단 상태에서 업데이트 창은 저장/내보내기 또는 편집 취소 후 재시도를 안내한다. 실패/취소는 기존 입력을 유지한다. 자동 저장, 새 저장 포맷, 종료 후 세션 자동 복원은 구현하지 않았다. 이 guard는 업데이트에 의한 무단 폐기를 막으며 사용자가 각 모듈의 기존 폐기 기능을 직접 승인하는 것과 구분한다.

## 검증

- [Actions 48934419432](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48934419432): **SUCCESS**, Windows 2025 일회성 runner.
- 집중 회귀 **15 PASS / 4 files**: 새 beta.17 합성 signed lifecycle 5, registry lifecycle 2, 변경 영향 모듈 close/save/미저장 회귀 8. 실제 NSIS installer는 spy이며 실행하지 않음.
- Main/Renderer/tests TypeScript, ancestry/Guardian/보호 경로 diff/whitespace PASS. npm 원본 lockfile 유지. Electron build/패키징은 수행하지 않음.
- 첫 실행 48934027341: 새 hook test의 jsdom 지정 누락으로 14 PASS/1 FAIL. 다음 48934178314: 15 PASS, RecordHelper guard에 report용 helper를 workspace로 전달한 타입 오류 발견. 보고서 존재/가져오기 상태의 보수적 판정으로 바로잡고 최종 성공. 실패 evidence는 보존.
- [검증 Artifact 16599647712](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48934419432/artifacts/16599647712), 2017 bytes, SHA-256 `224d73c665904b5e1cbf2ed453783408c51de570273829fb982b992e5278fa70`, 만료 2027-01-11 14:08:18 KST. 테스트/출처/체크섬만 포함하며 설치 파일·운영 키·프로필 없음.
- 기존 브랜치 일반 fast-forward push. 로컬 셸 unavailable이므로 로컬 worktree clean/divergence 수치는 주장하지 않는다. 최종 문서 커밋 뒤 원격 SHA/제품 경로 불변을 별도 대조한다.

### 변경 파일
- `src/components/workspace/UpdateWorkGuard.ts`
- `src/official-document/OfficialDocumentWorkspace.tsx`
- `src/inventory-management/InventoryWorkspace.tsx`
- `src/my-finance/FinanceScreen.tsx`
- `electron-p0/renderer/purchase/PurchaseSession.tsx`
- `src/components/desktop/RecordHelperWorkspacePanel.tsx`
- `electron-p0/renderer/P0App.tsx`
- `electron-p0/main/main.mts`
- `electron-p0/main/update-service.ts`
- `electron-p0/package.json`
- `electron-p0/tests/update-work-guard.test.tsx`
- `electron-p0/tests/beta17-update-readiness.test.ts`
- `.github/workflows/final-product-experience-checks.yml`
- `electron-p0/renderer/purchase/PurchaseImageImport.tsx`

검증용 installer bytes와 프로필은 합성이다. ephemeral Ed25519 key는 테스트 프로세스에서만 생성하며 운영 키를 생성/교체하지 않는다. launchInstaller는 spy이며 실제 EXE를 실행하지 않는다.
기존 디자인·전체 업무 QA·계정/Calendar 실연동·패키징은 반복하지 않았다.
원격 작업은 GitHub API/기존 Windows Actions로 수행했다. Cloud 셸은 unavailable이며 학교 PC 작업 없음.

## beta.17 Release/manifest 계약

승인 후 하나의 후보에 아래 ledger를 결합한다.

- Electron 표시/PE/패키지 버전 `2.0.0-beta.17`, Source/dirty=false/build-meta/패키징 workflow SHA.
- 태그 `v2.0.0-beta.17`, prerelease=true(beta catalog 계약), 설치 파일 `BOGUNON-DESK-Setup-2.0.0-beta.17-x64.exe`.
- Portable `BOGUNON-DESK-2.0.0-beta.17-win-x64.exe`는 검수/복구용이며 앱 내 NSIS 자동 설치 대상 아님.
- `bogunon-update.json`: schema2, channel beta, version, 실제 notes/정확한 HTTPS asset URL/byte size/SHA256/issuedAt/expiresAt/Ed25519 signature. 최대 유효기간 등 기존 validator를 유지한다.
- 기존 GitHub catalog는 공개되고 immutable=true인 버전 Release에서 완성된 NSIS/manifest를 찾는다. beta.16 desktop-prefix Draft와 다른 tag 규칙이다. 이번에는 Draft/태그/자산을 만들거나 교체하지 않았다.
- 엄격한 상위 버전만 허용하고 channel high-watermark를 유지. 동일 beta.16 실행본 교체를 상위 업데이트 PASS로 부르지 않음.

## 서명 및 최초 설정

Ed25519는 manifest의 출처/바이트/버전/유효기간을 인증한다. Authenticode는 EXE 게시자 신뢰이며 별개다.
현재 앱에는 공개 manifest key가 고정되어 있지만 **대응하는 개인키의 현재 접근 가능성·보관 책임·복구 경로를 이번 연결에서 확인하지 못했다**. 예전 미확보 문서만으로 현재도 키가 없다고 단정하지 않는다. 키·Secret 값을 읽거나 출력하거나 임의로 새 키를 발급하지 않았다. 기존 signer는 앱 공개키와 개인키 일치를 확인한다.

현재 config의 publisherSubject는 없고 builder.signExecutable=false다. 따라서 schema2의 manifest+hash 성공이 Authenticode PASS를 의미하지 않는다.
**일반 사용자 자동 업데이트는 승인된 게시자 신뢰 정책과 실제 서명 검증이 확보될 때까지 HOLD**한다. 자체 QA 인증서를 정식 신뢰로 대체하거나 사용자 PC에 몰래 등록하지 않는다. 운영에서 Authenticode를 요구하기로 확정하면 유효한 승인 게시자 서명과 정확한 publisherSubject pin, 발급/갱신/타임스탬프/회수 정책을 함께 확정해야 한다. 비용/새 서비스 계약을 임의로 만들지 않는다.

최초 릴리스 운영 설정은 다음 세 묶음이다.
1. 기존 Ed25519 개인키의 승인 보관/CI 또는 오프라인 signer 접근/복구 담당 확인. **키 값 제출이 아니라 승인된 보안 경로**를 확정. 기존 key pin 불일치 시 정상 키 전환 절차 필요.
2. Authenticode 게시자 신뢰 및 Preview 접근 경로 승인. 미서명 일반 자동 송출은 승인 대상으로 삼지 않고 HOLD 유지.
3. 서명된 한 후보로 격리 상위 업데이트/실패 복구 검증 후 Release·feed 공개 범위를 별도 승인. 기존 설치본에 updater/key가 없다면 최초 1회 수동 NSIS 전환이 필요하며, 이미 적절한 updater/pin을 가진 NSIS에는 반복 수동 설치를 요구하지 않는다.

일반 사용자에게 PAT/Secret/개인키 입력이나 매번 Artifact 복호화를 요구하는 운영 구조는 사용하지 않는다.

## 비공개 Preview 운영 확정안(제안, 미적용)

- **권장:** 기존 승인 계정 기반의 별도 다운로드 broker. 승인 검수자 ACL/버전 승인목록/감사/회수, 짧은 수명·업데이트 다운로드 전용 ticket, Main 메모리에서만 사용. 익명 catalog/beta enum을 권한으로 취급하지 않는다.
- 앱에는 고정 HTTPS broker origin과 공개 manifest pin만 둔다. 사용자별 짧은 세션을 기존 계정 인증 경계에서 얻고 승인된 endpoint에만 Authorization을 보낸다. GitHub PAT/관리자키/장기 공통 키는 내장하지 않는다.
- 현행 updater request는 credentials=omit/headers 없음/일반 origin redirect:error이고 URL query·origin 계약이 엄격하다. 따라서 **현행 설정의 URL만 바꿔 비공개 Preview가 동작한다고 주장하지 않는다**. 별도 broker와 Main의 좁은 auth 공급 adapter가 필요하다. 승인 origin·WEB endpoint/운영 배포는 현재 미확정/미적용.
- broker 내부가 보존된 GitHub Artifact를 읽더라도 앱에 GitHub 자격증명을 전달하지 않는다. ticket 만료/사용자 회수/학교 권한과 별개인 검수자 권한 실패는 명확히 거절하고 공개 feed로 fallback하지 않는다.
- Stable은 검증/공개 승인된 버전만 기존 signed manifest 경로로 제공한다. 기존 beta/stable catalog의 prerelease 제약과 beta.17 사전 배포 번호를 일치시킨다. 새 enum이나 운영 feed는 추가하지 않았다.
- broker 승인 전에는 현재 승인된 비공개 Artifact를 예외적인 개발 검수/복구에만 사용하며 이를 앱 내 Preview 자동 업데이트 완료로 표시하지 않는다.

## 실제 Windows 상위 버전 검증

**NOT RUN / BLOCKED:** Windows-hosted runner는 이번 집중 검사를 실행했지만, 새 beta.17 실제 NSIS와 승인된 서명/Preview 경로가 아직 없다. 환경이 없어서가 아니라 **적법한 상위 버전 실제 패키지 쌍과 신뢰·배포 계약이 미확정**이다. 최신 추가 지시도 공문 조사 중 추가 패키징을 금지했다. 기존 beta.15/beta.16 설치 증거와 별도 identity 합성 NSIS A→B PASS를 새 제품 beta.16→17 PASS로 승계하지 않는다.

조건 확보 후 단 한 세트로 다음을 실행한다.
1. 일회성 Windows 사용자/VM에서 동일 appId의 기존 beta.16 NSIS(필요 시 beta.15)를 설치. 기존 설치본 출처/해시·피드 pin·version 먼저 기록. profile 분리만으로 NSIS 등록이 분리된다고 가정하지 않음.
2. 합성 일정/할 일/메모/학교/위젯 배치/Finance 자료를 만들고 의미값·저장 해시를 기록. 실제 인증정보를 fixture나 artifact로 복사하지 않음.
3. 승인된 격리 feed만 사용해 beta.17 감지/notes/동의/진행률/manifest/파일/게시자 검증. 6개 모듈 미저장·저장실패·취소 상태에서 installer 미실행, 저장/명시적 정리 후 실행 확인.
4. NSIS 적용/정상 재실행/동일 profile·값 보존/잔여 프로세스 확인. 실제 DPAPI/Google 계정 복원은 같은 Windows 사용자와 사용자 직접 인증 범위에서 별도 기록.
5. 중단·손상·위조/만료 manifest·잘못된 게시자·NSIS 실패·parent timeout·재실행 실패 시험. 실패 시 자료를 성공이라고 표시하거나 삭제하지 않음.

bootstrap은 installer 직전 hash를 다시 검사하고 parent 종료를 기다리며, 설치 후 버전을 확인한다. 실패 시 구 실행본이 온전하면 재시작을 시도한다. **완전한 binary rollback/모든 NSIS 부분 실패의 자동 복구 보장은 없다.** 검증된 복구 설치본과 읽기 전용 진단을 준비하고 기존 자료를 별도 보존해야 한다. 포맷 호환성 확인 없는 downgrade/high-watermark 우회/계정 초기화는 금지한다.

## 남은 상태

|항목|판정|
|---|---|
|beta.17 버전·미저장 차단 최소 보완|검사 결과 참조|
|기존 디자인/기능 증거|재사용, 재검수/재디자인 없음|
|개인키 현재 보관/복구 권한|BLOCKED: 접근 경로 확인 필요, 키 없음으로 단정하지 않음|
|Authenticode 정책·승인 게시자/실제 서명|BLOCKED|
|비공개 Preview broker/접근 승인|BLOCKED: 제안만|
|실제 제품 NSIS beta.16/15→17/GUI/네이티브 재활성화/데이터 보존/실패 복구|NOT RUN|
|보안 저장소 실제 오류 원인|미확정, Windows 실환경 확인 필요|
|최종 패키징/일반 자동 송출/main/공개 Release/feed|HOLD, 수행하지 않음|

#35 전체 암호화 백업, #36 구매 초안 영구저장, #37 제작소 이미지 재연결은 기존 별도 이슈로 유지. SIGNAGE/제작소 별도 개발 소스 변경 없음.
[공문 이미지·할 일 기존 구현 조사](OFFICIAL-DOCUMENT-IMAGE-TASK-AUDIT.md)는 신규 범위를 임의 추가하지 않고 별도 기록했다.


## 후속 공문 이미지 기능

이 문서의 기존 Source/증거는 유지한다. beta.17 공문 캡처→로컬 OCR→기존 AI 검토→DESK 할 일 구현 및 새 집중 검증은 [BETA17-OFFICIAL-CAPTURE-TASK-01](BETA17-OFFICIAL-CAPTURE-TASK-01.md)을 참조한다. Windows 패키징/실제 AI/일반 자동 송출 승인으로 간주하지 않는다.
