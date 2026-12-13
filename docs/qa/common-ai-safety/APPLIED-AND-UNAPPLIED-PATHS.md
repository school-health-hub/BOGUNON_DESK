# 적용 상태

| 경로 | 상태 | 경계/후속 영향 |
|---|---|---|
| 공문작업실의 명시적 '공통 안전 텍스트 요약' API Key 경로 | 적용: 제한된 공용 필드 정책 | 실제 AiService/Preload/IPC/네트워크 builder/기존 parser/기존 업무 검토·Store |
| OpenAI/Gemini의 이 안전 operation | 실제 구현, 합성 검수 | 기존 Provider만. Gemini body builder도 같은 승인 hash 검증. 실제 API/계정 품질 NOT RUN |
| 일반 공문 AI 요약/create/revision 및 기존 이미지 OCR 분석 UI | 기존 계약 유지·후속 적용 필요 | 새 경로의 보호가 legacy 모든 prompt를 보호하지 않음 |
| ChatGPT Service/record-helper | 기존 계약 유지·후속 적용 필요 | 계정/runner payload와 account scope adapter 검증 필요. 이번 safe operation의 ChatGPT는 HOLD |
| 보건소식지 text/image/composition | 기존 consent/asset 계약 유지·후속 적용 필요 | payload 전체 결합·이미지 검사 추가 검토 |
| Purchase 이미지 AI | 기존 계약 유지·후속 적용 필요 | 별도 이미지 보호 검증 없이 이 정책을 재사용했다고 주장하지 않음 |
| AiTools Finder/newsletter/legacy official-document | 기존 계약 유지·후속 적용 필요 | 모든 기능을 비활성화/재설계하지 않음 |
| 새 안전 경로의 이미지/첨부 원본 | HOLD | 검사 불가 차단, 사용자 승인 강제 전송 없음 |
| 수다리 AI 4종/비AI Skill Engine | N/A: 승인 Base에 없음 | 수다리 브랜치 미이식. 기존 브랜치 HOLD 유지; 후속 통합 필요 |
| 기존 업무/일정/문서 저장 | 유지 | 자동 저장 없음, 기존 사용자 최종 확인 경로. 신규 DB/일정 엔진 없음 |
