# 기존 AI 기능 전수 조사

03A 읽기 전용 조사. 공통 Base99와 실제 제품 Source3e05를 비교했다. Base→Source의 20개 변경 파일 외 기존 기능 파일은 동일 blob이며, 제한은 실제 Main Service의 blockSharedGeneration에 집중된다. 기능 미존재/공유·별도 host 경로를 구분한다. 아래 복구 operation 이름은 제안이다.

## F01 공문 요약

- 업무 UI: OfficialAiWorkflow / SafeOfficialSummary
- 입력·개인정보/첨부: 원문 자유문장 또는 bounded4필드; 원문은 개인정보 가능
- Renderer/Preload/Main/Service: ai.generate / ai.safety → p2:ai:generate / safetyPrepare·Approve·Execute → AiService
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: ai-network buildAiTextPayload: OpenAI model/input, Gemini contents/generationConfig
- 응답 검토·저장: 일반 요약 prose 또는 bounded JSON; 기존 SummaryTaskReview/Calendar 전달, 사용자 저장
- 02 제한과 사용자 영향: legacy generate 차단, bounded common.official-summary-v1만 실행
- 입력별 위험 제안: 일반 문서 MEDIUM; 새 비개인 일반 작성 LOW 가능
- 복구 정책/권한: official.summary 정책: 최소화·근거·Main 검토, bounded정책은 별도로 유지
- 고정 Source: [electron-p0/renderer/official-document/OfficialAiWorkflow.tsx](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/renderer/official-document/OfficialAiWorkflow.tsx)

## F02 공문 AI 분석/이미지

- 업무 UI: OfficialImageInput / OfficialAiWorkflow
- 입력·개인정보/첨부: 로컬 OCR 텍스트와 이미지 token/page·redaction box; 실제 AI 입력은 검토된 OCR prompt
- Renderer/Preload/Main/Service: official-images 로컬 처리 → ai.generate({tool:official-document})
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: officialImagePrompt JSON 요청이 기존 text Provider payload에 포함; 이 workflow를 이미지 원본 직접 AI 전송으로 오인 금지
- 응답 검토·저장: 기존 imageAnalysis parser; 결과·업무/날짜 검토 후 사용
- 02 제한과 사용자 영향: OCR/로컬 분석은 유지, legacy AI generate는 HOLD
- 입력별 위험 제안: OCR 추출 텍스트 MEDIUM, 이미지 원본은 별도 검증
- 복구 정책/권한: official.analysis typed 정책, OCR snapshot·전송본 분리; 심화04
- 고정 Source: [electron-p0/renderer/official-document/OfficialImageInput.tsx](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/renderer/official-document/OfficialImageInput.tsx)

## F03 공문 업무 추출

- 업무 UI: SummaryTaskReview / OfficialCalendarHandoff
- 입력·개인정보/첨부: 위 분석 응답의 tasks/evidence/deadline, 또는 로컬 summary
- Renderer/Preload/Main/Service: 별도 독립 AI 엔진/추출 IPC 아님; 요약·분석 결과 재사용
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: 추가 AI payload 없음. 부모 분석 요청 범위에 종속
- 응답 검토·저장: 기존 검토·선택·등록 확인 → 실제 Task/Calendar store
- 02 제한과 사용자 영향: bounded 결과와 로컬 전달 유지; 일반 AI 부모 경로 차단 영향
- 입력별 위험 제안: 부모 입력별 위험; 저장은 사용자 확인
- 복구 정책/권한: 03 응답·저장 계약 유지, 자동 후보화 개선04
- 고정 Source: [electron-p0/renderer/official-document/SummaryTaskReview.tsx](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/renderer/official-document/SummaryTaskReview.tsx)

## F04 공문 기안/수정

- 업무 UI: OfficialDocumentWorkspace / create·revision mode
- 입력·개인정보/첨부: 학교명·제목·대상·일정·기관·본문·붙임 설명 등 자연어; 실제 파일 자동 첨부 아님
- Renderer/Preload/Main/Service: buildCreatePrompt/buildRevisionPrompt → ai.generate 또는 chatgpt.generate
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: 기존 text payload에 생성 지시문+필드; ChatGPT는 runner→Rust
- 응답 검토·저장: prose 제안 → 기존 문서 편집 적용/사용자 저장·ODT 출력
- 02 제한과 사용자 영향: legacy API/ChatGPT 생성 모두 Main gate HOLD
- 입력별 위험 제안: 실제 개인 없는 새 문서 LOW, 내부 원문/개인 문맥 MEDIUM
- 복구 정책/권한: official.draft/revision 정책; 단어만으로 건강정보 차단 금지
- 고정 Source: [src/official-document/promptBuilder.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/src/official-document/promptBuilder.ts)

## F05 가정통신문

- 업무 UI: 별도 독립 AI 화면/함수 확인 안 됨; 안내문 발송·관련 template 문구 존재
- 입력·개인정보/첨부: 범용 문서 생성 입력으로 작성 가능 후보, 대상·목적·일정·안내
- Renderer/Preload/Main/Service: 전용 family-letter IPC/Provider 엔진 확인 안 됨
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: 기존 create/free prompt를 이용한다면 F04 payload
- 응답 검토·저장: 기존 안내문/문서 편집 가능; 별도 AI 완성으로 기록하지 않음
- 02 제한과 사용자 영향: 전용 기능을 삭제한 것이 아님. 범용 AI 생성 HOLD의 영향
- 입력별 위험 제안: 일반 집단 안내 LOW 가능, 개인 건강/대상명단 HIGH/차단
- 복구 정책/권한: 실제 지원 범위 확인 후 안내문 policy 또는 전용 operation 별도 검증
- 고정 Source: [src/official-document/templates.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/src/official-document/templates.ts)

## F06 보건소식지 원고·재생성

- 업무 UI: NewsletterAiProductionPanel
- 입력·개인정보/첨부: month/schoolType/baseline/requestId/brief, regenerate ID/hash; 자유 brief
- Renderer/Preload/Main/Service: newsletter.ai.proposeText → p2:newsletter:ai:proposeText → router → AiService.proposeNewsletterText / ChatGPT adapter
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: newsletter-ai-text structured OpenAI response JSON schema / Gemini responseMimeType+responseSchema
- 응답 검토·저장: 기존 topics schema/해시·제안 검토·선택 적용·프로젝트 저장
- 02 제한과 사용자 영향: API Main blanket gate, ChatGPT generate gate 모두 HOLD
- 입력별 위험 제안: 일반 건강교육 LOW, 개인 사례/참조 내부문서 MEDIUM/HIGH
- 복구 정책/권한: newsletter.text typed, 일반 주제 무추가Rose; 기존 parser/selection 유지
- 고정 Source: [electron-p0/main/newsletter-ai-text.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/main/newsletter-ai-text.ts)

## F07 보건소식지 이미지 생성·편집

- 업무 UI: NewsletterAiProductionPanel 이미지 영역
- 입력·개인정보/첨부: 자유 prompt, baseline, 선택 reference bytes/hash/mime; 무참조와 참조 구분
- Renderer/Preload/Main/Service: newsletter.ai.generateImageCandidate → IPC/router → AiService.generateNewsletterImageCandidate
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: 무참조 OpenAI images/generations model/prompt/b64_json; 참조 OpenAI responses + input_image + image_generation tool; Gemini inlineData/responseModalities IMAGE
- 응답 검토·저장: 실제 image bytes 크기/mime 검사·provenance/candidateStore → 사용자 asset commit
- 02 제한과 사용자 영향: API image gate HOLD. ChatGPT newsletter adapter의 이미지 지원은 원래 미지원
- 입력별 위험 제안: 무참조 일반 삽화 LOW; reference 원본 MEDIUM/불명확 차단
- 복구 정책/권한: newsletter.image 별도 policy·기존 고정 image tool allowlist, byte hash와body 결합
- 고정 Source: [electron-p0/main/newsletter-ai-image.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/main/newsletter-ai-image.ts)

## F08 Finder AI와 공개 검색

- 업무 UI: EducationVideoFinder / AiAssistant
- 입력·개인정보/첨부: AI 자유 prompt 또는 topic/target/minutes 검색 조건
- Renderer/Preload/Main/Service: AI: ai/chatgpt.generate(tool:finder). 검색: educationVideo.searchProvider.search → p2:education-video:search:search → FinderSearchService
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: AI는 기존 text payload. 검색은 www.googleapis.com/youtube/v3/search?q=topic target + videos?ids, 별도 YouTube credential
- 응답 검토·저장: AI 응답 검토·복사. 실제 검색 결과는 schema검사/보관함 선택 저장
- 02 제한과 사용자 영향: AI generate만 HOLD; 비AI YouTube 검색·library는 02차단 대상 아님
- 입력별 위험 제안: 공개 교육 검색 LOW, 검색어 개인정보는 차단/재분류
- 복구 정책/권한: finder.assist 정책 복구. 기존 검색을 B문법으로 바꾸거나 AI호출로 집계하지 않음
- 고정 Source: [electron-p0/main/finder-youtube.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/main/finder-youtube.ts)

## F09 Purchase 이미지 AI 분석

- 업무 UI: PurchaseAiControls / purchase-ai-images
- 입력·개인정보/첨부: 로컬 준비한 PNG 이미지·선택 영역·prompt, 크기·연결·model 계약
- Renderer/Preload/Main/Service: purchase.images.ai.prepare/execute → p2:purchase:images:ai:* → API/ChatGPT generateImages
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: OpenAI responses store:false + input_text/input_image(data URL), Gemini inlineData PNG
- 응답 검토·저장: 기존 review parser/가격·상품 결과 후보 검토, 승인 전 재고/구매 자동 변경 없음
- 02 제한과 사용자 영향: 실제 최종 API/ChatGPT service gate HOLD; 로컬 OCR/이미지 도구 유지
- 입력별 위험 제안: 상품사진도 MEDIUM 기본, 얼굴/문서·개인정보 불확실 시 차단
- 복구 정책/권한: purchase.image 검사·crop·byte 결합·검토 복구, 못검사하면텍스트대체
- 고정 Source: [electron-p0/main/ai-image-network.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/main/ai-image-network.ts)

## F10 생활기록부 AI 초안

- 업무 UI: RecordHelperWorkspaceView / RecordHelperAiConfirmation
- 입력·개인정보/첨부: reportText/teacherMemo/identityHints, 활동 메모·작성 요청; 식별학생/건강정보 가능
- Renderer/Preload/Main/Service: record.generateReviewed → p2:record:generateReviewed → evaluateRecordHelperOutbound → ChatGptService.generateRecord
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: 현재 Electron 경로는 ChatGPT runner generate(accountId/model/prompt) → Rust ApiRequest
- 응답 검토·저장: 기존 비식별화/신원 검사·전송본 검토, AI 초안 사용자 확인·복사
- 02 제한과 사용자 영향: generateRecord gate HOLD; report import/local deidentification 유지
- 입력별 위험 제안: 일반 예시/비식별 메모 MEDIUM, 식별 학생건강 원문 HIGH
- 복구 정책/권한: record.draft 정책, 실제 현재 transport복구는05. API adapter 추가는 별도 연결승인
- 고정 Source: [electron-p0/main/record-helper-ipc.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/main/record-helper-ipc.ts)

## F11 일반 자연어 AI 보조

- 업무 UI: AiAssistant in P0App newsletter/finder
- 입력·개인정보/첨부: 자유 prompt, 현재 작업내용 가져오기 버튼. 단일 요청/응답
- Renderer/Preload/Main/Service: ai.generate 또는 chatgpt.generate, AiTool official-document/newsletter/finder
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: 단일 text prompt. 다중턴messages/history/sessionchat 시스템 확인 안 됨
- 응답 검토·저장: 응답 textarea·검토·copy, 자동 문서 저장 없음
- 02 제한과 사용자 영향: AiService.generate/ChatGptService.generate gate HOLD
- 입력별 위험 제안: 새 일반 작성 LOW, 작업 원문 가져오면 MEDIUM
- 복구 정책/권한: 기존 UX의 단일턴 작성 복구. 새 대형챗봇·자유대화 엔진 신설 아님
- 고정 Source: [electron-p0/renderer/ai/AiTools.tsx](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/renderer/ai/AiTools.tsx)

## F12 기존 ChatGPT 생성

- 업무 UI: ChatGptSettings 및 각 workflow Provider 선택
- 입력·개인정보/첨부: model/prompt/account 및 이미지 generateImages 요청
- Renderer/Preload/Main/Service: p2:chatgpt:generate / Main-only generateRecord·generateImages → JS runner → Rust
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: plan.rs responses URL, input role:user/content, store:false/stream:true, account/token transport
- 응답 검토·저장: 기존 문자열/stream parser 및 서비스 계정일치, 기능별 검토
- 02 제한과 사용자 영향: 02 generate·Record·image gate. 인증·모델·disconnect 코드 유지
- 입력별 위험 제안: 내용별 LOW/MEDIUM/HIGH와 별개로 final wire gate 미검증
- 복구 정책/권한: 03 연결/UI 보존 및 API독립복구, 최종계정·payload attestation05
- 고정 Source: [src-tauri/src/chatgpt/plan.rs](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/src-tauri/src/chatgpt/plan.rs)

## F13 연결·모델 및 text 시험

- 업무 UI: AiSettings / ChatGptSettings
- 입력·개인정보/첨부: 키는 clipboard→Main/vault, 모델·상태; text시험은 단일 prompt
- Renderer/Preload/Main/Service: p2:ai:status/connectFromClipboard/restore/selectModel 등, p2:chatgpt auth/model
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: catalog/auth 요청은 content generation과 별도; key는 기존transport 전용
- 응답 검토·저장: 실제 생성 확인 성공과 연결됨 구분
- 02 제한과 사용자 영향: API/ChatGPT 인증·모델 설정 유지; generate를 쓰는 text시험만 HOLD
- 입력별 위험 제안: 인증정보는 credential 전용경로, prompt에 넣으면HIGH
- 복구 정책/권한: 기존credential보존, 시험도 정책하에 명시사용자요청/합성검증
- 고정 Source: [electron-p0/main/ai-service.ts](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/electron-p0/main/ai-service.ts)

## F14 Tauri 별도 host AI

- 업무 UI: src/ai/aiConnectionService / ChatGptConnectionContext
- 입력·개인정보/첨부: 해당 기존 UI의 text prompt/계정
- Renderer/Preload/Main/Service: invoke generate_ai_text → ai_generation.rs; ChatGPT invoke → plan.rs
- Context: 기존 Electron P0App mainFrame 공유; Main sender/frame/url 검증. F14는 별도 Tauri host.
- 실제 Provider payload: 별도 Rust Provider request; Electron AiSafetyAuthority를 통과하지 않음
- 응답 검토·저장: 기존 host의 검토/문서 경로
- 02 제한과 사용자 영향: 02 Electron gate가 자동 적용된 경로 아님
- 입력별 위험 제안: 입력별 정책 필요, 전제품적용완료 아님
- 복구 정책/권한: 초기03 Electron기능복구 범위와 구분; 별도host적용은후속승인
- 고정 Source: [src-tauri/src/ai_generation.rs](https://github.com/school-health-hub/BOGUNON_DESK/blob/3e05b49ef1c4633d924b0114ed470ac70395efe1/src-tauri/src/ai_generation.rs)

