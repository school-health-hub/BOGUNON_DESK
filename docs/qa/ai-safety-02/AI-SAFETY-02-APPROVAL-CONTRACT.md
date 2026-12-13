# 단일 Main 승인 및 수명주기 계약

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

## 권한과 데이터

제안 authority는 Main 하나다. Renderer는 준비·취소 요청과 미리보기를 받을 수 있지만 token 발급/승인 검증을 통제하지 못한다. 승인 결정은 Main 소유 Rose의 결과로만 생성한다. Main 내부 random token은 외부 로그·preview에 노출하지 않는 방식을 추천한다. IPC execute는 requestId를 받아 Main 내부 승인 레코드를 조회한다. requestId 자체는 권한이 아니며 정확한 sender/frame/owner를 재검증한다.

레코드: requestId, operation, 고정 목적, policyVersion, owner, WebContents identity+generation, mainFrame identity/navigation generation, 계정의 비밀 아닌 scope+credential generation, Provider/model, document snapshot/version, attachments=[], 검사 결과 version, 최종 method/URL/body bytes digest, 승인시각, 생성시각/만료, lifecycle epoch, 상태. 인증 토큰과 원문은 승인 식별값이나 일반 로그에 넣지 않는다. Renderer가 account/owner를 자칭하는 값 대신 Main이 실제 연결에서 유도한다.

최종 envelope에는 고정 시스템 프롬프트, 사용자 메시지, 추가 context, tools 설정, 첨부 등 **실제 존재하는 모든 body 필드**가 포함된다. 없는 필드도 absent로 정책 검증하고 승인 뒤 삽입할 수 없다. 원본 자료는 envelope가 아니라 분리된 로컬 snapshot이다.

## 상태와 원자성

`prepared → reviewing → approved → consuming → running → completed`가 정상 경로다. 어느 대기 상태든 invalidated/cancelled/expired/failed로 종결 가능하며 재승인 없는 복귀는 없다. approval TTL은 기존 A/B와 같은 120초, prepare부터 계산하고 확인창 승인이 시간을 연장하지 않는다. monotonic clock으로 유효기간을 판단하고 wall clock은 표시용이다. pending 최대 16개, owner당 이전 대기 요청 무효화; active 요청은 BUSY 또는 명시 취소 정책으로 처리한다.

최종 fetch 직전 available/cancel/owner/frame/account/provider/model/policy/privacy/envelope를 검증하고 state CAS `approved→consuming` 및 승인 소비를 **await 이전 동기 구간**에 수행한다. 검사 실패는 provider 0회다. 소비 후 실패도 재사용하지 않는다. 동일 token 동시 호출은 한 번만 실행된다. callback 후 body를 다시 만들거나 추가 context를 붙이지 않는다. 다른 요청 finalizer가 active 요청을 지우지 않도록 request identity로 cleanup한다.

## Main 확인창

A showRoseConfirmation의 escaped scroll preview, modal parent, navigation/permission 차단, AbortSignal, parent-close 처리를 재사용한다. 표시 항목은 operation/목적/Provider/model/첨부 없음/정책/만료 및 실제 URL/body의 비밀 제외 projection이다. 전송 데이터 전체를 빠뜨리지 않고 보여주며 Authorization·API key는 표시하지 않는다. 단순 자연어 preview와 실제 payload 차이를 숨기지 않는다.

취소·TTL·renderer destroyed/navigation·owner/account/model/provider 변경·검증 무효화·종료 준비를 하나의 요청 AbortController로 연결한다. 승인 대기 중 abort는 authority를 무효화하고 실제 Main 창을 닫는다. window close/review Promise resolve와 expiry race는 첫 종결 상태만 인정한다. 승인 클릭 시에도 현재 레코드/TTL을 다시 확인한다.

## 종료 및 정리

A available의 quitting/installingRequest/quitConsent/window destroyed를 최소 gate로 유지한다. prepare/review/approve/dispatch 직전 모두 확인한다. 업데이트 준비 시 pending/active를 cancel하고 기존 종료 동의·dirty 등록을 임의 변경하지 않는다. 계정 변경은 credential generation을 바꾸고 기존 승인을 정리한다. 창 전환 자체가 다른 owner에 승인을 이전하지 않는다. 같은 창 단순 UI 전환도 operation document/session 변경이면 무효화한다.

정상/실패/취소/만료/종료에는 token, payload, prompt, 검사 임시 상태와 timer/listener를 정리한다. 원문은 기존 문서 소유자의 D01 로컬 상태에 남고 authority에는 불필요한 복사본을 두지 않는다. 네트워크를 이미 시작한 취소는 회수가 아니며 signal abort 후 늦은 응답을 epoch로 버린다. 취소 이후 업무·문서 변경은 0이어야 한다.

최신 안정화 C01은 Base 밖이다. 다중 창 exit lease를 선택 Base에 넣는다면 coordinator와 authority의 shutdown epoch 연결을 별도 설계·승인해야 한다. available 하나로 최신 C01 전부를 검증했다고 하지 않는다.
