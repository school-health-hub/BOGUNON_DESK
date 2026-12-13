# 기존 회귀 실패 16건 분석 및 복구 gate

기존 Base 재현4 + 새 API 목록1 + 자유 생성 제한11 = 16개 실패다. 동일 번호의 독립 suite를 합산한 성능 점수가 아니다. 기존 확대 검사는 Base54/54, 02 Source43/54였다. 이번03A에서는 재실행하지 않았다.

## Base 재현4건

- B01: `does not duplicate an already committed task when its acknowledgement was lost` — 동일 Base재현 기존 workflow/Task selector 결함으로 분리. 새 기능 실패를 이 범주에 넣지 않는다.
- B02: `keeps backup-recovered storage read-only and never silently overwrites a conflicting existing ID` — 동일 Base재현 기존 workflow/Task selector 결함으로 분리. 새 기능 실패를 이 범주에 넣지 않는다.
- B03: `preserves prior proposal on cancelled, failed, or incomplete responses; keeps the API route` — 동일 Base재현 기존 workflow/Task selector 결함으로 분리. 새 기능 실패를 이 범주에 넣지 않는다.
- B04: `preserves review/current data on cancel or write failure and retries with the same ID` — 동일 Base재현 기존 workflow/Task selector 결함으로 분리. 새 기능 실패를 이 범주에 넣지 않는다.

## C01 — 새 API 목록 호환성 1건

`exposes only named AI operations, never token/key reads, URL, fetch or arbitrary invoke` (ai-preload.test.ts). Base의 정확한 7개 method 목록에 02의 optional ai.safety가 추가되어 실패했다. 추가 method가 있다는 사실만으로 보안 실패나 무조건 PASS라고 판단하지 않는다.

후속 검증: 모든 production AiBridge caller와 reflection/Object.keys 사용 조사 → 기존 method 시그니처/호출 channel/반환·오류/동결·sandbox 계약 확인 → 기존 업무 실제 정상 호출 → 새 typed safety/LOW 전용 bridge의 최소 권한과 임의invoke/keyread 부재 검증 → 공개 API 변경 검토 승인. 승인된 additive surface가 확인될 때만 계약 테스트 목록을 명시적으로 갱신하며, 과거 실패 기록을 보존한다. enumerable 숨김이나 assertion삭제로 피하지 않는다. 현재 조사에서 확인한 정확 목록 기대는 해당 테스트에 있으며, 외부 소비자 전체 호환성이 입증됐다는 뜻은 아니다. 03A 테스트 변경 없음.

## R01–R11 — 자유 생성 제한 11건

아래 “기대”는 복구 후 필요한 원래 동작이며 현재 PASS가 아니다. generic 기존 API의 native 검토 테스트는 privileged/MEDIUM 호환 경로로 유지한다. LOW 무추가승인 테스트는 별도로 추가해 두 정책을 혼동하지 않는다.

### R01 ai-service.test.ts

`never reads clipboard/fetches on status or denied consent; returns no key to Renderer`

- 기존 동작: API status/거부 시 clipboard·fetch0, 승인 후 생성·비밀키 반환 안함
- 현재 제한·사용자 영향: AiService.generate가 검토 이전 throw → 일반 AI 보조/공문·뉴스레터·Finder
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: MEDIUM generic 호환 adapter의 검사→기존 Main 거부/승인 유지; LOW 별도 검증 (03B API)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: 거부시외부0/승인시정확payload1/key응답제외.

### R02 ai-service.test.ts

`cancels native review and rejects stale generation output after disconnect`

- 기존 동작: native 검토 취소·disconnect 후 늦은 응답 폐기
- 현재 제한·사용자 영향: generate 진입 차단으로 review대기 재현 불가 → API 생성 취소·계정해제
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 기존 run/AbortSignal 및 authority lifecycle 연결 후 정상·취소 두경로복구 (03B API)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: 실제 Main 대기취소/connection generation무효/lateUI변경0.

### R03 ai-service.test.ts

`times out without automatic replay and keeps a prior valid connection on failed replacement`

- 기존 동작: timeout·자동재시도0·교체연결실패시기존연결유지
- 현재 제한·사용자 영향: 생성 전에 gate 오류로 timeout 경로에 도달 못함 → API 오류 복구/연결 유지
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 정책 dispatch 후 기존 network timeout/credential queue 유지 (03B API)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: Provider1/timeout진단/자동fallback0/기존key보존.

### R04 ai-service.test.ts

`does not expose echoed credentials from model or text responses`

- 기존 동작: catalog/text 응답에 echo된 key Renderer노출 방지
- 현재 제한·사용자 영향: text 검사 전에 gate throw → API 자격증명 누출 방어
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 기존 key echo 검사를 정상 생성·오류 양쪽에서 재검증 (03B API)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: 모델·텍스트·로그key0, 검토결과실패시입력보존.

### R05 chatgpt-service.test.ts

`only sends after Main consent, binds account/model and never retries on errors`

- 기존 동작: Main 승인 이후 account/model bound runner, 오류 재시도0
- 현재 제한·사용자 영향: ChatGptService.generate gate → ChatGPT 일반 생성
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 03 정책 어댑터 + 05 실제 Rust wire/account 결합 후 복구 (05 연계)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: Main검토+Rust최종bytes/account일치, token/Provider변경차단.

### R06 chatgpt-service.test.ts

`cancels and discards late replies without changing the previous successful output`

- 기존 동작: 취소 후 늦은 ChatGPT 응답 폐기·새 성공 표시 금지
- 현재 제한·사용자 영향: ChatGPT generate gate → ChatGPT 생성 취소
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 05 runner AbortSignal·취소 수명주기와 결과epoch 유지 (05 연계)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: 취소후문서/verifiedflag오염0.

### R07 chatgpt-service.test.ts

`clears models on account changes and rejects mismatched inference identity`

- 기존 동작: 계정변경 모델 비우기·다른account응답거부
- 현재 제한·사용자 영향: 첫 inference가 gate에서 중단 → ChatGPT 계정 전환
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 05 계정 generation/응답계정 검증 +03cap무효화 (05 연계)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: 계정간cap0/모델초기화/응답계정불일치차단.

### R08 chatgpt-service.test.ts

`does not carry an inference success claim to a newly selected replacement model`

- 기존 동작: 새 모델 선택 뒤 이전 inference 성공표시 안함
- 현재 제한·사용자 영향: 기존 inference 성공 단계에 못감 → ChatGPT 모델 교체/정확한 상태
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 05 실제생성회복 뒤 model-specific verified상태 검증 (05 연계)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: 모델변경후 textCallVerified false/새permit필요.

### R09 purchase-ai-network.test.ts

`API image use keeps keys inside Main, requires the cached authenticated model and preserves text selection`

- 기존 동작: 인증된 cache model로 API image 실행/keyMain보관/text선택유지
- 현재 제한·사용자 영향: AiService.generateImages gate → Purchase 이미지 분석
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 03 purchase policy→기존 API 이미지 builder, model/catalog검증 및 finalbytes 결합 (03B 이미지)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: 검사통과상품이미지정상분석/key0/textmodel보존.

### R10 purchase-ai-network.test.ts

`ChatGPT image adapter binds scope/account/catalog and emits a separate native image request`

- 기존 동작: ChatGPT image adapter scope/account/catalog 별도native요청
- 현재 제한·사용자 영향: ChatGptService.generateImages gate → Purchase ChatGPT 이미지 분석
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 이미지정책03과 Rust이미지최종전송05 검증 완료 후 복구 (05 연계)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: 이미지bytehash/account/model binding/임의첨부불가.

### R11 purchase-ai-network.test.ts

`runs authenticated API context through Main preparation/consent and common review validation`

- 기존 동작: 실제API context→prepare/consent→공통검토 검증
- 현재 제한·사용자 영향: 이미지 최종 Service gate → Purchase 승인·분석 전체경로
- 제한 목적: 공유 원문이 raw/다른 tool 경로로 외부 전송되는 우회 차단. 기능 폐기 근거가 아님.
- 복구: 03 기존prepare/검토·authority/실제API fixture까지종단복구 (03B 이미지)
- 복구 후 기대: 원래 동작 및 테스트 취지 충족. 함께 확인: 전송후보와실제body동일/검토전store0/선택결과만적용.

## 완료 판정

11건 중 API 관련6건은03 기능 단계, ChatGPT 관련5건은05와연계한다. 신규 목록1건은기능과공개API실제호환검수후해결한다. 03 API 복구가05를기다릴필요는없지만 ChatGPT5건을PASS로승격할수도없다. 기능별출시/연결gate는해당기능의기존정상테스트와신규안전테스트가모두통과해야한다. 새보안검사PASS로기존정상기능실패를상쇄하지않는다. Base4건은별도추적하며허위회귀PASS는금지한다.
