# PROVIDER-STATE-CONTRACT

기준 제품은 BOGUNON DESK 2.0.0-beta.22 `fce5267497bb34a2a4c71d40db613a39365550a4`다. 이 문서는 SUDARI-AI-02A/UX-03의 공용 UI·IPC 계약과 AI-02B/AI-SAFETY-05의 접점을 정의한다. 기존 ChatGPT 생성 차단을 유지한다.

## 1. 소유권과 타입

기존 `AiProvider`는 API Key 연결용 `'openai' | 'gemini'` 범위를 유지한다. 수다리 표시 경계에서만 `SudariProviderId = AiProvider | 'chatgpt'`를 사용한다. 표시명은 `ChatGPT 계정`, `OpenAI API`, `Gemini API`다. `AiStatus`와 `ChatGptStatus`는 각 서비스가 소유한다. 수다리는 두 타입의 제한된 읽기 결과를 투영한다. 별도의 인증 엔진, credential vault, 모델 catalog 또는 생성 Provider를 만들지 않는다.

공용 DTO 정의 위치는 `electron-p0/low-writer-protocol.ts`다. 세 제공자 행은 제공자별로 고정 순서로 반환한다. 아래 타입은 전송 계약을 나타낸다.

```ts
type SudariProviderId = AiProvider | 'chatgpt';

type SudariProviderState = Readonly<{
  id: SudariProviderId;
  auth: 'disconnected' | 'connecting' | 'authenticated' | 'expired' | 'error';
  plan: 'not-applicable' | 'unknown' | 'not-granted' | 'granted';
  model: string | null;
  execution: 'unavailable' | 'ready' | 'blocked';
  reason: null | 'NOT_CONNECTED' | 'CONNECTING' | 'PLAN_REQUIRED' |
    'MODEL_REQUIRED' | 'LEGACY_BLOCKED' | 'AUTH_EXPIRED' | 'USAGE_LIMIT' |
    'RATE_LIMIT' | 'CONNECTION_ERROR' | 'BUSY';
}>;
```

- `auth`는 연결/인증 상태다. `authenticated`는 서비스가 인식한 연결 및 로컬 상태를 표시하며, 실제 호출 성공·실시간 자격증명 유효성·구독 한도 충분을 의미하지 않는다.
- `plan`은 ChatGPT의 부여 상태다. `planUsageEnabled`가 참일 때 `granted`다. 연결된 계정의 권한 부족을 서비스가 확인한 경우에만 `not-granted`를 사용한다. 조회 중·재인증·전송 오류 등에서 효과적인 권한이 확인되지 않으면 `unknown`이다. API 두 경로는 `not-applicable`이다.
- `model`은 기존 서비스의 현재 선택 모델이다. ChatGPT 모델은 현재 계정 catalog에 포함된 경우만 표시한다. 토큰, 키, 계정 ID·이메일, 내부 오류나 raw 응답은 반환하지 않는다.
- `execution: ready`는 수다리가 선택된 경로에 **실행을 요청할 수 있음**을 뜻한다. 실제 요청은 Main의 기존 Skill, owner/frame, generation, 승인, 안전 및 종료 검사를 통과해야 한다.
- `blocked`는 제품 정책 차단이다. `unavailable`은 연결·권한·모델·사용량·오류·진행 중 상태다. `ready`에서는 `reason:null`이다. `LEGACY_BLOCKED`는 실제 Main 계약에서 유지하며 Renderer 값으로 해제할 수 없다.

## 2. Main IPC 및 Preload

기존 고정 Preload `window.writer.status/execute/navigate/cancel` 및 `p2:low-writer:*` 채널을 유지한다. 수다리 전용 status에 `providers: readonly SudariProviderState[]`를 추가한다. 기존 `connected/provider/model/imageModel/assistantNotice` 필드는 유지한다. 일반 LOW writer의 상태와 요청 형식은 기존과 같다.

수다리 상태는 Main에서 이미 확보한 `AiService.status()`와 `ChatGptService.status()` 또는 서비스의 snapshot으로 작성한다. ChatGPT 상태 새로 읽기는 로컬 helper의 `state` 범위다. 상태 확인으로 로그인, 모델 조회, 토큰 갱신, 외부 생성 또는 과금 요청을 유발하지 않는다. 상태 오류가 발생하면 오류 상태를 투영한다. 연결이 없다고 단정하거나 다른 Provider를 대신 선택하지 않는다.

수다리의 기존 execute 객체에 `provider: SudariProviderId`를 명시한다. `brief/month/schoolType`과 나머지 기존 IPC 검증은 유지한다. Main은 수다리에 대해 누락·미지의 Provider를 거부하고, 기존 owner/frame·LOW generation·앱 상태 검증 후 실제 선택과 현재 실행 경로의 일치를 확인한다. OpenAI와 Gemini는 활성 API credential의 제공자가 요청과 같은 경우에만 기존 `AiService.lowExecute`에 전달한다. ChatGPT 선택은 AI-02A 및 UX-03에서 해당 경로의 `LEGACY_BLOCKED`를 반환한다. ChatGPT를 고른 요청이 활성 API Key 경로로 흘러가는 경우는 허용하지 않는다.

설정은 기존 `navigate('settings')`, 업무는 `navigate('tasks')`를 사용한다. 수다리 Preload에는 임의 IPC·OAuth·credential 편집·모델 강제 선택 권한을 추가하지 않는다. MITM 성격의 토큰 재사용 및 비공식 전송 우회도 제공하지 않는다.

## 3. 선택 및 변경

수다리의 선택은 창 수명 동안 유지하는 사용자 선택이다. 선택 자체는 기존 설정, 저장된 credential·모델이나 API 과금 계약을 변경하지 않는다. 아무 경로도 연결되지 않았거나 복수 경로가 연결돼 있으면 첫 실행에서 명시 선택을 받는다. 단일 알려진 연결을 기본으로 보여줄 수 있으며, 전송 때 선택한 경로를 명확히 표시한다.

상태 갱신에서 기존 선택을 자동으로 다른 경로로 바꾸지 않는다. 현재 선택한 경로가 끊겼거나 차단돼도 선택과 초안을 유지하고 상태를 안내한다. 실제 실행 중에는 Provider 선택을 잠근다. 취소 후 선택을 변경할 수 있다. 계정·Provider·모델 변경은 기존 generation·owner 조건을 통과한 새 실행으로 검증한다. 이전 승인·응답을 다른 경로에 재사용하지 않는다. OpenAI와 Gemini 동시 credential을 추가 저장하는 기능은 이 계약에 포함하지 않는다.

## 4. 상태 우선순위와 화면 표시

| 조건 | 화면 문구 예시 | 실행 |
| --- | --- | --- |
| 연결 없음 | 연결 방식 선택 | 불가 |
| 로그인·확인 진행 중 | 연결 확인 중 | 불가 |
| ChatGPT 로그인 완료, 생성 HOLD | ChatGPT 로그인 완료 · 생성 보류 | `blocked / LEGACY_BLOCKED` |
| ChatGPT 권한 부족 | 로그인 완료 · 플랜 사용 권한 없음 | `blocked / LEGACY_BLOCKED`가 실제 생성 게이트이며 권한 부족은 `plan`으로 함께 표시 |
| 권한 확인, 모델 미조회 또는 없음 | 플랜 권한 확인 · 모델 확인 필요 | 실제 차단 사유 유지 |
| 실행 가능 | 선택한 Provider · 사용 가능 | Main 승인 경로로 요청 가능 |
| 인증 만료 | 다시 로그인해 주세요 | `unavailable / AUTH_EXPIRED` |
| 플랜 사용량 한도 | 플랜 사용 한도에 도달했어요 | `unavailable / USAGE_LIMIT` |
| 일시 요청 제한 | 잠시 뒤 다시 시도해 주세요 | `unavailable / RATE_LIMIT` |
| 연결 또는 모델 조회 오류 | 연결 상태를 확인해 주세요 | `unavailable / CONNECTION_ERROR` |
| Busy | 확인 또는 처리 중 | `unavailable / BUSY` |

연결·실행 상태를 짧게 표시하고 필요하면 연결 설정을 제공한다. 실제 서비스가 관측하지 못한 오류를 진단 문구에서 단정하지 않는다. 현재 분류가 사용량 한도와 rate limit을 하나로 반환하면 확인 가능한 범위에서 일반 제한으로 안내하며, 원인을 구분할 수 있을 때만 상세 문구를 사용한다. 일반 업무 알림 및 수다리 업데이트 안내는 Provider 상태나 생성 경로를 호출하지 않는다.

## 5. AI-02B / AI-SAFETY-05 인계 기준

이 상태 계약으로 ChatGPT 실행 권한이 열리지 않는다. Cloud A의 후속 작업은 기존 인증·저장·모델 조회·transport를 재사용하면서, 선택한 계정·세대 및 실제 URL/method/body·승인 만료·일회성·취소를 단일 Main 권한과 최종 Rust 경계에 결합하는 별도 범위다. 공식 ChatGPT 플랜 공유 적격성, 안전 경계 합성 검수 및 별도 실행 승인이 확정돼야 운영에서 `chatgpt / ready`를 반환할 수 있다. Renderer에서의 해당 상태 검수는 합성 fixture를 사용한다.

[고정 제품 Source](https://github.com/school-health-hub/BOGUNON_DESK/tree/fce5267497bb34a2a4c71d40db613a39365550a4) · [ChatGPT 기존 차단](https://github.com/school-health-hub/BOGUNON_DESK/blob/fce5267497bb34a2a4c71d40db613a39365550a4/electron-p0/main/chatgpt-service.ts#L60)
