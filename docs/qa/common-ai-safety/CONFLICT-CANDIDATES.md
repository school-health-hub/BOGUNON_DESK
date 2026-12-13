# 안정화·수다리 충돌 후보 — 읽기 전용 조사

승인 Base 99ed065f. 착수 안정화 remote 02c9bedc438292b8961c179c797a7d26e8f8cb87는 참고 bc5e1bce 이후 이동했으며 종료/미저장 보호 관련 제품 변경도 포함. Base는 유지하고 코드를 가져오지 않았다. SUDARI Source c2bcb351/HEAD f0a084b3도 읽기만 했다.

| 영역 | 이번 변경 | 통합 시 확인 |
|---|---|---|
| AI protocol | protocol.ts의 선택적 ai.safety bridge/safetyCode; 새 ai-safety-protocol | legacy AiBridge fixtures와 기존 D02 diagnostic 하위 호환, SUDARI skill-protocol과 분리 |
| AiService | 공통 안전 authority와 prepare/approve/execute, 기존 connection lifecycle 무효화 | 기존 newsletter/Purchase/ChatGPT adapters, 동시 실행 및 cancel 소유권; 새 운영 계정 시스템 없음 |
| ChatGPTService/AiVault | 소스 무변경 | 후속 ChatGPT 안전 adapter는 기존 account scope/runner final payload 검증 필요 |
| AI network | 기존 generateAiText payload builder 추출·선택적 beforeSend | OpenAI/Gemini 실제 envelope 보존; 기존 인증헤더/오류/응답 제한 유지 |
| Main IPC | main.mts 기존 createAiHandlers loop를 그대로 사용 | 안정화 Main 종료 coordinator 변경과 새 안전 cleanup 연결을 통합 시 재검증 |
| production Preload | WorkBridge.ai.safety 고정 함수 추가 | 최신 안정화도 preload/palette 및 work-exit를 변경: 직접 텍스트 충돌 가능. 기존 IPC 노출을 삭제하지 않게 수동 확인 |
| OfficialAiWorkflow | 새 안전 텍스트 진입과 분류·dirty 집계, 기존 경로 유지 | D02 error metadata/state 및 기존 review/apply/cancel 회귀 |
| 공문 이미지/parser | pure parser를 official-analysis.ts로 이동·renderer 재수출 | 원래 이미지 입력/마스킹/OCR 무변경; parser import 재수출 유지 |
| 개인정보 | 기존 ai-privacy 재사용+공통 bounded-public 정책 | 기존 regex를 안전 증명으로 오인하지 않기, 파일/이미지는 HOLD |
| SummaryTaskReview/Task/Calendar | 소스 무변경 | 신규 안전 result의 검증된 title/deadline만 기존 후보로. 최신 안정화 TaskComposer/CalendarPanel/ExitGuard와 실제 종료 검증 필요 |
| D01/D02 | 보호 primitive/diagnostic 구조 유지 | Base 이후 안정화 work-exit/RendererExitGuard/UpdateWorkGuard 변경은 이 브랜치에 미적용. 전체 production 종료 PASS 주장 금지 |
| SUDARI Registry/Engine/DocumentReview/Permission Gate | Base에 없음, 이식 없음 | SUDARI Source의 실제 변경은 skills/engine·registry·skill-protocol·SkillPanel·DocumentReview·Sudari 메뉴/스타일. 이번 새 공통 모듈과 직접 겹치는 제품 변경 파일은 없으나 Base 계열 차이와 Main/Preload 연결을 통합 단계에서 확인 |

정확한 파일 목록은 STABILIZATION-CHANGED.txt / SUDARI-CHANGED.txt. 이는 승인 Base→현재 안정화 및 SUDARI 승인 Base83d4637→제품 Sourcec2bcb351의 읽기 전용 diff다. 신규 Provider/DB/일정엔진·강제 merge/cherry-pick 없음.

최종 보존 시 안정화는 외부에서 1aaf0744…로 다시 이동. 승인 common-ai-safety 원격도 별도 구현 9a502753/d8528c9로 이동하여 AiService/OfficialAiWorkflow 직접 충돌이 확인되었다. REMOTE-DIVERGENCE.md에 별도 기록. 원격 보존은 HOLD.
