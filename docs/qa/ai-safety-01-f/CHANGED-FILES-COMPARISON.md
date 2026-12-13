# 제품 변경 파일 비교

범위: Base→각 제품 Source, electron-p0/src/src-tauri/config. 테스트 파일을 별도 표시. 문서/QA script 증거는 아래 별도 raw 목록 참조.

| 경로 | A | B | 구분 |
|---|---|---|---|
| electron-p0/ai-failure.ts | 변경 | 무변경 | 독립 변경 |
| electron-p0/main/ai-network.ts | 무변경 | 변경 | 독립 변경 |
| electron-p0/main/ai-safety/official-analysis.ts | 무변경 | 변경 | 독립 변경 |
| electron-p0/main/ai-safety/privacy.ts | 무변경 | 변경 | 독립 변경 |
| electron-p0/main/ai-safety/protocol.ts | 무변경 | 변경 | 독립 변경 |
| electron-p0/main/ai-safety/requests.ts | 무변경 | 변경 | 독립 변경 |
| electron-p0/main/ai-safety/response.ts | 무변경 | 변경 | 독립 변경 |
| electron-p0/main/ai-service.ts | 변경 | 변경 | 직접 충돌 |
| electron-p0/main/chatgpt-service.ts | 변경 | 무변경 | 독립 변경 |
| electron-p0/main/common-ai-safety.ts | 변경 | 무변경 | 독립 변경 |
| electron-p0/main/main.mts | 변경 | 무변경 | 독립 변경 |
| electron-p0/main/rose-confirmation.ts | 변경 | 무변경 | 독립 변경 |
| electron-p0/preload/preload.cts | 무변경 | 변경 | 독립 변경 |
| electron-p0/protocol.ts | 무변경 | 변경 | 독립 변경 |
| electron-p0/renderer/official-document/OfficialAiWorkflow.tsx | 변경 | 변경 | 직접 충돌 |
| electron-p0/renderer/official-document/SafeOfficialSummary.tsx | 무변경 | 변경 | 독립 변경 |
| electron-p0/renderer/official-document/imageAnalysis.ts | 무변경 | 변경 | 독립 변경 |
| electron-p0/tests/ai-preload.test.ts | 무변경 | 변경 | 테스트 |
| electron-p0/tests/ai-safety.test.ts | 무변경 | 변경 | 테스트 |
| electron-p0/tests/common-ai-safety.test.ts | 변경 | 무변경 | 테스트 |
| src/components/desktop/OfficialDocumentAiConfirmation.tsx | 무변경 | 변경 | 독립 변경 |
