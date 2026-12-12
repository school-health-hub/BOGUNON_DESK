# BETA.17 UPDATE READINESS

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
