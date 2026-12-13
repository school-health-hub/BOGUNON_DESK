# 단일 authority 유지와 기능별 권한 분리

> 03A 설계 제출 · 2026-12-13 UTC · 제품 구현·검수 결과가 아닌 후속 승인용 제안. 03B HOLD.

## 현재 Source와 최소 확장

현재 AiSafetyAuthority의 prepare/approve/request/consume/finish/cancel, Entry Map, ownerEqual, 연결 generation·TTL·AbortController를 유지한다. consume에 고정된 preparePrivateText/safeSummaryPrompt/공문 상수를 policy adapter 호출로 일반화하는 변경만 필요하다. 현재 공문 entrypoint와 정책은 호환 adapter로 그대로 남긴다. authority를 새로 작성하거나 LOW/MEDIUM/HIGH별 Map·엔진을 만들지 않는다.

제안 Main operation registry는 immutable policy 정의다. 필드: operation/purpose/version, 허용 context role/Provider, 입력 schema, 검사·최소화 함수, attachment 정책, 최종 envelope builder, risk/review 조건, 응답 validator, 결과 전달·저장 권한. registry와 context 권한 목록은 승인 authority가 아니다. 승인 상태·단일 소비는 기존 Entry Map 하나에만 있다.

`PolicyDecision` 제안 필드: Main에서 결정한 risk, policy/version, 검사 결과 근거, 허용 후보 digest, reviewMode, 금지 실행 권한, 만료/connection generation. Renderer가 이 객체나 risk/approved를 지정하지 못한다. Entry의 현재 SafetyPrepared literal type은 공통 내부 PreparedOperation union으로 확장하고 기존 공문 bridge에는 호환 view를 제공한다.

LOW: Main 정책 검증과 실제 사용자 요청을 확인한 뒤 authority가 request 전용 policy-authorized 상태로 전이한다. approvalSource=policy-user-request로 구분하고 native-review인 것처럼 기록하지 않는다. MEDIUM: 기존 Main Rose/실제 envelope 검토로만 승인 상태가 된다. HIGH/검사 미해결: 승인 상태 생성 불가. 어느 방식도 owner/frame/account/model/envelope/TTL/단일 소비를 제거하지 않는다. 계정/모델/내용 변경 시 새 policy decision이 필요하다.

## Main context와 capability

기존 P0App 한 Renderer는 공문/Record 원문과 뉴스레터/Finder AiAssistant를 함께 보유한다. 이 sender에 LOW operation 문자열을 허용하면 tool만 바꾼 우회가 재발한다. operation 이름·현재 route·숨긴 버튼은 권한 증거가 아니다.

추천은 조합형이다. 기존 privileged workspace는 로컬 자료와 MEDIUM typed operation을 유지한다. 개인정보 없는 새 작성 prompt 입력부만 기존 디자인을 재사용한 작은 WebContentsView 또는 child BrowserWindow로 분리한다. 별도 대형 보안 앱을 만들지 않는다. LOW context의 preload에는 필요한 typed 생성/cancel/status/결과 반환만 노출하고 원문/프로젝트 전체 읽기·학생자료·file/clipboard read·generic invoke·다른 context 열기/주입 권한은 제공하지 않는다. 독립 session/저장소, opener 차단, navigation/권한/네트워크 정책을 적용한다.

Main이 생성한 context record에 실제 WebContents/mainFrame identity, 역할, 허용 operation, 계정 generation, lifecycle generation을 결합한다. opaque capability handle이 있더라도 그 문자열만으로 권한을 주지 않는다. 요청마다 실제 sender/frame과 현재 account를 재검증한다. 자식 창에는 원문 prefill/context 데이터를 parent IPC로 전달하지 않는다. month/schoolType 같은 공개 enum 초기값만 Main에서 검증해 전달한다. parent가 LOW 요청 실행을 proxy하는 API를 두지 않는다. 기존 privileged context가 child의 권한을 대행하거나 재사용할 수 없어야 한다.

사용자가 LOW 입력부에 직접 붙여넣은 내용도 검사·재분류 대상이다. context 격리는 수동 개인정보 붙여넣기를 안전하게 만드는 기능이 아니며 미탐 위험을 제거하지 않는다. 렌더러가 악성 입력을 보내도 Main의 내용 검사와 최종 권한 검증을 통과해야 한다. 분리된 입력부 결과만 Main이 기존 작업창에 typed data로 반환하고 원본은 자식으로 보내지 않는다.

D01은 각 context의 독립 dirty registration을 기존 종료 registry에 연결한다. 한 context cleanup이 다른 원고를 clean으로 바꾸면 안 된다. Main 종료/업데이트 available, 승인 대기 취소·만료 창 종료, 응답 epoch 폐기는 그대로 유지한다. C01 등 Base 이후 변경은 별도 통합 승인 없이는 이식하지 않는다.

## 정확한 변경 책임

| 기존 위치 | 제안 변경 |
| --- | --- |
| main/ai-safety/authority.ts | 기존 lifecycle 유지, prepare/consume 고정 정책 부분을 registry adapter로 확장, LOW policy-authorized 전이 추가 |
| main/ai-safety/protocol.ts / protocol.ts | public typed operation 및 상태, 위험 결정은 Main 내부; 기존 safety API 호환 |
| main/ai-service.ts | blanket block을 context/operation dispatch로 치환, 기존 run/fetch/vault 재사용 |
| main/main.mts / preload/preload.cts | Main context 발급/취소·최소 bridge·실제 sender/frame gate |
| ai-network/newsletter-ai-text/newsletter-ai-image/ai-image-network | 실제 최종 bytes adapter 연결, late context 삽입 금지 |
| 기존 AiAssistant/NewsletterAiProductionPanel/OfficialAiWorkflow | 자연어 입력과 결과 검토 재사용, 필요한 입력부만 분리, 상태 안내 |
| chatgpt-service/process + Rust plan | 03에서는 보호 gate 유지, 실제 attestation은 05 |

명칭·파일 추가 분할은 후속 승인에서 확정한다. 한 구현 환경·한 authority·기능별 작은 변경을 원칙으로 한다.
