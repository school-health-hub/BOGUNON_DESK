# 최종 전송·승인·응답 계약

2026-12-13 UTC · AI-SAFETY-02 통합 독립 구현 · 합성 검수만 수행.

ProviderEnvelope는 URL과 직렬화 완료 body string이다. OpenAI는 /v1/responses의 model/input, Gemini는 models/{model}:generateContent의 contents/generationConfig를 기존 builder로 생성한다. 고정 prompt와 최소 후보, 시스템 지시문은 모두 body digest에 포함된다. tools/context/첨부를 나중에 추가할 경로가 없다. 실제 aiJson fetch 바로 전 synchronous callback에서 authority가 owner/frame/connection generation/Provider/model/TTL/available/URL/body/정책을 검증하고 approved→running으로 한 번 소비한다. 이 구간에 await는 없다. 실제 fetch는 동일 URL/body string을 사용한다. 인증은 기존 vault/서비스에서만 공급하며 미리보기에는 없다.

Main Rose는 최종 envelope와 Provider/model을 보여준다. 승인 Boolean은 native Main 창 내부 결정일 뿐 Renderer 입력이 아니다. Renderer에 승인 token은 주지 않는다. requestId만으로 권한을 얻을 수 없으며 실제 sender/frame/URL 및 Main 승인 state가 필요하다. 승인은 준비부터 120초, 승인으로 연장하지 않으며 monotonic 및 wall clock을 모두 검사한다. pending 최대16, 같은 owner의 재준비는 이전 요청 취소다. 완료/실패/취소/만료에 timer/payload/승인 state를 정리한다. tombstone은 content-free reason/id 최대128만 남긴다.

취소/만료는 AbortSignal로 실제 Main 창을 닫는다. Main 종료·업데이트 준비 callback은 aiService.cancel을 호출하고 available predicate는 신규 준비/승인/소비를 차단한다. 전체 production Main의 실제 quitting/installing/quitConsent OS 시나리오는 NOT RUN이며 Source 연결·단위 available gate와 Host 실제 취소/만료를 구분한다. 종료/업데이트 unavailable의 공통 reason은 SHUTTING_DOWN이다. 자동 retry/fallback 없음.

기존 공문 JSON parser를 Main에서 재사용하고 schema/type/필수 항목/크기/비정상 control 문자열/허용 action/근거/절대 날짜를 검사한다. raw byte 상한65536, parser 문자 상한60000이다. source-explicit / needs-confirmation / unknown 날짜를 구분하고 추정 날짜는 deadline을 비운다. 요약과 checks는 AI 미검증 분류이며 문자열 일치는 의미 전체 검증이 아니다. 명령·URL·코드는 React text/data로 표시하며 실행하지 않는다.

결과는 기존 검토·선택·등록 확인을 거쳐 기존 LocalTaskStore에 저장한다. 검토 이전 저장0을 Host에서 확인했다. 일반 Task Editor 전체를 새로 만들지 않았다. 기존 문서 편집 자동 변경 경로를 추가하지 않았다. D01 work guard는 safe pending/busy를 기존 aggregate에 연결한다. D02는 code/stage/requestId와 단일 diagnostic.reason만 사용한다. 임의 error.safetyCode는 제거했다.
