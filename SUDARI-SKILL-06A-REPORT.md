# SUDARI-SKILL-06A — 검증된 AI Operation 연결

2026-12-13 KST. **최종 판정: PARTIAL — 승인된 4종 연결 기능 구현·합성 검수·독립 보존 완료.** 일반 작성/기안문/안내문·가정통신문/제한 공문 요약은 아래 한정 범위에서 PASS다. 기존 회귀 2건, 최신 C01 전체 통합, 실제 Windows·Provider 검증은 별도로 남는다. 전체 AI 안전 과제 완료 또는 전체 제품 출시 판정이 아니다.

## 1. 고정 기준과 작업 격리

| 구분 | 실제 값 |
|---|---|
| Repository | school-health-hub/BOGUNON_DESK |
| 승인 Base | `e3d191d03ae243faa79ea310e0bcb75d5f13d863` |
| AI-SAFETY-03 제품 Source | `d276add0854e4daced34764a3e78c927feb0c537` |
| AI-SAFETY-03 출발 Base | `a76ebcd112ca6b81128f8052d4cecffddf343e01` |
| 신규 branch | `feature/sudari-ai-operation-bridge` |
| 이번 제품 Source | `ddf224d16da02d3104ef24d02fa8a9fefe95bdc3` |
| 선별 조사 checkpoint | `5ba4fd1` |
| 독립 worktree | `/workspace/worktrees/sudari-ai-operation-bridge` — chat attachment 연결 |
| 기존 A checkout | `/workspace/BOGUNON_DESK`, `feature/common-ai-safety`, `9a5027530c191efee0bbee1afb56de3a08e6202d` 유지, clean |
| 최종 QA/report HEAD | push 후 별도 발급하는 SUDARI-SKILL-06A-DELIVERY.json에 정확한 로컬·원격 SHA와 clean 기록 |

시작 때 신규 branch는 로컬·원격 모두 없었다. git worktree add로 승인 SHA에서 새 branch를 만들었다. 기존 A를 checkout/reset하거나 개발 기준으로 사용하지 않았다. 다른 세션으로 구현을 위임하거나 동일 branch에서 병렬 개발하지 않았다.

ancestry 확인: a76ebcd → d276add → e3d191d. d276add와 e3d191d 사이 변경은 QA/report다. Skill Engine `83d46371…`는 AI Skills `f0a084b3…`의 ancestor지만 e3d191d에는 해당 engine이 없었다. 두 계보의 공통 조상은 `76d0b940…`이다. `c2bcb351…` 제품 Source와 f0a084b QA HEAD도 구분했다. 안정화 참고 `b5f69e8c…`와 e3d191d의 공통 조상은 `99ed065f…`이며 최신 안정화 변경을 이식하지 않았다.

AGENTS.md와 BUILD-STORAGE.md를 읽고 새 worktree에서도 clean/Base/자원/출력 경로를 확인했다. [CHECKPOINT](docs/qa/sudari-skill-06a/CHECKPOINT.md), [보호 Source 해시](docs/qa/sudari-skill-06a/PROTECTED-SOURCE.json), REMOTE-BEFORE/AFTER 및 DELIVERY를 근거로 한다.

## 2. 재사용 조사 및 선별 반영

AI-SAFETY-03-REPORT.md, 실제 operation registry·AiSafetyAuthority·LOW context·generic adapter·응답 validator·저장 경로와 SUDARI-SKILL-05A-B.md를 읽었다. 03의 DELIVERY-POINTER는 다른 방의 `/workspace/AI-SAFETY-03-DELIVERY.json`과 외부 ZIP을 가리킨다. 그 파일 자체는 이 Cloud에서 확보되지 않아 직접 열었다고 주장하지 않는다. 원격 e3d191d와 commit에 보존된 보고서/소스/QA 자료를 확인하고 이번 Source를 별도 실행했다. 과거 PASS 수를 승계하지 않았다.

| 선별 대상 | 출처 / 반영 방식 |
|---|---|
| Skill Registry/Engine/Permission Gate/history | f0a084b의 main/skills/{registry,engine,ipc}.ts, skill-protocol.ts. 기존 단일 engine을 복원하고 operation 상태·검증된 route만 추가 |
| 비AI today / 로컬 공문 검토 | 같은 Source의 renderer/skills/{today,DocumentReview,SkillPanel,skills.css}와 관련 집중 테스트. 기존 summaryExtractor·명시 날짜 검사 재사용 |
| 수다리 메뉴/설정 | 기존 Sudari.tsx와 SurfaceSettings.tsx에 필요한 메뉴·설정 slot만 추가. 파일 전체 덮어쓰기 없음 |
| 업무 등록 callback | 현재 Base LocalTaskComposer에 beforeSave/onSaved(taskId)/onSaveError만 선별. 현재 D01 코드는 유지 |
| Preload | 기존 Source의 고정 SkillBridge를 Main/Palette production preload에 추가. 새 operation bridge도 고정 method만 공개 |
| 변경하지 않은 것 | Common AI Safety authority/검사/Provider/network/Vault, Task·Calendar store, 승인 PNG 9종, 기존 캐릭터 CSS/배치/rules, Google OAuth, version/signing/packaging |

전체 merge/cherry-pick은 하지 않았다. 새 AI/문서/비식별화/다중 턴 엔진과 업무 DB, 두 번째 Skill Engine/승인 authority를 만들지 않았다. 기존 `poc-settings/sudari-skills/skills.json` 계약을 사용한다. 3-ID/8-ID 설정의 정확한 형태만 9-ID로 확장하며 기존 명시적 enabled 값과 history를 유지한다. 이전 AI HOLD의 false 설정을 일괄 true로 바꾸지 않는다. 신규 기본 설정에는 검증된 네 가지 AI 기능만 제공한다.

## 3. 실제 Registry 및 연결

| Skill ID | 이름 | 실제 처리 / 상태 |
|---|---|---|
| sudari.write | 글쓰기 도와줘 | assist.text / 기존 독립 LOW 작성, PASS |
| sudari.official-draft | 기안문 작성 | assist.text / 사용자가 목적·제목·주요 내용을 직접 입력하는 일반 문안, PASS |
| sudari.family-letter | 안내문·가정통신문 작성 | assist.text / 일반 문안, PASS. 전용 편집·발송 엔진 아님 |
| sudari.official-summary | 공문 요약 | common.official-summary-v1 / 기존 bounded 입력·검토·승인·응답, PASS |
| sudari.today | 오늘의 업무 조회 | 기존 Task/Calendar snapshot·한국 날짜/완료/중복 규칙, 비AI PASS |
| sudari.task-draft | 업무 등록 도움 | 기존 등록창·Gate 확인·사용자 저장·revision, 비AI PASS |
| sudari.document-review | 공문 로컬 핵심정리 | 기존 로컬 규칙과 사용자 선택 handoff, 비AI PASS |
| sudari.official-tasks | 공문 업무 추출 | HOLD, 활성화/실행 거부 |
| sudari.ieumoffice | 이음오피스 | HOLD, 설치/다운로드/실행 없음 |

Purchase 원본 이미지·참조 이미지·활동보고서 외부 AI·ChatGPT Rust 생성·심화 공문/근거 미검증 후보화·외부 프로그램도 연결하지 않았다. 이들은 다른 스킬 구현의 일괄 선행조건으로 사용하지 않았다.

## 4. 최소 Operation Bridge와 권한

실제 경로: Sudari 메뉴 → 기존 SkillPanel → `p0:skills:prepare/execute` → 기존 grant 소비 → 새 SkillOperationRouter → 검증된 기존 작성/검토 기능.

- Registry/Gate: main/skills/{registry,engine,ipc}.ts. 기존 owner/grant/60초 준비 유효기간/단일 사용·비활성/중복/종료 검사를 유지한다. operation 실행에는 기존 active 상태를 사용한다. 별도 권한 engine이나 history DB가 없다.
- Bridge: main/skills/operation-bridge.ts. `open/prepare/approve/execute/cancel`만 `p0:skill-operations:*`에 등록. Main은 기존 authorizeCalendarSender의 실제 WebContents/mainFrame/URL 검증을 매번 재사용한다.
- `window.electronSkillOperations.open(runId)`는 제목/prompt/source/file/context를 받지 않는다. Gate에서 허용된 assist.text인 경우에만 Main이 기존 openLowWriter에 `{kind:'text'}`를 고정 전달한다. 중복 open은 거부한다.
- bounded prepare/approve/execute는 active owner/runId/operation을 확인하고 기존 AiService.prepareSafe/approveSafe/executeSafe/cancelSafe로 넘긴다. Bridge에 approval token/Entry Map/개인정보 검사/Provider 호출/저장 기능을 추가하지 않았다.
- Skill Gate 허가는 외부 전송 승인이 아니다. bounded 승인·TTL·Provider/account/model/최종 URL/body/policy version/단일 소비는 기존 authority만 소유한다. 오류는 기존 safeAiFailure/D02 diagnostic code·stage·requestId·reason을 보존한다.
- 실제 Palette는 ai generic API를 갖지 않는다. LOW child도 writer의 6개 고정 method만 갖는다. parent/다른 frame/다른 skill의 권한을 빌려 Provider로 직접 전송하는 새 경로는 없다.

## 5. 정상 업무 흐름과 한계

**일반 작성·기안문·안내문/가정통신문:** 메뉴 선택 → 실제 기존 독립 작성창 → 빈 입력에 사용자가 직접 주제·목적·내용 작성 → 기존 assist.text와 기존 최종 payload builder → 합성 응답 → 기존 child 결과 확인 → 사용자 ‘결과 전달’ → 수다리 검토·편집·복사. LOW 정상 실행의 추가 AI 전송용 Main Rose는 0회다. 미저장 창 닫기 확인과 비AI 등록창 확인은 별개다.

부모의 원문·파일·학생자료·숨겨진 prompt·clipboard 자동 주입은 없다. 기본 업무 종류도 prompt로 대신 넣지 않는다. 결과는 세션 메모리이며 자동 문서/업무/일정 변경이 없다. Palette에서 브라우저 clipboard 쓰기가 거부되면 문안을 선택하고 Ctrl+C로 복사하도록 안내한다. 실제 단축키 복사 및 사용자 편집을 Host에서 검증했다. 전체 공문작업실 create/revision 조합과 ODT 출력·결재·가정통신문 발송을 완료했다고 주장하지 않는다.

**bounded 공문 요약:** 기존 SafeOfficialSummary를 재사용하고 Gate-검증 bridge만 주입한다. 허용 업무는 ‘보건교육 자료 제출 / 연수 결과 보고 / 교육 일정 안내’. 선택 ISO 제출기한, 허용 제출방법·준비자료 enum을 유지한다. 지원 범위 밖의 자유 원문/이미지/첨부는 차단하고 기존 로컬 정리를 안내한다. 사용자 전송본 검토 → 필요한 실제 Main Rose → 기존 authority 소비 → 기존 validateSafeResponse → 근거·날짜가 있는 제한 결과를 검토한다. 요약에서 업무 후보 등록 버튼이나 AI 날짜 자동 등록을 제공하지 않는다. 일반 공문 전체 의미 분석을 뜻하지 않는다.

**비AI:** Provider를 실제 합성 disconnect한 뒤 today, 로컬 공문 검토, 일정 조회, 기존 업무 등록창을 실행했다. AI 흐름 내 task write 0을 확인했고, 이후 사용자가 기존 등록창에서 제목을 직접 입력하고 ‘할 일 저장’을 누른 시점에만 write 1이 됐다. 새 Task/Calendar store나 AI 저장 경로가 없다.

## 6. LOW/MEDIUM 및 개인정보 한계

현재 AiService 한 개가 기존 AiSafetyAuthority 한 개를 계속 소유한다. `main/ai-safety/*`, ai-service/network/vault와 response/검사 코드는 Base 대비 무변경이다. Main 등록 LOW context의 WebContents/frame/account generation/kind 검증을 그대로 사용한다. LOW는 개인정보 부재의 완전한 증명이 아니다.

known defects를 현재 검사 함수에서 재확인했다. 라벨 없는 합성 복약 문장 `가상인물_라온은 최근 복약을 시작했다.`는 MISS, 일반 기호 문장 `$(기호)`는 FALSE_POSITIVE다. [PRIVACY-LIMITS.json](docs/qa/sudari-skill-06a/PRIVACY-LIMITS.json). 탐지 기준을 약화하거나 해결했다고 표시하지 않았다. 실제 학생·교직원·건강정보나 운영 계정을 사용하지 않았다.

MEDIUM은 이번 bounded 경로의 실제 검토와 Main 승인을 재사용한다. full generic MEDIUM 조합이나 다른 이미지/기록부/ChatGPT 경로를 모두 검증했다는 뜻이 아니다. 사용자 확인으로 검사 실패를 우회할 수 없다. 실제 API/전송 품질/비용/완전 익명화는 NOT RUN/미보증이다.

## 7. 실행 수명주기·오류·저장 보호

Gate 실행 중 중복 prepare/open, 다른 owner/frame, 변조·추가 input, 만료/재사용을 거부한다. LOW 결과는 child의 명시적 deliver 뒤에만 반환하고, Bridge가 실제 전달/취소/실패를 기존 history에 기록한다. Provider 오류가 child에서 발생한 경우 입력을 유지하고 기존 재시도 UI를 사용한다. 최종 스킬 history는 요청마다가 아니라 스킬 종료 결과를 기록한다.

Writer의 Main-only onCreated cancellation handle을 최소 추가했다. 스킬 취소/비활성화/수다리 Dialog 닫기에서 기존 writer dirty 확인을 거친다. 닫기를 거부하면 입력과 active 실행을 유지한다. 수다리 검토 문안 편집·bounded 입력도 기존 WorkConfirmation/UpdateWorkGuard로 닫기 시 보호한다. 이미 전송된 외부 처리를 회수했다고 보장하지 않는다. 취소 후 늦은 응답은 기존 epoch/AbortController에서 폐기한다.

D01 기존 입력·미저장 보호를 유지한다. D02 code/stage/requestId/reason을 안전하게 반환하고 원본 Provider 오류·Key·인증정보·문서·응답·전체 경로는 history에 저장하지 않는다. history는 기존 스킬 ID/시각/상태/소요 시간/안전 코드만 저장한다. Main 종료 때 engine.stop/flush를 연결하고 metadata 저장 실패가 unhandled rejection으로 기존 정리를 중단하지 않도록 처리했다.

## 8. 현재 Source 검수

| 검사 | 결과 / 증거 |
|---|---|
| Main / Renderer / tests / Host TypeScript | PASS, 실제 noEmit 및 제한 emit 명령. [CHECKS.json](docs/qa/sudari-skill-06a/CHECKS.json) |
| 집중 연결·기존 bounded authority·production preload | **140/140 PASS**: 신규 bridge 14, 기존 engine/today/local review 16, 기존 authority 109, preload 1. [FOCUSED.json](docs/qa/sudari-skill-06a/FOCUSED.json) |
| 현재 Source 관련 회귀 | **70/72 PASS, 2 FAIL**. [REGRESSION-FINAL.json](docs/qa/sudari-skill-06a/REGRESSION-FINAL.json) |
| 승인 Base 재현 | local-tasks-ui 1 PASS / 동일 2 FAIL. 별도 archive에서 실행. [BASE-REGRESSION.json](docs/qa/sudari-skill-06a/BASE-REGRESSION.json) |
| 실제 Linux Electron Host | **3/3 PASS**, flaky/retry 0. 900×680·1280×800 정상 업무, context/cancel/expiry 별도 검사. [ELECTRON-RESULTS.json](docs/qa/sudari-skill-06a/ELECTRON-RESULTS.json) |
| 실제 API / 외부 업무 프로그램 | **0 / 0**, canary 2회는 QA guard에서 차단. [HOST-SUMMARY](docs/qa/sudari-skill-06a/HOST-SUMMARY.json), [CONTEXT-LIFECYCLE](docs/qa/sudari-skill-06a/CONTEXT-LIFECYCLE.json) |
| 실제 Windows 제품·실제 Provider 품질/비용·운영 계정 | **NOT RUN** |

검사 수는 중복되므로 합산하지 않는다. 기존 2 FAIL은 (1) 같은 제목 완료 checkbox가 여러 widget에 표시되는데 단일 요소를 기대, (2) 읽기 오류가 status와 alert에 표시되는데 단일 문자열을 기대한 local-tasks-ui 검사다. 이번 승인 Base에서도 동일 이름/실패가 재현됐다. 기존 기대값을 변경하지 않았다. 관련 신규 테스트의 Registry 길이 8→9는 승인된 새 ID 때문이며 비AI/이음오피스 불변 검사는 유지했다.

Host는 현재 Main factory/SkillEngine/Router/실제 AiService authority·builder, **production Palette preload와 LOW preload 그대로**, 실제 Sudari/SkillPanel/설정/SafeOfficialSummary/LocalTaskComposer/실제 Store를 실행한다. Palette의 기존 제한된 electronWork adapter도 동일하게 사용한다. 테스트 preload·mock 화면이나 정적 HTML을 제품 성공 증거로 쓰지 않았다. LOW 작성창 자체는 기존 제품 data-URL UI다.

전송 직전 기존 fetch 의존성에 합성 catalog/응답을 주입했다. 운영 코드의 인증/검사/승인 우회 옵션은 없다. QA global/net/http/https, Chromium 외부 네트워크 및 child_process를 차단한다. 정상 LOW 4개 문안의 Native 전송 검토 0, bounded 검토·승인, 승인 거부/120초 만료, child 별도 권한, parent raw/file/hidden prompt 거부, duplicate/reuse, actual Main sender/frame 거부, 오류 입력 유지, dirty 취소 거부/확정, 늦은 응답 폐기, 스킬 비활성/재활성, 비AI 동작과 사용자 저장을 실행했다. Main sender/frame 위조 일부는 Host에서 실제 handler에 실제 WebContents와 잘못된 frame을 전달하는 경계 검사이며 별도 운영 window 전체 실증으로 확대하지 않는다.

전체 production main.mts 부팅·Dock/Tray/업데이트·운영 다중 창 QA와 Windows 제품을 대신하지 않는다. 전체 생성 품질·OCR·HWPX/ODT/PDF·원본 첨부 안전성은 NOT RUN이다. [gallery.html](gallery.html)은 실제 실행 캡처이며 child/native 창은 기존 크기를 유지한다. 파일명 해상도는 parent viewport 기준이고 실제 PNG 치수도 gallery에 표기한다.

## 9. 기능별 독립 판정

| 항목 | 판정 / 한정 범위 |
|---|---|
| 1 기존 Skill Engine | PASS, 기존 구현 선별 복원·확장 |
| 2 Registry | PASS, 9 고정 ID와 기존 설정 migration |
| 3 Permission Gate | PASS, owner/유효기간/단일 소비·disable·중복·sender/frame |
| 4 Operation Bridge | PASS, 위 4종만 매핑 |
| 5 일반 자연어 작성 | PASS, 독립 LOW 단일 요청/응답 |
| 6 기안문 초안 | PASS, 일반 작성 범위. full 공식 기안 UI/출력 NOT RUN |
| 7 안내문·가정통신문 | PASS, 일반 문안. 전용 editor/발송 없음 |
| 8 bounded 요약 | PASS, 3종 공개 업무·명시 항목만 |
| 9 LOW 자동 주입 차단 | PASS, 실제 빈 child/고정 bridge/추가 입력 거부 |
| 10 MEDIUM 재사용 | PASS, bounded의 실제 후보·Main 승인·원래 검증 |
| 11 단일 authority | PASS, 기존 단일 instance에만 위임·소스 무변경 |
| 12 비AI 업무 | PASS, Provider disconnect 뒤 조회·로컬 정리·등록창·일정 |
| 13 취소/history | PASS, 검수한 lifecycle·metadata 한정 |
| 14 미승인 자동 저장 차단 | PASS, AI phase writes 0. 사용자 ‘할 일 저장’ 후에만 1 |
| 15 캐릭터/UX | PASS, PNG/CSS/배치/rules 보존·실제 메뉴·두 크기 |
| 16 D01/D02 | PASS, 연결·입력·dirty·오류 한정. 전체 운영 종료 NOT RUN |
| 17 C01 후속 검토 | PARTIAL, 충돌/의미상 요구 식별. 최신 전체 이식/검증 안 함 |
| 18 자동 검수 | PARTIAL, 집중 140 PASS / 회귀 2 Base 실패 유지 |
| 19 Electron Host | PASS, Linux 합성 3건·두 크기 |
| 20 Windows | NOT RUN |
| 21 독립 원격 보존 | DELIVERY의 push/remote 재조회로 판정 |
| 22 beta.19 통합 범위 | PARTIAL, 검증된 개별 후보. 통합·출시 HOLD |

전체 변경 파일은 [CHANGED-FILES.txt](docs/qa/sudari-skill-06a/CHANGED-FILES.txt), 실제 manifest는 [REGISTRY.json](docs/qa/sudari-skill-06a/REGISTRY.json)에서 확인할 수 있다.

## 10. C01·공통 파일 충돌과 후속 통합

직접 겹칠 수 있는 파일은 `main/main.mts`, `preload/{preload,palette-preload}.cts`, `main/low-writer.ts`, `SafeOfficialSummary.tsx`, `LocalTaskComposer.tsx`, `SurfaceSettings.tsx`, `Sudari.tsx`다. 새 skills 파일은 Base에 없었지만 기존 SUDARI branch와는 동일 경로이므로 의미 단위 통합이 필요하다. 최신 안정화 b5f69e8에는 main/preload/UpdateWorkGuard/RendererExitGuard 변경이 있어 종료/dirty 의미 충돌이 추가된다. 새 worktree에 이식하지 않았다.

기존 Base의 confirmLowWriterExit와 dirty guard만 재사용했다. 같은 parent Renderer의 다른 업무 텍스트 dirty 상태를 유지한 것을 실제 Host에서 확인했다. 최신 C01의 모든 운영 업무 window/WorkExitCoordinator/RendererExitGuard/저장 중 업데이트/다중 창 종료가 PASS라는 뜻은 아니다. detached Palette·hidden Main·실제 Windows 창 소유 관계와 전체 종료는 통합 시 별도 QA가 필요하다.

[INTEGRATION-HANDOFF.md](INTEGRATION-HANDOFF.md)에 owner/context/available/종료·flush 연결, 충돌 파일 및 검수 순서를 기록했다. common authority를 교체하거나 old branch 전체를 merge해서 해결하지 않는다. 심화 일반 공문 후보화는 AI-SAFETY-04, ChatGPT Rust는 05의 별도 검증 이후 개별 연결한다. 검증된 이번 API LOW/bounded 기능을 그 완료까지 일괄 보류할 필요는 없다.

## 11. 자원·저장공간과 보호

Cloud Linux, 시작 disk 약29GiB free/RAM 약16GiB available, 끝 disk 약28GiB free/RAM 약16GiB available. Guardian V3와 이번 GUI 목표 4GiB를 충족했다. Windows C:/F: 기준은 N/A이고 Windows로 전환하지 않았다. worktree별 build/artifacts, UUID별 profile/TEMP와 기존 의존성/Electron을 사용했다. 설치·캐시/Source/증거 삭제 없음. [RESOURCES.json](docs/qa/sudari-skill-06a/RESOURCES.json).

Host 실행 끝의 합산 working-set snapshot은 약0.58GiB 수준이며 최대값/장시간 idle/Windows 수치를 의미하지 않는다. 임시 child는 종료했고 별도 상주 업무 프로세스를 추가하지 않았다. 새 추가 polling/백그라운드 AI 호출이 없다. 기존 WidgetSession/규칙 기반 알림의 timer를 그대로 사용한다. 제한 Host 출력 약18MiB, tsc 출력 약1.7MiB이며 기존 캐시를 재사용했다.

보호 branch before/after는 PROTECTED-REFS.json과 DELIVERY를 참조한다. 기존 A checkout/branch/clean 상태를 유지했다. merge/cherry-pick/reset/rebase/force push·main 변경·beta.19 통합·Windows 패키징·Release·운영 송출·외부 도구 실행은 하지 않았다.
