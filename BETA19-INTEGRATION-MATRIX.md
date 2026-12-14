# beta.19 통합 매트릭스

## 원격 및 비교 기준

2026-12-14 실행 시점의 origin은 PUBLIC `school-health-hub/BOGUNON_DESK`이다. `git ls-remote --heads` 기준으로 아래 네 브랜치를 사용자 지정 보호 대상으로 기록했다. GitHub API가 반환한 네 브랜치의 protected 값은 모두 false이며 저장소 rulesets 조회는 빈 목록이었다. 실행 전 원격 integration/beta19는 없었다.

| 보호 ref | 실행 전 SHA | 제품 기준 |
|---|---|---|
| main | b44c6c64995738af13a969352b4ccdac87af16e9 | 보호 |
| fix/beta18-stabilization | b5f69e8c41e3396204b9f104aa5e168a382a141d | 28fde9bce0771d1032ae6a3f2e0c448e0c030971 |
| feature/sudari-compact-assistant | 6ce51bda30b7820da6789fff9bb2501a01f83586 | 71efc5e229ea480e78ba2799b27af1b272fe2416 |
| feature/desk17-mobile-sync | c34442035b09d91739fa1bdf29fb67613136ee48 | 0e54c20e34c2825d1779a96adecc900a07a0638d |

별도 모바일 승인 브랜치의 HEAD는 194aad680c5f41dcdee562cfa8c22e4244b0fc4b이며 e84ec44dbee1ecfd42c278c7cf62d68a3ea40689가 제품 조상이다. GitHub compare가 제품 이후 workflow·문서·QA 도구 및 증거 변경을 반환했다. 최종 G 인계서와 결과를 읽어 확인한 독립 제품 종단 52/52는 DESK 0e54c20e에서 얻은 기존 결과다. 이번 통합 Source의 실제 모바일 종단은 별도 검사 대상이다. G가 기록한 기존 편집 모드 시계 날짜 일부 잘림은 Windows RC 확인 항목이다. 운영 활성화는 HOLD이며 두 제품 스위치의 기본값은 false이다.

## 파일 및 기능별 결정

수다리 제품과 Base의 공통 조상은 99ed065f0c10de6381968906ed9be42034d18681이고 DESK17 제품과 Base의 공통 조상은 9a2654921c6a383b72addf2b55be6b31b1326534이다. 아래 파일 수는 공통 조상→후보의 electron-p0 디렉터리만 집계한다. 테스트를 포함해 각각 52개, 19개다. 수다리에는 src 아래 두 파일도 포함된다. 전체 재현에는 각 SHA로 `git diff --name-status <공통조상> <제품>`을 사용한다. 보고서/과거 증거는 제품 변경 대상에서 제외한다.

| 기능·승인 Source | 대표 변경 파일(아래 목록 기준) | Base 포함·충돌 | 적용 및 보호 계약 | 통합 검수 |
|---|---|---|---|---|
| D01/D02/C01 · beta.18 | work-exit.ts, main.mts, 양쪽 preload, bridge.d.ts | Base 소유. IPC와 writer 생명주기 충돌 | 기존 종료 담당자·예약 유지, child 및 panel까지 dirty/저장/취소 연동 | 저장 중 차단, 거절·handoff 실패 후 입력 복원, 메타데이터 flush |
| 일반 작성·요약·소식지 · 수다리 | ai-safety/*, ai-service.ts, low-writer.ts, AiTools.tsx, NewsletterAiProductionPanel.tsx | 기능별 AI 경로 일부 기존, 단일 권한·LOW 분리 추가 | 기존 Provider·인증과 단일 authority. LOW 자동 주입 금지, MEDIUM 검토 및 최종 payload 검증 | owner/frame 거부, 만료·취소·늦은 결과, 정상 작성·이미지 생성 합성 검사 |
| 수다리 7개 스킬 · 수다리 | skills/*, skill-protocol.ts, SkillPanel.tsx, LocalTaskComposer.tsx | 후보에 Safety 및 Skill Engine 누적. Base local task 저장과 의미 충돌 | 선행 브랜치 1회분만 사용. 작업 직접 저장 및 비활성 설정·이력 유지 | 4개 AI·3개 비AI, HOLD 2개, 로컬 검색 AI 0건 |
| 컴팩트 패널 · 수다리 | CompactWorkspace.tsx, Sudari.tsx, sudari.css, placement.ts | Base에 캐릭터·배치 있음, 신규 구성과 종료 시 입력 보존 교차 | 기존 PNG·설정 재사용, 기본 버튼/목록·기록 분리 | 360×456, 내부 overflow 0, 버튼 4개, 거절 후 입력 보존 |
| 동기화 · DESK17 | work-items-{http,service,ipc}.ts, work-items-protocol.ts, bogunon-calendar-ipc.ts | AccountService·secure storage 기존, 버전 동기화 신규 | 계정별 cache·outbox, operationId·관측 버전·영수증·삭제 상태 및 데이터 보존. 오류 후 legacy 쓰기 차단 | 오류/오프라인·재전송, 계정 전환·취소, metadata, 결손 응답·오래된 버전 |
| 일정·할 일 · DESK17 | LocalCalendarPanel.tsx, LocalTasksPanel.tsx, WorkItemsPanel.tsx | Base 로컬/Google 및 미저장 가드와 교차 | 출처 분리, 자동 복사 금지, 기본 OFF | 기존 일정·할 일, 명시적 계정 연결, 읽기 오류, 체크박스/완료 제목 확인 |

Base와 수다리 양쪽이 공통 조상 이후 수정한 electron-p0 파일은 main/main.mts, preload/palette-preload.cts, preload/preload.cts, renderer/bridge.d.ts, renderer/local-tasks/LocalTaskComposer.tsx이다. 실제 수다리 적용 직후 관찰한 텍스트 충돌은 앞 네 파일이다. Base와 DESK17 양쪽의 해당 파일은 main/main.mts, 두 preload, renderer/local-calendar/LocalCalendarPanel.tsx, renderer/local-tasks/LocalTasksPanel.tsx이다. 수다리와 DESK17 후보간 직접 경로 교집합은 main/main.mts와 두 preload다. 각 owner 등록 및 IPC surface를 수동 대조하고 단일 기존 authority로 위임한다.

## 후보 제품·연관 테스트 변경 파일

공통 조상에서 승인 후보까지의 상태이며 최종 통합 제품 diff는 DELIVERY에 별도 고정한다.

```text
수다리 71efc5e2
M	electron-p0/ai-failure.ts
A	electron-p0/low-writer-protocol.ts
M	electron-p0/main/ai-network.ts
A	electron-p0/main/ai-safety/authority.ts
A	electron-p0/main/ai-safety/local-candidate.ts
A	electron-p0/main/ai-safety/official-analysis.ts
A	electron-p0/main/ai-safety/operations.ts
A	electron-p0/main/ai-safety/privacy.ts
A	electron-p0/main/ai-safety/protocol.ts
A	electron-p0/main/ai-safety/response.ts
M	electron-p0/main/ai-service.ts
M	electron-p0/main/chatgpt-service.ts
A	electron-p0/main/low-writer.ts
M	electron-p0/main/main.mts
M	electron-p0/main/rose-confirmation.ts
A	electron-p0/main/skills/engine.ts
A	electron-p0/main/skills/ipc.ts
A	electron-p0/main/skills/operation-bridge.ts
A	electron-p0/main/skills/registry.ts
A	electron-p0/preload/low-writer-preload.cts
M	electron-p0/preload/palette-preload.cts
M	electron-p0/preload/preload.cts
M	electron-p0/protocol.ts
M	electron-p0/renderer/SurfaceSettings.tsx
M	electron-p0/renderer/ai/AiTools.tsx
M	electron-p0/renderer/bridge.d.ts
M	electron-p0/renderer/local-tasks/LocalTaskComposer.tsx
M	electron-p0/renderer/official-document/OfficialAiWorkflow.tsx
A	electron-p0/renderer/official-document/SafeOfficialSummary.tsx
M	electron-p0/renderer/official-document/imageAnalysis.ts
A	electron-p0/renderer/palette/sudari/CompactWorkspace.tsx
M	electron-p0/renderer/palette/sudari/Sudari.tsx
A	electron-p0/renderer/palette/sudari/local-routing.ts
M	electron-p0/renderer/palette/sudari/placement.ts
M	electron-p0/renderer/palette/sudari/sudari.css
M	electron-p0/renderer/purchase/PurchaseAiControls.tsx
A	electron-p0/renderer/skills/DocumentReview.tsx
A	electron-p0/renderer/skills/OperationReview.tsx
A	electron-p0/renderer/skills/SkillPanel.tsx
A	electron-p0/renderer/skills/skills.css
A	electron-p0/renderer/skills/today.ts
A	electron-p0/skill-protocol.ts
M	electron-p0/tests/ai-preload.test.ts
A	electron-p0/tests/ai-risk-recovery.test.ts
A	electron-p0/tests/ai-safety-integration.test.ts
A	electron-p0/tests/ai-safety-preload-contract.test.ts
A	electron-p0/tests/compact-routing.test.ts
A	electron-p0/tests/compact-workspace.test.tsx
A	electron-p0/tests/skill-operation-bridge.test.ts
A	electron-p0/tests/skills-document-review.test.tsx
A	electron-p0/tests/skills-engine.test.ts
A	electron-p0/tests/skills-today.test.ts
M	src/components/desktop/OfficialDocumentAiConfirmation.tsx
M	src/newsletter/NewsletterAiProductionPanel.tsx

DESK17 0e54c20e
M	electron-p0/bogunon-calendar-protocol.ts
M	electron-p0/main/bogunon-calendar-ipc.ts
M	electron-p0/main/main.mts
A	electron-p0/main/work-items-http.ts
A	electron-p0/main/work-items-ipc.ts
A	electron-p0/main/work-items-service.ts
M	electron-p0/preload/palette-preload.cts
M	electron-p0/preload/preload.cts
M	electron-p0/renderer/bogunon-calendar/BogunonCalendarRuntime.tsx
M	electron-p0/renderer/bogunon-calendar/BogunonEventEditor.tsx
A	electron-p0/renderer/bogunon-calendar/WorkItemsPanel.tsx
M	electron-p0/renderer/local-calendar/LocalCalendarPanel.tsx
M	electron-p0/renderer/local-tasks/LocalTasksPanel.tsx
M	electron-p0/tests/bogunon-calendar-ui.test.tsx
M	electron-p0/tests/local-tasks-selectors.test.ts
M	electron-p0/tests/local-tasks-ui.test.tsx
A	electron-p0/tests/work-items-sync.test.ts
A	electron-p0/tests/work-items-ui.test.tsx
A	electron-p0/work-items-protocol.ts
```

## 기존 업무 증거 재사용 범위

통합 제품 a52505f4의 객체를 기존 Host 검수 Source, beta.18 Base, 수다리 제품과 대조했다. 값은 Git blob(파일) 또는 전체 tree(디렉터리) ID의 앞 12자리이며 `git rev-parse <SHA>:<경로>`로 재현한다.

| 경로 | C01 Host 9d5a1c2c | Finder Host 02ba2b16 | Base b5f69e8c | 수다리 71efc5e2 | 통합 a52505f4 |
|---|---|---|---|---|---|
| src/newsletter/finished | f6f58bd0344a | f6f58bd0344a | f6f58bd0344a | f6f58bd0344a | f6f58bd0344a |
| src/newsletter/output | 39efb68ebe8c | 39efb68ebe8c | 39efb68ebe8c | 39efb68ebe8c | 39efb68ebe8c |
| src/newsletter/rendering | 58d8721beb1a | 58d8721beb1a | 58d8721beb1a | 58d8721beb1a | 58d8721beb1a |
| src/newsletter/NewsletterStudio.tsx | ece6f6bfa92b | 44bd2c0da034 | ece6f6bfa92b | 44bd2c0da034 | ece6f6bfa92b |
| electron-p0/e2e/newsletter.e2e.ts | f815c2d4dd86 | f815c2d4dd86 | f815c2d4dd86 | f815c2d4dd86 | f815c2d4dd86 |
| electron-p0/renderer/purchase/PurchaseSession.tsx | d8eab7a114e3 | 34c177ae6829 | d8eab7a114e3 | 34c177ae6829 | d8eab7a114e3 |
| electron-p0/renderer/inventory-preview | 5647e6f92780 | 5647e6f92780 | 5647e6f92780 | 5647e6f92780 | 5647e6f92780 |
| electron-p0/renderer/finance | c586f5ecdbdb | c586f5ecdbdb | c586f5ecdbdb | c586f5ecdbdb | c586f5ecdbdb |
| electron-p0/renderer/finder | 565927ea4fa3 | 565927ea4fa3 | 565927ea4fa3 | 565927ea4fa3 | 565927ea4fa3 |
| electron-p0/renderer/official-document/OfficialCalendarHandoff.tsx | 680e8fc9e39d | 680e8fc9e39d | 680e8fc9e39d | 680e8fc9e39d | 680e8fc9e39d |
| electron-p0/renderer/record-helper | 47c9239814b0 | 47c9239814b0 | 47c9239814b0 | 47c9239814b0 | 47c9239814b0 |
| src/newsletter/NewsletterAiProductionPanel.tsx | 9c6491fc6e85 | 9c6491fc6e85 | 9c6491fc6e85 | a5842b876d19 | a5842b876d19 |
| electron-p0/renderer/official-document/OfficialAiWorkflow.tsx | d7c8f9f0cd2f | 8d6599be20bd | d7c8f9f0cd2f | ea62237c408d | ea62237c408d |
| electron-p0/renderer/purchase/PurchaseAiControls.tsx | f301899204cc | f301899204cc | f301899204cc | 7399c47c2d38 | 7399c47c2d38 |
| electron-p0/renderer/P0App.tsx | a70cef8131b5 | 84442a085388 | a70cef8131b5 | 84442a085388 | a70cef8131b5 |
| electron-p0/main/main.mts | 524a8f2617f1 | 0346c7c1615a | 524a8f2617f1 | 81c0c6f6eb82 | e8a4f9be9baa |
| electron-p0/preload/preload.cts | 9253c351ba26 | 86d099cbda43 | 9253c351ba26 | 13767ae1a18f | 2e59b9d69618 |

- Base의 `docs/qa/beta18-stabilization-02/9d5a1c2c17908bc70f8cc072db11c5fa26c03d77/` 아래 `C01-module-newsletter.png`, `C01-module-purchase.png`, `C01-module-inventory.png`, `C01-module-finance.png`, `C01-module-official.png` 및 `C01-MODULE-GUARDS.json`이 해당 Host의 모듈별 미저장 종료 상황을 보존한다. 표의 동일 객체 범위에서 편집기·화면 구성 참고 자료로 사용한다. 공문·구매·소식지의 AI 패널은 수다리 핀으로 바뀌었으며 Main/preload도 달라졌다. 통합 IPC·AI·창 종료 흐름은 새 검수 로그로 판정한다.
- `docs/qa/electron-host/02ba2b16fd73a7b46fb8a5efce933f551ec1723d/module-finder-900.png`는 동일 Finder Renderer의 900px 기존 화면이다. Finder의 전체 앱 진입과 AI 연결은 공통 코드에 의존한다.
- 소식지 Scene·완성 이미지 처리·출력의 소스 및 `electron-p0/e2e/newsletter.e2e.ts` 계약 파일은 위 객체로 대조했다. 섹션에 인용한 C01 이미지는 미저장 입력 보호 장면이며 완성 이미지 승인·복원, 실제 PNG/PDF 파일 생성의 통합 실행 결과는 해당 명령 로그와 출력물에서 확인해야 한다. 생활기록부는 Renderer tree 동일성만 기록한다.
