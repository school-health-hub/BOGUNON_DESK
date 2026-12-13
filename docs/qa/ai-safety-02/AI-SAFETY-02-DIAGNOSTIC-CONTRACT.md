# D02 단일 오류 계약

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

A의 `diagnostic.reason`을 단일 세부 원인 위치로 채택한다. B의 `error.safetyCode`는 통합 schema에서 운영하지 않는다. 기존 D02 `diagnostic={code,stage,requestId,reason?}`의 code/stage/requestId 및 safeAiFailure allowlist 방식을 유지한다. reason enum 확장은 통합 구현 시 명시적 타입/consumer 검수 대상이다. 진단 ID는 Main에서 발급하고 prepare/approval/dispatch/response/registration까지 동일 실행 상관관계를 유지한다.

| 세부 원인 제안 | 기존 code / stage | 표시·처리 |
| --- | --- | --- |
| PRIVACY_BLOCKED / MASK_FAILED / POLICY_MISMATCH | INVALID_REQUEST / request | 원문 유지, 수정 안내, 강제 우회 없음 |
| UNSUPPORTED_INPUT / UNINSPECTABLE_ATTACHMENT | INVALID_REQUEST / request | 지원 범위/첨부 제외 안내 |
| APPROVAL_MISSING / APPROVAL_EXPIRED / APPROVAL_REUSED | INVALID_REQUEST / request | 새 후보와 승인 필요 |
| RENDERER_CHANGED / OWNER_CHANGED / ACCOUNT_CHANGED | INVALID_REQUEST / request | 현재 owner로 재준비 |
| PROVIDER_CHANGED / MODEL_CHANGED / PAYLOAD_CHANGED | INVALID_REQUEST / request | 실제 전송본 재검토 |
| SHUTTING_DOWN | CANCELLED / request | 종료 준비 중 신규 실행 차단 |
| CANCELLED | CANCELLED / request | 기존 자료 유지; 이미 전송분 회수 불가 |
| DUPLICATE_REQUEST | BUSY / request | 기존 실행 보존 |
| provider 인증/한도/네트워크/timeout | AUTH/LIMIT/NETWORK/TIMEOUT / 기존 stage | 기존 D02 메시지, 자동 재시도 없음 |
| RESPONSE_SCHEMA | RESPONSE_FORMAT / response | 기존 입력·결과 보존 |
| EVIDENCE_MISMATCH | EVIDENCE_MISMATCH / evidence | 검증 사실로 표시 금지 |
| DATE_VALIDATION_FAILED | INVALID_REQUEST / request 또는 EVIDENCE_MISMATCH / evidence | 입력 거부와 응답 날짜 확인 상태 구분 |

잘못된 날짜 응답을 무조건 전 요청 실패로 만들 필요는 없다. 기존 B처럼 날짜를 비우고 needs-confirmation으로 분류할 수 있으면 typed validation result를 사용한다. 이 상태는 오류 reason과 중복 독립 schema가 아니라 정상 응답의 검토 metadata다. 필수 schema 오류는 실패한다.

Renderer는 unknown reason을 안전하게 일반 D02 메시지로 처리하며 원시 exception/message/body를 사용자 진단이나 일반 로그로 내보내지 않는다. 로그는 code/stage/requestId/허용 reason/상태·계수 등 allowlist만 사용한다. owner/account 식별자, payload digest, 원문, prompt, response, 파일 경로, token/key는 일반 로그 제외다. 합성 canary로 Main/Renderer/helper stderr 및 보고서까지 검사한다. 기존 진단 소비 코드와 Task registration 오류 contract 회귀를 필수로 둔다.
