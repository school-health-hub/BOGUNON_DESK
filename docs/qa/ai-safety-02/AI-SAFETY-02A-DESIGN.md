# AI-SAFETY-02A 통합 설계

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

02A 설계 작성은 완료했고 통합 설계방의 검토를 요청한다. 제품 코드 변경, 신규 브랜치 생성, commit/push, AI 실행은 수행하지 않았다. C안에 따라 공통 승인 Base에서 단일 authority를 새로 구성하는 방식을 추천한다. 아래 이름 중 AiSafetyAuthority, ProviderEnvelope, operation registry는 **제안 이름**이다.

## Source와 조사 근거

| 구분 | 실제 제품 Source | 보존 HEAD |
| --- | --- | --- |
| 공통 Base | `99ed065f0c10de6381968906ed9be42034d18681` | D01/D02 기준 |
| A | `d8528c979f44d3af8cd3b29735a861ac8ff15dd8` | `9a5027530c191efee0bbee1afb56de3a08e6202d` |
| B | `c2bd1bc68468d2835b22730968eb3a53300654d1` | 원본 `a03609b5b4dcba545f647afcc1da161b217d0efe`, F `5e2ed1f933db0a0de2e34a524f3baf94a99341c3` |

실제 원격은 evidence/PREFLIGHT.json에 보존했다. A/B 변경 파일과 commit 이력, 기존 비교 보고서, 순수 개인정보 probe와 검증 audit를 함께 대조했다. Source별 고정 Git blob을 읽었으며 기존 테스트 숫자를 합산하지 않았다. 안정화 최신 HEAD는 `b5f69e8c41e3396204b9f104aa5e168a382a141d`이다. 여기에는 Base 이후 C01 다중 창 종료 lease 변경이 있으므로 Base를 자동 승격하거나 이를 이식하지 않는다.

A의 CommonAiSafety는 마스킹된 prompt와 owner/session/provider/model/purpose를 결합하고 Main Rose 및 AbortSignal을 연결한다. 실제 URL/body를 결합하지 않고 일반 prose의 사실성을 검증하지 않는다. B의 AiSafetyRequests는 유한 공용 항목과 실제 URL/body digest 및 구조화 응답 검증을 제공한다. 그러나 B의 승인 대기에는 A의 abort 가능한 Main 창 수명주기가 없고 legacy generate는 marker 없는 공문 요청을 허용한다. 어느 한 구현을 그대로 채택할 수 없는 이유다.

## 단일 실행 구조

```mermaid
flowchart TD
 I[기존 공문 입력·OCR·로컬 추출] --> L[로컬 후보와 원문 근거]
 L --> P[Main operation 정책 검증]
 P -->|실패| LOCAL[전송 차단·로컬 업무 계속]
 P --> E[기존 Provider adapter가 최종 URL/body 확정]
 E --> R[Main 실제 전송본 Rose 검토]
 R --> A[단일 AiSafetyAuthority 승인]
 A --> F[최종 경계 재검증·원자적 단일 소비]
 F --> S[기존 AiService · 합성 경계 검수]
 S --> V[Main 구조·근거·날짜 검증]
 V --> U[기존 결과 검토·업무 등록창·편집기]
 U --> SAVE[사용자 최종 저장]
```

authority 하나가 operation/policy, owner/frame/account generation, 후보 및 최종 envelope, 승인/TTL/단일 소비, 취소/available/정리, 응답 검증 및 진단을 소유한다. 기존 서비스는 인증과 Provider 실행을 재사용하는 executor다. A/B의 승인 Map 두 개를 병행하지 않는다. 순수 privacy/response 함수는 authority가 호출한다. Skill Permission Gate는 스킬 권한만 판단하며 전송 승인을 대체하지 않는다.

## 초기 적용 범위

공문 요약은 B의 세 업무와 세 방법·세 자료 및 검증된 절대 날짜만 전송한다. 원문은 로컬에 유지하고 Main이 제한된 projection만 생성한다. 일반 자유 문장, 기관명, 제목, 제출처, 설명, 이미지 및 첨부 원본의 외부 전송은 HOLD다. 공개 문서 표시도 이 제한을 해제하지 않는다. 실제 학교 공문 전체의 익명화를 보증하지 않는다.

로컬 summaryExtractor는 value/evidence를 생성할 수 있지만 제출처·연락처·자유 설명도 추출하므로 결과 전체를 전송할 수 없다. Main은 허용 enum과 절대 날짜를 원문 근거와 다시 비교한다. 정확한 허용 값이 없는 문서는 사용자가 일반 문장을 재작성하도록 강요하지 않고 로컬 정리·등록 흐름을 유지한다. 의미를 추측하여 enum으로 바꾸는 기능은 초기 범위에 없다.

## 보호와 완료 경계

D01 dirty 상태와 실제 저장 경로를 유지한다. D02 code/stage/requestId를 유지하며 reason 하나로 세부 원인을 통합한다. 승인 대기 중 취소/만료는 Main Rose도 닫아야 한다. 실제 fetch 직전 동일 envelope 검증과 승인 소비는 await 없이 한 번 수행한다. ChatGPT는 Rust의 실제 ApiRequest/PlanTransport까지 결합을 입증하기 전 안전 적용 HOLD다.

공문 안전 operation의 legacy 우회 차단은 독립 필수 gate다. marker나 Renderer의 operation 주장으로 보호 범위를 정하지 않는다. shared Renderer의 다른 자유 prompt endpoint가 같은 자료를 전송할 수 있으면 보호 완료를 주장하지 않는다. 자세한 라우팅 결정과 기능 영향은 LEGACY-ROUTING 문서에 명시한다.

## 제출 문서

- [Base 제안](AI-SAFETY-02-BASE-PROPOSAL.md), [채택 행렬](AI-SAFETY-02-ADOPTION-MATRIX.md)
- [Operation 정책](AI-SAFETY-02-OPERATION-POLICIES.md), [위협 모델](AI-SAFETY-02-THREAT-MODEL.md)
- [승인 계약](AI-SAFETY-02-APPROVAL-CONTRACT.md), [Provider 경계](AI-SAFETY-02-PROVIDER-BOUNDARIES.md)
- [응답](AI-SAFETY-02-RESPONSE-CONTRACT.md), [진단](AI-SAFETY-02-DIAGNOSTIC-CONTRACT.md), [Legacy](AI-SAFETY-02-LEGACY-ROUTING.md)
- [동등 검수 행렬](AI-SAFETY-02-ACCEPTANCE-MATRIX.md), [구현 계획](AI-SAFETY-02-IMPLEMENTATION-PLAN.md), [SUDARI](AI-SAFETY-02-SUDARI-RESUME-PLAN.md)

02B 착수에는 Base·브랜치·라우팅 영향 범위의 별도 승인이 필요하다. 이 제출은 그 승인을 요청할 수 있는 설계안이며 구현 착수 승인이 아니다.
