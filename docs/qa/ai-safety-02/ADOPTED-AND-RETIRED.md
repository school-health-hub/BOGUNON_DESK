# 채택·폐기 및 실제 호출 경로

2026-12-13 UTC · AI-SAFETY-02 통합 독립 구현 · 합성 검수만 수행.

제품 Source `3e05b49ef1c4633d924b0114ed470ac70395efe1`, 승인 Base `99ed065f0c10de6381968906ed9be42034d18681`. 기계적 merge/cherry-pick 없음.

| 영역 | 실제 구현 |
| --- | --- |
| 단일 authority | main/ai-safety/authority.ts AiSafetyAuthority: Main owner/frame, 연결 generation, 120초, 승인 state, 동기 consume, 취소/정리 |
| B 개인정보·parser·response | 순수 함수 재사용; response byte/control 검증 추가, 일반 본문 허용 확대 없음 |
| B 최종 payload | ai-network buildAiTextPayload가 URL 및 한 번 직렬화한 body string 생성; aiJson 실제 fetch 바로 전에 consume |
| A Main Rose | rose-confirmation AbortSignal/parent close/escaped preview 재사용 |
| A available/수명주기 | Main quitting/installing/quitConsent gate, shutdown/update 시작 시 cancel; C01 이식 없음 |
| D02 | 기존 code/stage/requestId + diagnostic.reason 하나; error.safetyCode 타입/실행 경로 제거 |
| 기존 서비스 | AiService 인증/모델/fetch/run 재사용, ChatGptService 인증 유지 및 생성 진입 HOLD |
| 사용하지 않음 | A CommonAiSafety 및 B AiSafetyRequests authority는 새 Source에 존재하지 않음 |
| 기존 다른 승인 정책 | 뉴스레터 기존 코드 보존하되 공유 자유 생성 진입은 HOLD; 공문 authority로 중복 운영하지 않음 |

실제 제한 경로: 기존 OfficialAiWorkflow → SafeOfficialSummary → production preload safety.prepare/approve/execute → createAiHandlers sender/mainFrame/URL 검증 → AiService → 단일 authority → 실제 Main Rose → aiJson exact URL/body consume → 기존 fetch adapter → Main JSON parser/응답 검증 → 기존 SummaryTaskReview/등록 확인 → LocalTaskStore. 합성은 테스트 Host의 최종 fetch dependency에서만 주입하며 운영 코드에 테스트 우회 옵션 없음.

Task/Calendar store·AiVault·Provider 인증·버전·빌더·SUDARI 자산은 변경하지 않았다. source manifest 및 PROTECTED 참조.
