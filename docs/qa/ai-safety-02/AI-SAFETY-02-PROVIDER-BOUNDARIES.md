# Provider별 실제 경계와 payload 결합

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

## 조사한 실제 경로

| 경로 | 실제 실행 경계 | 현재 A/B 차이·통합안 |
| --- | --- | --- |
| Electron OpenAI API | AiService → generateAiText → aiJson → Main aiSession.fetch | A prompt 결합, B beforeSend URL/body 결합; B를 최소 기준으로 실제 fetch bytes 검증 |
| Electron Gemini API | 동일 함수 → generateContent URL → aiSession.fetch | 같은 authority, Provider adapter별 고정 URL/body |
| Electron ChatGPT | ChatGptService → chatgpt-process runner → tools/chatgpt-auth-cli → Rust chatgpt/plan.rs PlanTransport::send → reqwest builder.send | A prompt+session gate만, B 미적용; 최종 Rust 경계 증명 전 HOLD |
| Tauri API | src/ai/aiConnectionService.ts invoke → src-tauri/src/ai_generation.rs | Electron authority 밖; 기존 계약 유지/후속 적용 |
| Tauri ChatGPT | invoke → chatgpt/plan.rs | 별도 호스트 경계, Electron 적용으로 PASS 금지 |
| 이미지·뉴스레터·구매 | ai-image-network/newsletter-ai-image 및 기존 별도 경로 | 본문 외 이미지 및 tool별 정책 필요, 초기 미적용 |
| 모델 조회/인증 | discoverAiCatalog/models, 기존 credential/auth 경로 | 생성 payload와 구분; 테스트도 실제 계정 없이 합성 |

## 기존 API wire 형식

OpenAI: `POST https://api.openai.com/v1/responses`, body `{model, input: prompt}`.

Gemini: `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`, body `{contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.2}}`.

기존 aiJson은 Authorization 또는 x-goog-api-key, credentials omit, redirect error 및 AbortSignal을 사용한다. key를 새 저장소로 옮기지 않는다. API Provider는 실제 기존 openai/gemini만 대상으로 하며 새 Provider를 만들지 않는다.

통합 adapter는 기존 body builder를 사용해 method/URL 및 UTF-8 JSON body를 한 번 생성한다. authority는 이 값과 operation/owner/account/policy/attachments를 결합한 envelope를 승인한다. actual fetch는 승인된 URL과 동일 body bytes를 사용한다. hash 비교 callback 이후 재직렬화·mutation 가능한 참조를 재사용하지 않는다. model은 기존 validModel 및 연결의 실제 모델과 일치해야 한다. endpoint allowlist/redirect error를 유지한다. 인증 header 자체는 preview/hash 공개 자료에서 제외하되 credential account generation과 실제 사용 계정의 일치를 dispatch에서 확인한다.

현재 고정 시스템/지시문도 prompt에 포함되므로 digest 대상이다. 승인 이후 도구 호출, 대화 이력, 원문, 추가 context를 삽입하지 않는다. 향후 별도 system field나 tools가 필요하면 정책/version과 미리보기·acceptance가 함께 변경되어야 한다. provider 자동 fallback/재시도는 없다.

## ChatGPT 완료 조건

실제 Rust plan.rs의 generate body는 `{model,input:[{role:'user',content:prompt}],store:false,stream:true}`이고 URL은 `https://api.openai.com/v1/responses`다. PlanTransport가 bearer를 붙이고 `.json(value)` 후 `builder.send()`한다. JS runner DTO는 이 최종 값과 같지 않다. 따라서 runner 호출 인자 digest만으로 완료 판정 불가다.

후속 안은 기존 helper가 실제 ApiRequest의 method/URL/직렬화 body/account generation을 전송 전에 Main에 제시하고, Main authority가 동일 envelope를 검증·한 번 소비한 dispatch permit에만 실행하도록 하는 handshake다. helper는 승인 authority를 별도로 만들지 않는다. 인증 refresh/account 변경은 기존 permit 무효화 후 새 검토다. helper version, 프로토콜 무결성, final body 불변성, 취소·late result까지 검증해야 한다. 기존 helper와 저장 구조에 미치는 영향은 별도 승인 대상으로 명시한다. 이것을 02A에서 구현하거나 실제 helper 프로그램을 실행하지 않았다.

이 handshake/동등한 최종 경계 보장이 승인·구현·합성 검수되기 전, 보호 대상 ChatGPT operation은 미지원/HOLD로 표시한다. 기존 비대상 ChatGPT 기능 전체를 임의 비활성화하지 않으며 안전 적용 밖임을 명시한다.

## 후속 합성 검수

실제 Main/preload/Renderer/service로 OpenAI/Gemini 최종 fetch 경계에 합성 응답을 넣는다. unguarded global fetch/electron session/net/http/https를 deny하고 차단 canary로 guard가 실제 동작함을 입증한다. catalog 합성 호출과 생성 합성 호출을 분리 계수한다. native Rose는 합성 port가 아닌 실제 창 승인/거부/취소/만료를 별도 검수한다. 외부 AI request 0과 합성 요청을 구분한다. 이번 02A에서는 Provider 경로를 실행하지 않았다.
