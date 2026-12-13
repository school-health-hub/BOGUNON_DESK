# 파일·함수 채택 및 폐기 행렬

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

아래는 고정 A/B Source 조사에 근거한 02B 예상 변경 범위다. “채택”은 해당 계약의 검토 후 재사용이며 원본 branch 수정 또는 기계적 복사를 뜻하지 않는다.

| 파일 / 함수 | 선택 | 이유 및 회귀 영향 |
| --- | --- | --- |
| A main/common-ai-safety.ts CommonAiSafety | 사용하지 않음 | 별도 승인 Map 제거; authority 중복 금지 |
| B main/ai-safety/requests.ts AiSafetyRequests | 공통 구조로 재설계 | consume/owner/hash 재사용, lifecycle와 Main 승인 일원화 |
| B ai-safety/privacy.ts prepare/검증 함수 | B 구조 채택 | 유한 문법·재검사 유지; 원문·후보 분리 및 증거 검증 추가 |
| B ai-safety/protocol.ts enum/TTL/operation | 공통 구조로 재설계 | 기존 enum 불변; authority transport와 순수 정책 타입 분리 |
| B ai-safety/official-analysis.ts parser | B 구조 채택 | 기존 image parser 이동 출처 보존, Main에서도 사용 |
| B ai-safety/response.ts validate 함수 | B 구조 채택 | 근거/날짜 검증; 의미 정확성 한계 표시 |
| main/ai-service.ts generate/run + B prepareSafe/executeSafe | 공통 구조로 재설계·직접 충돌 | approval state는 authority로 이동; 기존 인증/취소 runner 재사용 |
| renderer/official-document/OfficialAiWorkflow.tsx | 공통 구조로 재설계·직접 충돌 | A 기존 진입점과 B 구조화 결과, dirty/epoch/검토 흐름 통합 |
| B SafeOfficialSummary.tsx | 공통 구조로 재설계 | 중복 요약 입구 제거; 기존 workflow의 전송 후보 패널로 통합 |
| main/rose-confirmation.ts showRoseConfirmation | A 구조 채택 | AbortSignal과 parent-close, escaped preview, navigation 차단 유지 |
| main/main.mts reviewSend/available | A 구조 채택 후 공통 연결 | Main 창 owner 및 종료 상태 연계; 최신 C01과 별도 충돌 검토 |
| main/ai-network.ts buildAiTextPayload/generateAiText/aiJson | B 구조 채택 후 최종 경계 강화 | 한 번 직렬화한 URL/body 실제 fetch 직전 검사; catalog와 생성 구분 |
| main/chatgpt-service.ts generate | 공통 구조로 재설계·후속 적용 | A lifecycle 참고, runner DTO 검증만으로 안전 완료 불가 |
| main/chatgpt-process.ts 및 Rust chatgpt/plan.rs | 후속 적용 대상 | 실제 PlanTransport에서 결합 필요; 초기 안전 ChatGPT HOLD |
| electron-p0/protocol.ts | 공통 구조로 재설계 | typed operation API, 임의 prompt/boolean 승인 금지 |
| preload/preload.cts | 공통 구조로 재설계 | production fixed channels; 원시 invoke/토큰 발급 권한 없음 |
| ai-failure.ts safeAiFailure | A 구조 채택 후 reason 통합 | D02 외형 유지, B error.safetyCode 중복 제거 |
| renderer/.../imageAnalysis.ts | B 구조 채택 | 순수 parser re-export; 이미지 원본 전송 계약과 혼동 금지 |
| src/components/desktop/OfficialDocumentAiConfirmation.tsx | 공통 구조로 재설계 | B safetyCode 대신 단일 D02 reason 소비 |
| src/official-document/summaryExtractor.ts | 기존 Base 유지 | 로컬 value/evidence 후보만 사용; 보안 판정 권한 없음 |
| summaryToQuickAddDraft.ts parseExplicitOfficialDocumentDate | 기존 Base 유지 | 명시 절대 날짜 검사 재사용; 연도 추정 금지 |
| 기존 OCR/official-document-files/official-images | 기존 Base 유지 | 로컬 처리 재사용; 원본 외부 전송 금지 |
| AiVault/Provider 인증/자격증명 저장 | 기존 Base 유지 | 새 인증·Provider 생성 없음 |
| Task/Calendar Store, Workspace adapter, 등록·편집·저장 UI | 기존 Base 유지 | 사용자 확인 이후 기존 저장만; D01 보호 유지 |
| newsletter/finder/purchase/image 및 Tauri AI 경로 | 후속 적용 대상 | 안전 적용으로 자동 간주 금지; legacy matrix 참조 |
| A/B QA 파일 | 비교 근거로 보존 | 개수 합산 없이 동등 acceptance 재작성, 기존 실패 기대값 유지 |
| SUDARI Registry/Engine/Permission Gate | 기존 Base 유지·후속 적용 | Base에 없으면 이식하지 않음; 4종 HOLD |

예상 신규 파일은 단일 authority, operation registry, Provider envelope adapter, lifecycle/diagnostic 계약 테스트다. 이름과 분할은 02B 승인 후 확정한다. 별도 개인정보 시스템·AI 엔진·Task DB를 만들지 않는다. 직접 충돌 2개 외에도 IPC schema, 승인 시점, response metadata, dirty state, requestId가 의미상 충돌한다.
