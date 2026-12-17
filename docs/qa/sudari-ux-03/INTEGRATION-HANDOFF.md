# SUDARI-AI-02A / SUDARI-UX-03 통합 인계

독립 브랜치 `fix/sudari-provider-brand` · beta.22 기준 `fce5267497bb34a2a4c71d40db613a39365550a4` · 제품 후보 `d94e1c30e0db022474c02c625deca653e9064b3a`.

## Provider 계약과 공통 변경

[고정 계약 커밋](https://github.com/school-health-hub/BOGUNON_DESK/blob/4b3a924a16a68cb1d1b13eb70d662c43a2382246/PROVIDER-STATE-CONTRACT.md)의 접점을 실제 코드에 적용했다. `main.mts`가 기존 ChatGPT 상태 읽기를 수다리에 넘기고, `sudari-provider-state.ts`가 기존 `AiStatus`와 `ChatGptStatus`를 자격증명 없는 세 행으로 투영한다. 상태 조회는 ChatGPT 로컬 계정 상태만 읽는다. 별도 인증, catalog 조회, 실제 생성 및 과금 호출을 시작하지 않는다.

기존 `p2:low-writer:status/execute/navigate`와 Preload를 유지한다. 수다리 상태는 `providers`를 추가하고, 수다리 execute는 `provider`를 명시한다. 기존 API Key 실행에는 Main에서 현재 제공자 일치를 먼저 확인한다. ChatGPT 경로는 선택하더라도 `LEGACY_BLOCKED`다. 일반 LOW 작성창, Common AI Safety, 기존 ChatGPTService와 Rust PlanTransport는 기존 코드 그대로다. 로그인된 ChatGPT와 API의 복수 연결에서 사용자가 선택하며, 선택 대상이 막히거나 끊겨도 다른 과금 경로로 자동 전환하지 않는다.

Cloud A의 AI-02B·AI-SAFETY-05는 이 상태 계약을 사용해 실제 선택 계정·세대와 승인된 최종 전송 경계 검증을 독립적으로 이어갈 수 있다. 연결/로그인 표시를 운영 생성 권한으로 해석하지 않는다. API Key 서비스는 기존 단일 활성 API credential이며 OpenAI·Gemini 키 동시 저장을 추가하지 않았다. API 서비스의 연결 DTO로 알 수 없는 요금·한도 원인은 임의 판정하지 않는다.

## 워드마크 및 라이선스

- [Pacifico 화면](screens/11-pacifico.png)
- [Delius Swash Caps 화면](screens/12-delius-swash-caps.png)

두 화면은 같은 로그인·생성 보류 조건과 오늘 업무 3건을 사용한 360×440 Linux Electron 캡처다. 글자 효과만 다르다. 손글씨 폰트는 QA 비교용으로만 저장했다. 제품 코드의 SUDARI 표시는 사용자 승인 전 기본 Pretendard로 표시한다. 기존 캐릭터 PNG 9개는 변경하지 않았고, 인사말에 기존 greeting 자산을 표시한다.

두 후보 폰트는 Google Fonts의 고정 리비전에서 받은 원본 파일이다. 각각 SIL OFL 1.1의 재배포·임베딩 조건 및 저작권을 확인했고 라이선스 문구를 함께 보존했다. Pretendard는 저장소에 이미 있는 원본과 OFL을 재사용한다. [Google Fonts 원본 리비전](https://github.com/google/fonts/tree/99c71a05dd6b9e1224bd42d3ecef52ad91f72f65/ofl)

## 집중 검수 및 증거

- 실제 Linux Electron 45.2.1의 격리 합성 창에서 제품 HTML과 기존 Preload를 사용했다. 미연결, ChatGPT 로그인·HOLD 및 실행 가능 합성 상태, OpenAI/Gemini, 복수 연결 선택, 인증 만료, 사용량 제한, 연결 오류, 생성 중/답변, 업무 알림을 관측했다. 화면마다 360×392 또는 360×440에서 잘림을 측정했다. 합성 실행 1회, 외부 요청 및 자동 fallback 0회.
- [기존 업데이트 카드](screens/13-existing-update-card.png)는 기존 컴포넌트를 Electron에서 합성 정적 상태로 표시했다. 동작 회귀는 별도 기존 Renderer 테스트에 포함되며, 실제 업데이트를 시작하지 않았다.
- Main·Renderer TypeScript와 집중 Vitest 17개 PASS. 전체 Tests TypeScript는 기존 개발 경로에 Playwright/패키징 타입 의존성이 없어 BLOCKED. 전체 빌드·Windows Native·실제 계정/AI 검수는 NOT RUN.
- 실제 화면 전체는 [screens](screens), 측정값은 [RESULTS.json](RESULTS.json)에 있다. 실행 스크립트는 `scripts/qa/sudari-ux-03/build.mjs`와 `host.ts`다.
- beta.22 학교 PC·동결 RC는 변경하지 않았다. 디자인 승인, 최종 통합, 제품 패키징, 실제 AI 호출 및 공개 배포는 HOLD다.
