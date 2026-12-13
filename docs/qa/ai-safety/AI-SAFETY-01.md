# AI-SAFETY-01 — 공통 AI 안전 실행 계약

2026-12-13 KST. **최종 판정: PARTIAL**. 공통 안전 모듈 및 대표 공문 텍스트 경로 구현, 합성 집중 검수와 실제 Linux Electron Host 검수를 완료했다. 최종 서비스 집중 검수 68/68 PASS, 두 화면 크기 Host PASS다. 확장 회귀 130건 중 126 PASS, 4 FAIL이며 동일 4건이 승인 Base에서도 재현됐다. 기존 기대값을 변경하지 않았다. 제품 전체 AI 안전 확보, 완전한 익명화, 실제 Provider/Windows 운영 검증의 PASS를 뜻하지 않는다.

## 1. 기준과 보존

| 항목 | 확인 결과 |
|---|---|
| 승인 Base | `99ed065f0c10de6381968906ed9be42034d18681` 고정 |
| 독립 브랜치 | `feature/common-ai-safety` |
| 제품 변경 Source | `d8528c979f44d3af8cd3b29735a861ac8ff15dd8` |
| 설계 checkpoint | `d58e836` (구현 진행 중 설계 기록이며 별도 재승인 증거가 아님) |
| 시작 원격 common-ai-safety | 승인 Base와 일치. 기존 원격에 일반 fast-forward 보존 |
| 시작 working tree | `feature/sudari-skill-engine` / `83d46371ac96ccaca2e92c49c612c6fd988b51bf`, clean |
| 시작 안정화 원격 | `02c9bedc438292b8961c179c797a7d26e8f8cb87`; Base의 descendant |
| 조사 중 안정화 원격 | `9901a0c0bd72169c3134287b9b0ed96978564424`로 외부 진행 확인. Base를 바꾸지 않음 |
| 기존 AI skills 원격 | `f0a084b3590e771e0e7f53a9a71c0c15a2629cb5`; 해당 브랜치 및 제품 Source `c2bcb351…` 병합·변경 없음 |
| 최종 보고서 HEAD | 이 보고서를 포함하는 독립 브랜치 HEAD. 정확한 로컬·원격 일치 SHA는 다운로드본 끝의 보존 확인에 기록 |

AGENTS.md 및 scripts/BUILD-STORAGE.md Guardian V3를 읽었다. 기존 브랜치를 reset/rebase/merge하지 않았다. 사용자 승인에 따라 Base에서 새 로컬 브랜치를 만들고 이미 존재하던 동일 Base의 원격 브랜치를 이어간다. 기존 AI skills의 DESIGN-CHECKPOINT.md를 git show로 읽어 외부 AI HOLD 및 기존 로컬 스킬 계약을 참고했다. 해당 branch의 코드를 가져오지 않았다.

## 2. 실제 AI 경로 조사와 적용 범위 (01A)

아래 경로는 소스에서 확인한 호출 family 전체 목록이다. UI 버튼마다 같은 IPC를 재사용하는 경우 묶었다. **미적용 경로의 기존 승인/개인정보 보호가 이 공통 계약과 같다고 판단하지 않는다.**

| 기능 / Renderer | IPC 및 Main | 최종 외부 경계 | 기존 보호·첨부·응답·취소 | 이번 공통 적용 / 후속 위험 |
|---|---|---|---|---|
| 공문 초안/수정/요약: `renderer/official-document/OfficialAiWorkflow.tsx` | `p2:ai:generate`, `createAiHandlers` → `AiService.generate` | `ai-network.ts:generateAiText` → `aiJson` → 주입 fetch / production `aiSession.fetch` | 기존 공문 패턴 검사, Renderer 검토, Main Rose 검토, text envelope parser, AbortController | **적용**. 아래 계약 강제 |
| 같은 공문의 ChatGPT 계정 선택 | `p2:chatgpt:generate` → `createChatGptHandlers` → `ChatGptService.generateText` | `chatgpt-process.ts` runner → `tools/chatgpt-auth-cli/src/main.rs` → `src-tauri/src/chatgpt/plan.rs:generate_text` HTTP transport | 기존 계정·모델·요금제 확인, Main 검토, native 응답 검사, 취소 epoch | **적용**. runner 경계 단위검사. Windows helper의 실제 실행 NOT RUN |
| 공문 이미지/공문 캡처: `OfficialImageInput.tsx`, `OfficialQuickCapture.tsx` | `p2:official-images:{pick,paste,prepare,analyze,cancel,clear,take}`, `official-images.ts` | 가림·local OCR (`purchase-image-ocr.ts`); 이후 확인 텍스트가 위 공문 경로로 이동 | 원본 이미지 분석 자체를 외부 AI 호출로 오인하지 않음. 구조화 imageAnalysis parser, evidence 검사 | 텍스트 후속 송신은 적용. OCR helper 실행·원본 이미지 익명화 실증 NOT RUN. 이미지 외부 권한 추가 없음 |
| 소식지 기존 일반 도움: `renderer/ai/AiTools.tsx`의 AiAssistant | `p2:ai:generate` / `p2:chatgpt:generate`, tool newsletter | 동일 기존 text API / native runner | 기존 패턴 검사·Main 검토·text parser·취소 | **미적용**, 중간 이상 위험. 문서별 binding/response 계약 후속 적용 |
| 소식지 구조화 원고: `src/newsletter/NewsletterAiProductionPanel.tsx` | `p2:newsletter:ai:*`, `newsletter-ai-ipc.ts`, `newsletter-ai-connection-router.ts`, `AiService.proposeNewsletterText` / `newsletter-chatgpt-adapter.ts` | `newsletter-ai-text.ts` provider request / ChatGPT newsletter generate | 별도 `newsletter-ai-consent.ts` manifest·file hash·프로젝트 authority·schema·취소 | **미적용**, 기존 consent는 유지. 공통 계약과 통합 시 프로젝트 revision 충돌 검토 |
| 소식지 삽화 생성·편집 | 같은 newsletter bridge → `generateNewsletterImageCandidate` | `newsletter-ai-image.ts`, OpenAI images/generations 또는 responses, Gemini generateContent | 참고 이미지 base64/inlineData, 기존 파일 consent·candidate 검증·취소 | **미적용 / 높음**. 이미지 자체의 개인정보 보호 증명이 별도로 필요 |
| 구매 이미지 AI: purchase PurchaseSession | `p2:purchase:images:ai:{connections,prepare,execute,cancel}` → `purchase-ai-service.ts` | `AiService.generateImages` → `ai-image-network.ts` / `ChatGptService.generateImages` → native | 기존 bitmap 가림/준비 snapshot/connection·model/사용자 검토, 이미지 첨부, 응답 validator·취소 | **미적용 / 높음**. 이미지 공통 계약 후속. 강제 비활성화하지 않음 |
| 교육영상 Finder 도움 | AiAssistant tool finder → 기존 ai/chatgpt generate | 위 기존 text API 또는 native | 기존 패턴·Main 검토·text parser·취소. Finder 자체 검색과 AI를 구분 | **미적용**, 중간. 검색은 기존 search-provider 네트워크로 AI 아님 |
| 생활기록부 **활동보고서 초안 도우미**: `renderer/record-helper/RecordHelperHost.tsx` | `p2:record:generateReviewed`, `record-helper-ipc.ts` → `generateRecord` | 기존 ChatGPT native text boundary | `record-helper/deidentification.ts`, privacyGuard, evaluateRecordHelperOutbound, identityHints·report/account/model 검증·별도 취소 | **미적용 / 높음**. 생활기록부 전체 자동 작성 기능이라고 확대 해석하지 않음. 동일 마스킹 함수를 이번 공통 모듈에서 재사용 |
| 개발 연결 확인 버튼: `ai/ChatGptSettings.tsx` | ChatGPT tool connection-test (검증 시 finder 매핑) | 기존 native text boundary | DEV 버튼, 합성 문구, 기존 검토 | **미적용**. 실제 실행 NOT RUN |
| 별도 Tauri UI의 AI | `src/ai/aiConnectionService.ts` generate_ai_text, `src/chatgpt/chatgptPlanService.ts` chatgpt_generate_text | `src-tauri/src/ai_generation.rs:request_generation`, `chatgpt/plan.rs` | 각 기존 native 인증/응답 계약. Electron closed renderer 번들에서 분리 | **미적용 / 별도 제품 경로**. Electron 공통 계층이 자동 적용된다고 주장하지 않음 |

추가 AI 엔진을 만들지 않았다. `src/official-document/officialDocumentAiService.ts`는 의존 generateText를 연결하는 기존 추상화이며 별도 외부 HTTP 경계가 아니다. Task/Calendar/로컬 핵심정리/파일 편집·저장은 AI 경로가 아니다.

최종 text HTTP는 OpenAI `https://api.openai.com/v1/responses`, Gemini `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`다. 모델 조회는 별도 GET이며 연결/복구 사용자 동작에서만 기존 코드를 사용한다. 이번 QA에서는 이 GET도 합성 응답이다. ChatGPT native body는 `{model,input:[{role:'user',content:prompt}],store:false,stream:true}`다. 기존 native 인증 갱신 등은 그대로이며 실제 실행하지 않았다.

공식 소스 근거: [제품 Source 전체](https://github.com/school-health-hub/BOGUNON_DESK/tree/d8528c979f44d3af8cd3b29735a861ac8ff15dd8), [API 최종 경계](https://github.com/school-health-hub/BOGUNON_DESK/blob/d8528c979f44d3af8cd3b29735a861ac8ff15dd8/electron-p0/main/ai-network.ts), [ChatGPT native 경계](https://github.com/school-health-hub/BOGUNON_DESK/blob/d8528c979f44d3af8cd3b29735a861ac8ff15dd8/src-tauri/src/chatgpt/plan.rs), [Main composition](https://github.com/school-health-hub/BOGUNON_DESK/blob/d8528c979f44d3af8cd3b29735a861ac8ff15dd8/electron-p0/main/main.mts), [production preload](https://github.com/school-health-hub/BOGUNON_DESK/blob/d8528c979f44d3af8cd3b29735a861ac8ff15dd8/electron-p0/preload/preload.cts).

## 3. 공통 구조와 개인정보 계약 (01B)

`electron-p0/main/common-ai-safety.ts`는 Main 전용 순수 정책 모듈이다. 기존 Record Helper deidentifyRecordHelperContent / inspectRecordHelperIdentityContent와 공문 inspectOfficialDocumentPrivacy를 재사용한다. Registry나 수다리 전용 구현에 의존하지 않는다.

1. 기존 정확한 tool/prompt 요청 schema·용량·공문 개인정보 검사 적용. 기존 차단 입력을 허용으로 바꾸지 않음.
2. 제어문자·숨김 방향문자·외부 URL·data URL·base64/파일 signature·검사 불가 입력 차단.
3. NFKC 정규화 및 기존 로컬 식별정보 마스킹. 원본 요청 객체와 후보를 분리. 이메일·주민번호 등 기존 첫 검사에서 차단하지 않았던 항목도 후보에서 처리.
4. 마스킹 결과를 기존 identity/공문 검사와 추가 보수적 잔존 패턴으로 재검사. 건강·진단·상담·투약·보호자·주소·생년월일·미해소 학급/식별조합 등 발견 시 차단.
5. frozen 후보만 Main 검토에 표시. 승인 후 최종 검사 때 동일 후보에 추가 마스킹이 필요해지면 MASK_FAILED. 원문을 다시 네트워크 요청에 넣지 않음.

기존 promptBuilder의 정확한 개인정보 생성 금지 안내 한 문장만 범주명 잔존 검사에서 예외 처리한다. 원문/임의 지시를 통째로 검사 제외하는 기능이 아니다. 검사·마스킹이 문서 지시를 실행하지 않는다.

**한계:** 정규식은 보조 검사이며 이름을 라벨 없이 쓴 문장, 간접 식별·희귀 진단의 문맥적 표현, 우회 인코딩 전체를 완전히 판정하지 못한다. 완전한 비식별 인증/의미 판별기가 아니다. 탐지한 잔존 위험은 사용자 승인으로 해제할 수 없지만, 미탐 가능성까지 해결됐다고 주장하지 않는다. 실제 학교 자료/운영 외부 전송 확대는 HOLD다. 이 제한을 UI와 이 보고서에 명시했다. 검사 불가 입력은 로컬 기능을 계속 사용하도록 한다.

## 4. 이미지·첨부와 원문 보호

대표 요청은 정확히 `{tool,prompt}`만 수용한다. files/attachments/images/approved 등 추가 필드는 거부한다. common candidate의 attachments는 frozen empty array다. 이미지 원본·metadata·파일명·숨겨진 텍스트를 검증된 첨부로 승격하지 않는다. data URL/base64/multipart/알려진 PDF·ZIP·PNG·JPEG signature 및 원격 URL 문자열은 차단한다. 신규 OCR/이미지 익명화/파일 업로드 엔진은 없다.

공문·문서 내 코드/URL/명령문은 실행하지 않는다. 원본 파일 수정·삭제가 없고 기존 편집 및 ODT 별도 저장 계약을 바꾸지 않았다. 로컬 OCR이 실제로 누락 없이 개인정보를 제거했다는 PASS는 부여하지 않는다. 기존 구매/소식지의 이미지 경로까지 차단했다고 주장하지 않는다.

## 5. 요청 결합 승인 (01C)

Main이 만든 requestId, owner(window webContents ID), 인증 세대, Provider, model, purpose, 실제 마스킹 prompt, 첨부 없음, expiresAt를 고정 순서 JSON tuple로 canonicalize하고 SHA-256에 결합한다. API wire envelope는 기존 generateAiText가 이 승인된 provider/model/prompt에서만 결정적으로 조립한다. 별도 system/history/context 주입은 없다. OpenAI input, Gemini contents.parts.text에 후보만 들어간다. 인증 Key는 화면/로그/해시에 넣지 않고 service 내부 인증 세대로 결합한다.

승인 토큰은 Main 내부에서만 보관한다. Renderer에 발급/소비 IPC를 노출하지 않으며 approved=true는 권한이 아니다. 기존 좁은 generate/cancel IPC와 production Preload를 그대로 재사용한다. 두 handler의 assertSender는 실제 webContents·mainFrame·현재 URL을 검사한다. 다른 Renderer의 권한 공유 통로를 추가하지 않았다.

유효기간 **120초**, 단일 소비. 승인과 소비 사이 await가 없고 실행 직전 후보를 삭제해 동시 재사용을 막는다. 원문/Provider/model/목적/owner/인증세대/첨부 변조, 미승인/만료/재사용은 거부한다. 만료 timer는 요청별 one-shot이며 polling이 아니다. 만료 시 후보를 제거하고 표시 중 검토창도 닫는다. 완료·실패·취소는 finally/cancel/dispose로 제거한다. 만료·소비 tombstone은 최대 각 128개 requestId만 보관하며 payload가 없다.

Main 최종 검토창은 기존 showRoseConfirmation을 사용한다. 원문을 보여주는 Renderer 검토와 **실제로 전송할 마스킹 후보의 Main 검토**를 구분한다. 사용자 취소/AbortSignal/부모 창 종료 때 일회 결정을 닫는다. native 확인창은 460×340이며 긴 내용은 스크롤한다. 자료의 끝까지 확인 가능한 실제 화면도 보존했다. 기존 확인창 스타일을 전면 수정하지 않았다.

D02 handler가 생성한 requestId를 Main 후보에도 전달하여 검토와 실패 진단 ID를 연결한다. 정상 승인 이후 전송 실패도 같은 requestId를 쓴다. 실패/취소 요청의 재시도나 다른 Provider fallback은 추가하지 않았다.

## 6. 상태·취소·종료

상태는 기존 Renderer review/busy/notice, 서비스 controller/epoch, 공통 pending/approved/consumed/expiry에 분리되어 있다. 검토·승인 대기 → approved → 실행 → 완료/실패, cancel/expired를 구분하며 새 DB나 지속 실행 관리 프로세스는 없다. 완료 후 원문·응답을 공통 history에 보관하지 않는다.

기존 run은 같은 서비스의 중복 실행을 거부한다. 변경된 epoch/AbortSignal은 늦은 승인·응답을 무효화한다. production availability는 quitting/installingRequest/quitConsent 및 창 파괴를 확인한다. 기존 closed/will-navigate/render-process-gone/will-quit dispose를 재사용한다. Google OAuth, 안전 종료·업데이트 절차를 우회하지 않는다.

사용자 취소 후 도착한 결과는 UI에 적용하지 않는다. 실제 Provider가 이미 전송된 요청을 처리하지 않았다는 보장은 없다. 외부 처리 회수/중단은 NOT RUN이다. 창 종료 및 앱 종료는 기존 정리 호출을 유지한다. D01의 onDirtyChange/useUpdateWorkGuard와 문서 입력·미저장 원고는 그대로이며 실패·취소 시 삭제하지 않는다.

## 7. 응답 안전 (01D)

기존 ai-network extractAiText와 ChatGPT account/result 검사를 유지하고, 공통 validator가 빈 값·크기·제어문자·명시 ISO 날짜 유효성을 검사한다. 잘못됐거나 원문에 없는 날짜, 상대 날짜·연도 없는 날짜는 확인 필요로 취급한다. 일반 prose 전체는 `unverified-ai-proposal`이며 사실로 인증하지 않는다. 원문은 원문 영역, AI 요약/추정/제안은 별도 결과 영역으로 표시한다.

기존 imageAnalysis parser는 JSON 필드/타입/개수/길이·evidence 원문 포함 여부를 검사한다. 근거가 없는 issuer/title/target은 비우고 확인 안내를 붙이는 기존 계약을 유지한다. 일반 요약으로 넘긴 업무 후보는 기본 비선택이고, 명시 날짜 literal 근거를 확인하지 못하면 due를 비우며 업무·제출처·기한 확인 안내를 붙인다. 한국어 표현 날짜와 ISO 문자열이 달라서 같은 날짜라도 직접 확인이 필요할 수 있다. 의미상 일치 여부를 기계적으로 입증하는 새 분석 엔진은 만들지 않았다.

응답의 프로그램 실행 요청이나 링크는 자동 실행하지 않는다. Task/Calendar/문서 자동 저장은 없다. 기존 SummaryTaskReview → LocalWorkspaceProvider → revision 기반 LocalTaskStore, 기존 문서 apply 확인 및 별도 저장을 유지한다. 사용자 검토·선택 전 업무 수가 0, 선택·기존 등록 승인 후 1이 되는 것을 Host에서 확인했다.

## 8. D02·인증·로그 계약

기존 diagnostic code/stage/requestId를 유지하고 선택적인 허용 목록 `reason`만 추가했다. 예: PRIVACY_BLOCKED, UNINSPECTABLE, MASK_FAILED, APPROVAL_MISSING/EXPIRED/REUSED, REQUEST_CHANGED, OWNER_CHANGED, SESSION_CHANGED, PROVIDER_CHANGED, MODEL_CHANGED, SHUTTING_DOWN. 구조 검사는 safeAiFailure에서 허용된 reason만 통과시킨다. Provider 원본 오류는 기존 네트워크 정규화 및 안전한 Main 오류로 바꾸며 원문을 Renderer로 전달하지 않는다.

기존 EncryptedAiVault/Windows safeStorage, ChatGPT DPAPI helper, Provider 인증·model 선택·network 코드를 대체하지 않았다. 자격증명 파일 형식/경로/권한 변경이 없다. Main 공통 모듈에는 console/logger/file persistence가 없다. runtime 실행 기록을 새로 만드는 대신 D02의 안전 metadata만 사용한다. 후보·원문·응답·Key·인증 토큰·실제 파일 경로·이미지/첨부를 audit에 저장하지 않는다. 테스트 결과의 fixture 문자열은 가상 데이터이며 제품 운영 로그가 아니다.

## 9. 검수와 실제 증거

| 검증 | 결과 / 근거 |
|---|---|
| Main TypeScript emit | PASS, electron-p0/tsconfig.json |
| Renderer / tests / 안전 QA renderer TypeScript | PASS, 각각 기존 renderer/test tsconfig와 scripts/qa/ai-safety/tsconfig.json |
| 신규 공통 안전 테스트 | 47 PASS: 패턴 차단/마스킹/재검사/변조/owner/session/expiry/replay/동시 소비/부적절 sender/추가 필드/취소/late response/종료/응답/진단 ID 연결 |
| 실제 AiService·ChatGptService 포함 최종 집중 | **68/68 PASS**, [final-safety-results.json](evidence/final-safety-results.json) |
| 확장 회귀 | **126/130 PASS, 4 FAIL**, [final-focused-results.json](evidence/final-focused-results.json). 공문 workflow/image evidence/task-calendar, Main API/network/vault/Preload/store 포함. 마지막 진단 ID 결합 보완 직전 확장 실행이며 이후 변경 부분은 최종 68건과 Host에서 재검사 |
| 승인 Base 재현 | workflow 7 PASS / 1 FAIL + summary tasks 3 PASS / 3 FAIL. [base-workflow-results.json](evidence/base-workflow-results.json), [base-regression-results.json](evidence/base-regression-results.json) |
| 실제 Electron Host | **900×680, 1280×800 PASS**, [electron-results.json](evidence/electron-results.json), [화면 갤러리](GALLERY.md) |
| 실제 API 인증/응답 품질/비용 | **NOT RUN** |
| Windows 운영 제품, native ChatGPT/helper/OCR/ODT 변환 | **NOT RUN**. 초기 확장 선택에 포함된 native 문서 변환 1건은 helper 미가용 오류. 기존 helper 설치·빌드를 추가하지 않고 최종 집중 대상에서 제외 |
| 전체 제품 일괄 회귀·패키징·서명·업데이트 송출 | **NOT RUN / 범위 밖** |

기존 실패는 (1) 공문 오류의 옛 일반 문구 기대, (2) 저장 실패 문구 기대, (3) 이미 저장된 업무의 acknowledgement-lost 재시도 기대, (4) recovered/conflicting ID 처리 기대다. 승인 Base에서도 동일 실패했으며 기존 테스트 기대값/저장 엔진을 변경하지 않았다. 독립 scratch archive에서 재현했으며 기존 branch를 checkout/reset하지 않았다. 최초 archive 준비 중 누락된 config 때문에 workflow suite 로딩 실패가 있었으나 설정을 보완한 별도 base-workflow-results에서 실제 8건을 실행했다.

Host는 현재 TypeScript에서 emit한 실제 Main service/handler와 **production preload.cjs 그대로**, 현재 OfficialDocumentWorkspace/OfficialAiWorkflow/SummaryTaskReview/LocalWorkspaceProvider 및 실제 LocalTaskStore를 조합한 개발용 entry다. production main.mts 전체 부팅 또는 Windows 제품 설치 검증과 구분한다. Main 실제 showRoseConfirmation도 사용했다. 정적 목업/테스트 preload를 제품 검수로 표시하지 않는다. Playwright의 chromiumSandbox:true를 지정했고 최종 결과에서 no-sandbox switch 없음, webPreferences sandbox/contextIsolation 유지가 확인됐다.

합성 fetch는 기존 AiService fetch 의존성의 최종 요청 경계에 주입한다. 모델 조회와 응답을 가상으로 제공하고 실제 인증을 우회하는 product 옵션은 추가하지 않았다. global fetch 및 Chromium 외부 네트워크는 차단하며 Host의 child_process 실행 함수도 거부/집계한다. 최종 두 Host 모두 실제 AI API 호출 0, 차단된 네트워크 시도 0, 외부 프로그램 시도 0이다. Electron QA 프로세스 실행은 검수 도구이며 제품 기능의 외부 도구 실행과 구분한다.

승인 전 0 / native 승인 취소 후 0 / 검토 중 실제 cancel IPC 후 0, 합성 정상 응답, 승인 전 task 수 0, 기존 등록 승인 후 1, 개인정보 차단, 안전한 NETWORK 진단과 입력 유지, 늦은 응답 폐기, 종료 준비 거부를 두 크기에서 실행했다. approved=true 변조도 production bridge에서 거부됐다. owner/session/model/payload 변조와 만료는 Main 정책 집중 테스트이며 모든 항목을 GUI에서 실행했다고 주장하지 않는다.

## 10. 자원·저장공간

시작: workspace `/workspace/BOGUNON_DESK`, Linux Cloud, 디스크 32GiB 중 약 29GiB 여유, RAM 17GiB 중 약 16GiB 가용, swap 없음. 빌드·검수는 순차 진행했다. 기존 `/workspace/skill-tools/node_modules` 및 Electron 45.2.1을 재사용하고 설치/다운로드하지 않았다. TEMP/profile/output은 격리 build/ai-safety-profile, build/ai-safety-renderer에 두며 gitignore로 제품/증거와 분리한다. 기존 캐시/QA/설치본을 삭제하지 않았다.

최종 Host working-set은 프로세스 합계 약 0.53–0.55GiB 수준의 실행 종료 전 snapshot이며 최고치/일상 idle 성능 측정은 아니다. CPU·메모리 세부값은 electron-results.json에 있다. 한 개 GUI Host씩 사용했으며 완료 후 app.close로 종료했다. 승인 만료용 one-shot timer 외에 새 polling/상주 프로세스가 없다. 출력 renderer 약 8.5MiB, 합성 profile들은 반복 검수 흔적을 포함한다. Base 재현용 scratch 약 63MiB를 보존했다. 장시간 부하/Windows RAM 측정은 NOT RUN이다.

## 11. 변경 파일과 충돌 가능성

제품: `.gitignore`(QA 출력만), `electron-p0/ai-failure.ts`(선택 reason), `main/common-ai-safety.ts`(신규), `main/ai-service.ts`, `main/chatgpt-service.ts`, `main/main.mts`, `main/rose-confirmation.ts`, `renderer/official-document/OfficialAiWorkflow.tsx`.

검수: `electron-p0/tests/common-ai-safety.test.ts`, `scripts/qa/ai-safety/{index.html,main.mjs,renderer.tsx,run.mjs,tsconfig.json,vite.config.ts}`. 문서·증거: 이 디렉터리 전체. 완전한 파일 목록은 [CHANGED-FILES.txt](CHANGED-FILES.txt) 참조.

**충돌 가능 파일:** Main composition, AiService, ChatGptService, ai-failure, OfficialAiWorkflow는 D02·후속 안정화 및 SUDARI AI 연결과 충돌 가능성이 높다. rose-confirmation은 공통 확인창이므로 선택 AbortSignal 인자 외 기존 동작을 유지했다. 실제 후속 통합 시 최신 안정화의 변경과 수동 비교해야 한다. Base 이후 안정화 원격이 이동했으나 이번 브랜치에 병합하지 않았다.

Vault/network/Provider/OAuth/업데이트 공개키/서명/version/builder/패키징/Task/Calendar/원본 문서 저장 모듈은 변경하지 않았다. 신규 업무 DB/인증 시스템/AI Provider/문서 분석 엔진은 없다. Base에 SUDARI AI Registry가 없으며 다른 완료 branch의 스킬을 옮겨 활성화하지 않았다. beta.18/안정화/AI skills 기존 branch에 push하지 않는다.

## 12. 차단 조건·후속 제안

- 이 공통 계약을 아직 사용하지 않는 이미지/기록부/소식지/일반 Finder/Tauri 경로가 남는다. 제품 전체 보호 완료 또는 외부 전송 전역 차단으로 표시하면 안 된다.
- 개인정보 의미 탐지와 완전한 비식별 증명은 해결되지 않았다. 실제 학교 문서/학생 정보 실전 전송은 계속 HOLD한다. 특히 이미지 자체의 보호는 별도 검증 없이는 허용하지 않는다.
- 기존 D02 UI 기대값 및 acknowledgement-lost 검수 4건은 안정화 담당과 현행 계약을 확인해 별도 수정한다. 이번 브랜치에서 무관한 테스트/엔진 변경으로 덮지 않는다.
- 미적용 기능에는 기존 보호를 보존한 채 기능별 minimal payload/attachment 검사/최종 approval gate를 순차 연결한다. 기록부·이미지 계열을 우선 검토한다.
- SUDARI-SKILL-05 외부 AI 연결은 **재개 승인 권고 보류**. 공통 계층을 실제 skill owner/session/revision 계약에 연결하고 동일 검수를 추가한 다음 별도 승인한다. 이번 결과만으로 4개 AI 스킬을 활성화하지 않는다.
- 후속 실제 AI 검증 승인안: 정확한 제품 Source/Provider/model/가상 자료/목적/예상 호출 수·비용 상한/네트워크 허용 범위/인증 담당/취소 한계/민감정보 없는 증거/보존 기간을 정해 단일 대표 텍스트 경로부터 승인한다. 운영 자격증명·실제 학교 자료를 자동 재사용하지 않는다. 본 작업에서는 실제 API 승인·호출을 요청하거나 실행하지 않았다.

이번 결과는 독립 통합 후보다. 통합 merge/main 병합/Windows 패키징/Release/운영 송출/IeumOffice 작업은 하지 않았다.
