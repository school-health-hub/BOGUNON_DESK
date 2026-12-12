# 공문 이미지 분석·할 일 연동 기존 구현 조사

2026-12-12 KST. 대상 제품 `d957ba81a18e32f97ac74c879fd230b441b2827e`, 증거 HEAD `2c1f46e7146656c53f04ce876e021a1935133e4e`. 읽기 전용 소스/이력 조사이며 새 기능 구현·패키징·실제 AI 호출·사용자 자료 접근은 하지 않았다. beta.17 준비와 별개로 결과만 보존한다.

## 결론

**전체 목표 흐름은 아직 미완성이다. 텍스트 분석 이후의 할 일 등록 경로는 이미 제품에 통합되어 있고, 공문 이미지 입력/분석 연결은 확인되지 않았다.** 기존 기능 전체를 누락 또는 미구현이라고 판정하지 않는다.

| 사용자 흐름 | 현재 제품 상태 | 근거/한계 |
| --- | --- | --- |
| Ctrl+V 캡처 이미지 | 미구현 경로 | 공문 원문 textarea는 텍스트 onChange만 제공. image clipboard handler/공문 image IPC 없음. 텍스트 붙여넣기와 구분 |
| 이미지 선택/미리보기 | 공문에는 없음 | OfficialDocumentImported의 format은 pdf/hwpx/odt. Main도 세 확장자만 읽음. Global file drop의 officialExtensions도 동일 |
| PDF/HWPX/ODT 텍스트 가져오기 | 구현·통합됨 | OfficialDocumentService → 기존 Rust CLI. HWP/스캔 PDF/이미지 OCR 지원으로 확대 해석하지 않음 |
| 공문 OCR | 연결 없음 | 기존 Tauri import도 스캔 OCR 미지원 메시지. 구매 도우미 로컬 OCR은 존재하나 공문에 연결되지 않음 |
| 공문 AI 이미지 분석 | 연결 없음 | 공문 AiRequest는 tool/prompt 텍스트 계약. 기존 Purchase 이미지 AI는 CART_AI_PROMPT와 품목/가격/주문 합계 schema |
| 공문 텍스트 AI 요약 | 구현·통합됨 | OfficialAiWorkflow가 기존 ChatGPT/API route, 전송문 검토·Main 재확인을 재사용 |
| 제목/업무/대상/마감/제출방법 등 핵심정리 | 구현·제한 있음 | summaryExtractor 규칙과 AI 요약문. 자유 문장을 완전한 구조화 결과로 보장하지 않음. 제출처 별도 확정 필드/업무별 서로 다른 기한 자동 분배는 없음 |
| 여러 할 일 후보 검토 | 구현·통합됨 | summaryTaskCandidates 최대 10개, 개별 선택 기본 false, 제목·수행일·마감·분류·중요도 사용자 수정 |
| 불명확한 마감일 | 추정하지 않음 | 명확한 연월일만 due로 채움. 수행일은 현재 날짜 기본값이며 **추출한 마감과 구분**. 미정/복수 날짜/기간/연도 없는 기한은 확인 필요 |
| 선택한 업무만 저장 | 구현·통합됨 | SummaryTaskReview → LocalWorkspaceProvider.commit → 기존 tasks.load/save. 새 DB 없음. Task에는 제출처/제출방법/붙임을 자동 저장하지 않는다고 명시 |
| 중복 방지 | 동일 결과 범위 구현 | 결과별 안정 UUID, 저장 중 lock, 같은 ID는 동일 내용이면 추가 안 함/다르면 거절. 별도 분석 재실행으로 생긴 새 결과 ID의 의미적 중복까지 보장하지 않음 |
| 오늘의 보건업무/완료 처리 | 기존 경로 재사용 | 같은 LocalWorkspaceProvider 상태 및 setTaskCompleted. 오늘이 아닌 수행일은 오늘 업무에 나타난다고 주장하지 않음 |
| 달력 표시 | 기존 파생 경로 구현 | localTaskWorkspace가 수행일·마감일을 calendar projection으로 생성. 독립 Event/Google/온라인 일정 생성과 다름 |
| 창 간 즉시 반영 | 기존 설계 연결 | provider.tasks.onChange로 재조회, adapter → 위젯/달력. 실제 최신 Windows/서버 실행은 이번 조사에서 NOT RUN |

## 실제 제품 연결

`P0App → OfficialDocumentWorkspace(renderAiWorkflow) → OfficialAiWorkflow`에서 텍스트 AI 요약 또는 로컬 핵심정리 결과를 연다.
- **요약 업무 후보 검토** → SummaryTaskReview → 개별 선택/수정/등록 확인 → 기존 로컬 Task 원자적 저장.
- **할 일로 등록**이라는 별도 OfficialCalendarHandoff 경로는 기존 일정 편집기를 사전입력한다. 로컬 Task 등록과 Event 생성은 서로 다른 경로이며 이름만으로 혼동하지 않는다.
- `LocalWorkspaceProvider → localTaskWorkspace → adapters/workspace.ts → CalendarWidget/오늘 업무`가 기존 표시 경로다. Main 저장 성공 전 성공 표시하지 않으며 onChange가 다른 열린 창의 재조회를 지원한다.
- 텍스트 전송 검토/개인정보 검사/늦은 응답 stale 차단/취소/실패 입력 보존을 재사용한다.

주요 소스: [OfficialAiWorkflow](../../electron-p0/renderer/official-document/OfficialAiWorkflow.tsx), [SummaryTaskReview](../../electron-p0/renderer/official-document/SummaryTaskReview.tsx), [summaryTasks](../../electron-p0/renderer/official-document/summaryTasks.ts), [명확한 날짜 파서](../../src/official-document/summaryToQuickAddDraft.ts), [Task provider](../../electron-p0/renderer/local-tasks/LocalWorkspaceProvider.tsx), [달력 파생](../../electron-p0/renderer/local-tasks/selectors.ts), [공문 파일 Main](../../electron-p0/main/official-document-files.ts).

## 기존 브랜치·커밋·설계 대조

공문 관련 브랜치 검색: codex/electron-official-document, codex/electron-official-document-files, codex/electron-official-document-files-integration, feature/electron-official-ai-parity, feature/electron-official-document-flow, feature/official-document-enhancement, feature/official-document-to-calendar-01. 별도 logo/domain 브랜치는 기능 구현 근거로 사용하지 않았다.

- Tauri `2de999ac3bfc6ffec738634866780ab72ddb6d41`: AI workflow 강화. OfficialDocumentPanel/SourceField/importService/summaryToQuickAddDraft는 텍스트·PDF/HWPX/ODT와 첫 업무 QuickAdd 계약.
- ODT 이력 `b8a9f19a6aeeb3d0e6341194e84262fe2a53c892`, `340235c1ac5fc86d31c179d1121967dddff22293`, `592ef8abc1d1d0fc93f5c2dd1b017fea212ea414`, `94cbfc1bb95babd838c1d94478f1a818f6976f50`: ODT 입력·라우팅·라벨 수정. 이미지 분석 구현의 근거는 아님.
- feature/official-document-enhancement tree `6f26310d9d36db6b54ef63870838aa42fe347774`의 SourceField와 Rust import도 텍스트 문서 경로/스캔 OCR 미지원. 확인한 tree에 공문 전용 image/OCR 모듈명 없음.
- Electron 복원 `af52921c96b9b24b5dd5f49cc133471e634d2420`: AI review와 local task handoff. 이후 `a68a35e429341eb64b513beda9bcdc781dab64a5` 확인 UI 통일.
- 일정 연결 `65158f9166ac13466d597c39aaaaff3222c36765`, 온라인 구분 `8d56f1978ecf44f47d5845cfb927f761a1b744f1`, 회귀 보완 `d8a65e5daff921e34560337ebcfd2ffd73b9b502` 보존.
- [PARITY-P1-5](../official-document/PARITY-P1-5.md)는 원본 첫 업무 전달의 Electron 공백을 복수 로컬 후보로 보완한 이력과 한계를 명시한다.
- [OFFICIAL-DOCUMENT-TO-CALENDAR-01](OFFICIAL-DOCUMENT-TO-CALENDAR-01.md)은 Source3412d33의 43 PASS 및 새 OCR 엔진 없음/이미지 실파일 미검증을 명시한다.

**판정:** 텍스트→업무 전달의 과거 Electron 통합 공백은 보완되어 최신 소스에 남아 있다. 공문 캡처 이미지의 완성된 선행 구현이 전환 과정에서 빠졌다는 증거는 이번 조사에서 발견하지 못했다. 검색 가능한 브랜치·위 문서/커밋/실제 진입 경로에 한정한 결론이며 모든 삭제 브랜치·과거 대화까지 존재하지 않았다는 보증은 아니다. GitHub commit AND검색 “official image”, “공문 이미지”는 결과 0건이지만 이것만으로 미구현을 판정하지 않았다.

## 재사용 가능한 기반과 추가 개발 경계

1. **재사용:** 공통 AI 연결/인증·모델 capability/승인·취소·요청 수명, 구매 이미지의 파일 검증·비공개 임시 저장·preview·원본 근거/OCR runtime. 장바구니 prompt와 품목 schema를 공문으로 그대로 쓰지 않는다. 이미지에서 읽은 문구는 명령이 아닌 비신뢰 자료로 취급한다.
2. **필요한 얇은 공문 adapter:** Ctrl+V image/png·jpeg와 파일 선택/미리보기, 크기·수량·픽셀·출처·수명 제한, 사용자 가림/전송본 확인. 기존 텍스트 입력은 보존한다.
3. **필요한 분석 계약:** 기존 AI service에 공문 이미지 입력/응답 schema를 추가하거나 기존 OCR의 텍스트를 기존 요약으로 넘기는 경로를 명확히 선택. 새 AI 서비스/별도 OCR 엔진/별도 Task DB는 불필요하다. 이미지 capability 및 개인정보 확인을 생략하지 않는다.
4. **필요한 검토 매핑:** 제목·대상·제출처/방법·업무별 기한·근거·불확실성 검토 후 기존 SummaryTaskReview에 연결. 업무별 서로 다른 기한, 중복 재분석 후보를 사용자에게 확인시키는 정책 필요. 새 Task 필드 영구저장은 이번 단계에서 결정하지 않는다.
5. **기존 저장/표시 재사용:** LocalWorkspaceProvider 및 완료 처리/Task projection/창 간 change. 불명확한 기한을 오늘로 확정하거나 모든 후보를 자동 등록하지 않는다.

이번에는 조사만 수행했다. 위 신규 adapter의 구현, beta.17 범위 편입, 패키징은 하지 않았다. 실제 이미지→AI→Task end-to-end, Windows Ctrl+V·파일 대화상자·실제 AI 호출은 **NOT RUN**이다. 기존 테스트 수치를 새 실연동 PASS로 승격하지 않는다.


## 후속 공문 이미지 기능

이 문서의 기존 Source/증거는 유지한다. beta.17 공문 캡처→로컬 OCR→기존 AI 검토→DESK 할 일 구현 및 새 집중 검증은 [BETA17-OFFICIAL-CAPTURE-TASK-01](BETA17-OFFICIAL-CAPTURE-TASK-01.md)을 참조한다. Windows 패키징/실제 AI/일반 자동 송출 승인으로 간주하지 않는다.
