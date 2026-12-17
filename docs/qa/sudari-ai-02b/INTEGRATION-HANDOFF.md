# SUDARI-AI-02B / AI-SAFETY-05 독립 검수 인계

종합 **PARTIAL**. Main 승인 → Rust 합성 PlanTransport 경계는 **PASS**다. 공식 플랜 사용 적격성과 제품 경로 활성화는 **HOLD**다.

| 항목 | 기준 |
| --- | --- |
| Provider 계약 | 4b3a924a16a68cb1d1b13eb70d662c43a2382246 |
| 02A/UX-03 상속 | 제품 d94e1c30e0db022474c02c625deca653e9064b3a 및 검수 108fbb7be141e88fb053a64afafa94d059e36806 |
| 독립 브랜치 | fix/sudari-ai-02b-safety-05 |
| 독립 변경 Source | 62d3d5ce2916f91156b84bf9d5cd77ff95ebc10e |

기존 `SudariProviderId`, `SudariProviderState`, low-writer IPC, 사용자 선택 및 fallback 금지 계약은 그대로 상속했다. 02A의 17개 집중 결과와 Linux Electron 화면 증거를 재사용했다. [Provider 계약](https://github.com/school-health-hub/BOGUNON_DESK/blob/4b3a924a16a68cb1d1b13eb70d662c43a2382246/PROVIDER-STATE-CONTRACT.md) · [02A 증거](https://github.com/school-health-hub/BOGUNON_DESK/tree/108fbb7be141e88fb053a64afafa94d059e36806/docs/qa/sudari-ux-03)

## 검증 경계

1. 기존 단일 `AiSafetyAuthority`에서 수다리 LOW 텍스트만 ChatGPT 후보로 준비한다. 목적지와 본문 스키마를 고정하고, 기존 개인정보 검사·owner/frame·계정 ID 및 generation·모델·승인 유효기간 및 일회성 소비를 적용한다. 기존 API 등 다른 경로를 그대로 유지한다.
2. Main 전용 `withSudariChatGptApproval`이 승인된 UTF-8 bytes, body SHA-256, HTTP method/URL, 요청 ID, 계정·generation·모델 및 만료를 고정한다. 외부 취소를 권한 폐기와 결합하고, 취소·계정 변경 뒤 도착한 결과는 폐기한다.
3. Rust 합성 경계는 전송 직전에 계정·generation·모델·URL·method·body digest와 허용된 Responses 스키마·만료·취소를 대조하고 승인 슬롯을 한 번만 소비한다. 동일한 JSON bytes를 기존 `PlanTransport` 요청으로 넘긴다. Main 테스트가 만든 UTF-8 fixture를 Rust 테스트가 읽었고, 가짜 전송 객체에서 원본과 바이트 일치 및 1회 dispatch를 관측했다. 변조와 재사용은 호출되지 않았다.

Rust 검증은 `cfg(test)`로 격리했다. 위 시험은 최종 요청 구성까지 검증했으며, 실제 Main↔CLI 인증 채널이나 HTTP 요청을 호출하지 않았다. 본문 해시는 메시지 무결성 비교에 사용한다. 발신자 신원 인증이나 별도 helper 프로세스 간 재생 방지를 제공하는 증거는 아니다.

## 검수 및 운영 게이트

| 범위 | 결과 |
| --- | --- |
| Main TypeScript | PASS |
| 승인·Common AI Safety·Preload 집중 | 117 PASS |
| Rust 새 경계 | 2 PASS, Main 생성 fixture 사용 |
| 기존 ChatGPT 서비스 성공 기대 4건 | 기존 FAIL. 동결 02A 기준에서도 동일 4건 및 비동기 rejection 1건 재현. 생성 HOLD와 충돌하는 테스트 기대는 유지 |
| 실제 이용 적격성 | UNKNOWN. OpenAI Developers의 공식 Models and Inference 요청은 HTTP 403 |
| 운영 Main→ChatGPTService→Rust 승격 | HOLD. 기존 제품 IPC와 CLI에 새 실행 권한을 제공하지 않음 |
| 전체 Tests TypeScript, Windows·실계정·실제 AI | 이 단계에서 NOT RUN |

후속 활성화에 필요한 조건은 공식 배포 적격성 확인, 기존 `ChatGptService`/소유 CLI에 인증된 일회성 handoff 연결, credential 갱신·계정 교체와 독립 helper 재실행 사이 재생 방지, 실제 socket dispatch 직전의 최신 권한 및 취소 확인이다. 이 항목은 합성 슬롯 통과만으로 승인할 수 없다. 설계 변경 후 기존 보존 승인 절차를 거쳐 별도 실제 계정 검수를 결정한다. [OpenAI 확인 대상](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)

beta.22 RC, 학교 PC, 워드마크 승인 상태, 실제 AI 호출 0회, 최종 통합·패키징·공개 배포 및 운영 업데이트 HOLD를 보존했다.
