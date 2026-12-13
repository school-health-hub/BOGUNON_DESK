# AI-SAFETY-01A 실제 호출 경로 — 승인 Base 99ed065f

조사 시각 2026-12-13 KST. 현재 checkout은 승인 Base, clean. 원격 common-ai-safety도 동일 Base. 안정화 최신 원격 02c9bedc438292b8961c179c797a7d26e8f8cb87; 수다리 f0a084b3590e771e0e7f53a9a71c0c15a2629cb5; beta18 통합 9a2654921c6a383b72addf2b55be6b31b1326534. Base 자동 변경 없음. fetch refspec이 main 전용이어서 --track checkout이 tracking 설정에 실패했다. 이어 승인 SHA에서 local feature/common-ai-safety를 정상 선택해 clean/HEAD 일치 확인. reset/merge/cherry-pick 없음; 기존 브랜치 ref 불변.

| 기능/진입 UI | Renderer→production Preload→Main | Service/최종 외부 경계 | 기존 보호/한계 | 이번 범위 |
|---|---|---|---|---|
| 공문작업실 텍스트 summary/create/revision | P0App→OfficialDocumentWorkspace.renderAiWorkflow→OfficialAiWorkflow→electronWork.ai.generate→p2:ai:generate→createAiHandlers(main/ai-service.ts), main.mts 466 부근 | AiService.generate→generateAiText→aiJson→deps.fetch (main.mts net.fetch) / OpenAI Responses 또는 Gemini generateContent | src/official-document/privacyGuard 및 main/ai-privacy 패턴, OfficialDocumentAiConfirmation 편집, Main reviewSend. 완전 마스킹 검증/재사용 방지 grant 없음. 취소 epoch/AbortController. D02 AiError diagnostic | 기존 일반 경로 유지. 같은 작업실 안의 명시적 안전 텍스트 요약 경로를 추가 적용; 일반 기능의 안전 적용 완료를 주장하지 않음 |
| 공문 이미지 분석/OCR | OfficialQuickCapture/OfficialImageInput→officialImages→p2:official-images:*→OfficialImageService/로컬 OCR, OCR 텍스트→OfficialAiWorkflow | OCR 후 위 API 또는 ChatGPT 텍스트 경로. 이미지 자체는 여기서 AI로 보내지 않음 | 사용자가 이미지 가림 적용 및 OCR 확인. imageAnalysis.parseOfficialImageAnalysis JSON/evidence 확인; 사실 전체 의미 보장 없음 | 이미지 원본 안전 계약 HOLD. OCR 확인 텍스트도 안전 경로 정책을 충족할 때만 후보로 사용 |
| 업무/일정 추출·등록 | imageAnalysis 또는 summaryTasks→SummaryTaskReview/OfficialCalendarHandoff→기존 tasks/events IPC→LocalTaskStore/LocalEventStore | AI 응답만으로 저장하지 않음; 사용자 선택/확인, 기존 revision/idempotency | SummaryTaskReview D02 TASK_REGISTRATION, D01 미저장 작업 보호 | 기존 저장 경로 재사용; DB·일정 엔진 변경 없음 |
| 기안/가정통신문 | src/official-document 문서 분류/입력→buildCreatePrompt→OfficialAiWorkflow | 기존 API/ChatGPT generate, apply→문서 편집→별도 저장/ODT | 별도 가정통신문 전용 AI Service는 없으며 공통 문서 생성 경로. Renderer/Main 확인, 패턴 검사 | 기존 계약 유지·후속 적용 |
| ChatGPT 공문/일반 도구 | electronWork.chatgpt.generate→p2:chatgpt:generate→createChatGptHandlers | ChatGptService.generateText→review→invoke('generate',model,prompt,accountId)→ChatGptRunner/기존 로컬 CLI | 계정/모델/planUsageEnabled, review 및 signal/epoch. 자격증명은 기존 runner 관리 | 후속 적용 필요. 이번 새 안전 경로는 API Key Provider만 지원, ChatGPT 자동 대체 없음 |
| 보건소식지 | NewsletterAI adapters/renderer→electronNewsletterAi/WorkBridge.newsletter.ai→main/newsletter-ai-ipc | AiService.proposeNewsletterText/generateNewsletterImageCandidate 및 composition/router→aiJson 또는 image network / ChatGPT adapter | NewsletterAiConsentPolicy request/file hash/review; 텍스트 schema, assets/provenance. 별도 기존 mock(운영 안전 우회로 사용하지 않음) | 기존 계약 유지·후속 적용. 이미지 검증 완료 아님 |
| 생활기록부 | RecordHelperHost→electronWork.recordHelper.generateReviewed→p2:record:generateReviewed | 기존 reviewed packet/privacy 준비→ChatGptService.generateRecord→runner invoke | 기존 개인정보 제외 패킷 및 final review, reportId cancellation | 후속 적용 필요; 운영 자료/CLI 실행 안 함 |
| 구매 이미지 AI | PurchaseAi UI→purchase.images.ai.prepare/execute→PurchaseAiService | API AiService.generateImages→ai-image-network 또는 ChatGptService.generateImages→runner | 별도 이미지 consent/file identity; 원본 이미지 전송 보호를 이번 모듈과 동등하다 주장하지 않음 | 기존 계약 유지·후속 적용 |
| 일반 AiTools newsletter/finder/official-document | renderer/ai/AiTools→ai.generate 또는 chatgpt.generate | 위 API/runner | 기존 tool whitelist, 패턴 및 native review, cancellation | 기존 계약 유지·후속 적용 |
| 인증/모델 | ai.status는 로컬; connectFromClipboard/restore/selectModel | AiVault(EncryptedAiVault), discoverAiCatalog→aiJson GET /v1/models 또는 /v1beta/models | safeStorage와 기존 저장 큐; 계정 연결·restore는 실제 모델 네트워크 가능 | 기존 구조 무변경, QA는 deps.fetch 경계 합성 카탈로그·합성 자격 문자열만 |

Production Preload: electron-p0/preload/preload.cts의 WorkBridge.ai/chatgpt/newsletter/purchase/recordHelper, 타입 protocol.ts 및 기능별 protocol. main/policy.assertSender는 동일 WebContents/mainFrame/URL 검증. 새 safety IPC도 같은 factory와 gate 사용.

D01: LocalTasksPanel/LocalTaskComposer 및 src/components/workspace/UpdateWorkGuard. D02: electron-p0/ai-failure.ts AiFailureDiagnostic{code,stage,requestId}, AiError.failureCode, createAiHandlers/createChatGptHandlers, OfficialAiWorkflow 및 imageAnalysis/SummaryTaskReview. 안전 오류도 허용 code/stage/UUID만 반환. 원시 예외·원문/토큰 로그 금지.

미적용 경로는 기존 generic generate/CLI를 통해 새 safety 계약을 거치지 않으므로 전체 AI 안전 PASS 불가. 새 안전 operation은 전용 prepare/approve/execute를 강제하고 기존 generic generate의 tool whitelist에는 그 operation을 추가하지 않는다. 기존 임의 prompt 경로를 전면 비활성화하거나 안전하다고 재분류하지 않는다.

## 최종 읽기 전용 보충 조사

별도 Tauri 경로도 존재한다. src/ai/aiConnectionService.ts의 invoke("generate_ai_text")→src-tauri/src/ai_generation.rs:request_generation→OpenAI Responses/Gemini generateContent, src/chatgpt/chatgptPlanService.ts의 invoke("chatgpt_generate_text")→src-tauri/src/chatgpt/plan.rs:generate_text→기존 PlanTransport가 실제 경계다. 이 Electron 공통 모듈이 해당 Rust 경로를 보호하지 않는다. 이번 적용/실행 NOT RUN, 기존 계약 유지·후속 적용 필요. Tauri Provider/인증/네트워크 코드는 수정하지 않았다.
