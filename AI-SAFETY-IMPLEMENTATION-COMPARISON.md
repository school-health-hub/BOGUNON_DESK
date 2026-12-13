# 공통 AI 안전 계약 두 독립 구현 비교

2026-12-13 KST. **읽기 전용 Source·증거 비교. 실제 통합, 제품 개선, 실제 AI 호출은 수행하지 않았다. 추천: C안 — 별도 통합 설계.** A/B의 테스트 수를 합산하거나 숫자로 우열을 정하지 않는다.

## 기준 Source와 이력

| 항목 | 구현 A | 구현 B |
|---|---|---|
| 브랜치 | feature/common-ai-safety | feature/common-ai-safety-bounded-proof |
| 공통 승인 Base | `99ed065f0c10de6381968906ed9be42034d18681` | 동일 |
| 실제 제품 Source | `d8528c979f44d3af8cd3b29735a861ac8ff15dd8` | `c2bd1bc68468d2835b22730968eb3a53300654d1` |
| 비교 대상 원본 증거 HEAD | `9a5027530c191efee0bbee1afb56de3a08e6202d` | `a03609b5b4dcba545f647afcc1da161b217d0efe` |
| 제품 이력 | d58e836 설계 → f1b956a 제품 → d8528c9 요청 ID 수정 | 06e1419 사전 checkpoint → c2bd1bc 제품 |
| 증거 이력 | 9a502753 QA/보고서 | a03609b QA/보고서, 이후 F 비교 문서 commit |
| F 최종 원격 HEAD | DELIVERY의 A 값 | DELIVERY의 bounded-proof 값 |

두 제품 Source는 Base 후손이다. 각각 Source→원본 증거 HEAD의 electron-p0/src/src-tauri/config 변경은 0이다. 새 F 문서 commit도 B의 제품 코드와 원본 QA 증거를 바꾸지 않는다. [SOURCE-COMPARISON](docs/qa/ai-safety-01-f/SOURCE-COMPARISON.json), [각 commit 이력](docs/qa/ai-safety-01-f/).

## 변경 파일과 직접 충돌

Base→제품 Source에서 A는 운영 코드7+테스트1, B는 운영 코드13+테스트2를 변경했다. 코드 크기나 파일 수로 안전성을 판단하지 않는다.

직접 겹치는 파일은 다음 두 개다.

- `electron-p0/main/ai-service.ts`: 안전 authority 생성·승인 흐름·취소·에러/요청 ID가 서로 다름.
- `electron-p0/renderer/official-document/OfficialAiWorkflow.tsx`: 기존 경로 안내/후보 정규화와 별도 안전 경로·결과 분류·dirty 집계가 겹침.

A 독립 영역: common-ai-safety.ts, ChatGptService, main.mts, rose-confirmation.ts, ai-failure.ts, 전용 검사. B 독립 영역: main/ai-safety의 pure protocol/parser·privacy/requests/response, ai-network payload builder, protocol/preload, SafeOfficialSummary, 기존 확인 UI의 readOnly, imageAnalysis 재수출 및 검사. 전체 경로는 [변경 파일 비교표](docs/qa/ai-safety-01-f/CHANGED-FILES-COMPARISON.md), [직접 충돌 목록](docs/qa/ai-safety-01-f/DIRECT-CONFLICTS.txt), A/B-ALL-CHANGED-FILES 및 A/B-COMMITS 참조.

물리적 충돌이 없는 protocol.ts와 ai-failure.ts도 의미상 충돌한다. A는 diagnostic.reason, B는 error.safetyCode를 사용한다. blind merge는 승인 authority 두 개, 서로 다른 마스킹 정책, 중복 확인/소비와 불일치 오류 계약을 만들 위험이 있다. 기계적 merge 결과를 안전한 통합으로 간주하지 않는다.

## 안전 계약 구조 비교

| 항목 | A 실제 Source | B 실제 Source | 평가·한계 |
|---|---|---|---|
| 공통 모듈 | CommonAiSafety 한 모듈 | AiSafetyRequests + privacy/response + pure shared parser/protocol | 둘 다 기존 AiService 사용. 통합 시 authority 하나만 선택 |
| 적용 진입 | 기존 tool=official-document의 API 및 ChatGPT generate를 Main에서 감쌈 | 명시적 common.official-summary-v1, safetyPrepare/Approve/Execute/Cancel | A의 적용 범위가 넓고 B는 제한된 새 경로만 적용 |
| 개인정보 검사 | 기존 공문 검사 + Record Helper deidentify/identity 검사 + unresolved/uninspectable 패턴 | 기존 공문 검사 + 민감 라벨 값 전체 제거 + 남은 전체의 고정 문법/어휘 검증 | A의 일반 문장 통과가 개인정보 제거 보증은 아님. B는 일반 문장 전송을 제한 |
| 전송 후보 | 마스킹된 전체 prompt. 고정 whitelist 투영은 없음 | 공용 업무·제출기한·제출방법·준비자료만 최소 투영 | A는 원문 비민감 문맥 유지, B는 세부 의미/기관/개인 문맥을 의도적으로 배제 |
| 원문 재유입 | prepare된 view.prompt를 approve/consume 후 그대로 전달하고 재검사 | 원본은 보유하지 않고 candidate를 재검사, 실제 최종 URL/body hash 대조 | 둘 다 별도 원본 첨부 없음. A는 전체 body hash 계약과 다름 |
| Main 승인 | Main 내부 frozen view→실제 Rose 검토→approve→consume | Main prepare→검토 UI→기존 Main reviewSend→별도 token→execute | Renderer Boolean 승인만 신뢰하지 않음 |
| 단일 사용 | 내부 requestId를 capability로 사용, approved 상태 확인 후 동기 삭제/consumed tombstone | 별도 randomUUID token, 동기 소비/삭제 | A token은 Renderer로 발급하지 않음. requestId=token이라는 이유만으로 취약하다고 판정하지 않음 |
| 만료 | prepare 후120초, timer/expired tombstone, native review AbortSignal | prepare 후120초, timer/drop 및 Renderer expiry 안내 | B native review port에는 signal이 전달되지 않아 대기 창의 즉시 종료는 미보장 |
| Provider/model | digest에 provider/model, 소비 직전 현재 binding 비교 | 현재 provider/model/account generation와 실제 body hash | A API의 controller가 native 검토부터 유지되어 정상 모델 변경 API도 BUSY로 차단 |
| Renderer/owner | Main에서 주입한 WebContents ID 문자열 + service session; 기존 assertSender | 실제 contents/frame 참조 + assertSender | 서로 다른 창/Renderer를 같은 기준으로 통합할 설계 필요 |
| 계정 | API session+imageVersion, ChatGPT binding에 accountId 포함 | API connection generation. ChatGPT 새 안전 경로 미적용 | 계정 키를 UI/일반 로그에 노출하지 않음 |
| 최종 네트워크 검증 | prompt+binding digest 소비 후 기존 generateAiText/runner. 전체 URL/Provider body hash는 없음 | generateAiText가 실제 URL/body를 구성한 직후 callback에서 검증·소비 후 aiJson | A는 현재 정적 wrapper Source로 설명 가능하나 '최종 전체 payload를 승인에 결합'한 계약과 동일하지 않음. B도 auth header는 키 대신 account scope로 결합 |
| 우회 가능성 | 기존 generic official-document API/ChatGPT에는 적용. newsletter/finder 등은 미적용 | 새 safety operation은 토큰 필수, 예약 marker의 legacy generate 거부. 일반 legacy official-document는 그대로 | B의 marker를 지우고 legacy 기능을 사용하는 것은 보호 범위 밖이다. 전체 AI 경로 보호로 주장할 수 없음 |
| 응답 schema | 공통 응답은 nonempty string/크기/제어문자 검사. 구조화 의미 검증은 기존 Renderer parser | 기존 공문 JSON parser 재사용 후 Main에서 schema/제목·근거 대조 | A 일반 prose는 전부 unverified. B는 제한 source에서 인용된 업무만 후보 허용 |
| 사실/추정 | 모두 unverified-ai-proposal로 표시; 사용자 원문 대조 | summary/checks는 미검증 요약·제안, 명시 항목/날짜는 별도 분류 | B도 자연어 요약 의미의 진실성을 증명하지 않음 |
| 날짜 | response 내 ISO/상대/연도없는 날짜 warning, 후보 due의 원문 문자열 포함 확인 | 입력 절대 날짜 검증 + 응답 source/evidence 일치, 불가능/상대/연도없음은 후보 deadline에서 제거 | A warning은 거부/정규화 보증과 다름. B 원문 날짜도 지정된 형식만 |
| 취소/중복 | 기존 controller/epoch, review AbortSignal, approve/consume 한 번, pending 정리 | manager cancel/drop + 기존 controller/epoch + run-owner duplicate 방어 | B native review 중 cancel/TTL이 토큰을 무효화해도 기존 Main 확인 창의 즉시 닫힘은 실제 검증 안 됨 |
| 로그 | 원시 예외 미노출, 고정 reason/code/stage/requestId | 고정 safetyCode/code/stage/requestId, candidate/토큰은 짧은 메모리 | 둘 다 기존 Vault 유지. 일반 로그·disk에 token/key/raw payload 기록 추가 없음 |
| D01/종료 | Main available 전후 확인, quitting/installing/quitConsent 조건 주입. Host shutdown-block 사례 | 기존 D01 primitive/원문 dirty 보호 유지, 별도 Main available predicate는 없음 | B가 종료 준비 중 신규 실행까지 보장한다고 주장할 수 없음. Windows 전체 종료는 둘 다 NOT RUN |
| D02 | reason enum 추가, Main review ID와 진단 ID 연계 | 기존 진단 code/stage 유지, safetyCode 선택 확장 및 승인 requestId 연계 | 단일 오류 분류 체계로 정리 필요 |
| 이미지·첨부 | 이 공문 text DTO에는 첨부 없음, encoded 바이너리/URL 차단. 다른 이미지 기능 미적용 | attachments[] 강제, 원본 이미지/첨부는 검사 불가 차단 | 둘 다 이미지 원본 개인정보 안전성 PASS 아님 |
| 저장/제품 재사용 | 기존 검토·Task/Calendar/문서 apply·저장, 자동 저장 없음 | 기존 작업실/확인 UI/parser/SummaryTaskReview/Task Store, 자동 저장 없음 | 새 DB/일정 엔진 없음. B 새 runtime 모듈은 기존 main/** 포함 경로 사용 |

## B의 제한된 공용 업무 항목 — 정확한 의미

B는 **일반 공문의 개인정보 제거가 검증된 시스템이 아니라, 일반 공문 전송 자체를 제한하고 최소 공용 항목만 허용하는 정책**이다. 편의성 때문에 이 범위를 확대하지 않는다.

허용 입력은 LF로 구분된 `라벨: 값`이며 `source`와 빈 `attachments`만 받는다. source는 최대20,000자, 이미 NFKC 형태여야 한다. 업무는 필수이며 나머지3개는 선택이다. 동일 라벨 중복·지원하지 않는 라인은 차단한다.

| 항목 | 실제 허용 값 |
|---|---|
| 업무 | 보건교육 자료 제출 / 연수 결과 보고 / 교육 일정 안내 |
| 제출기한 | 유효한 YYYY-MM-DD, 연도1000–9999. 불가능한 날짜·상대·연도없음 입력 차단 |
| 제출방법 | 내부 시스템 / 전자문서 / 업무포털 |
| 준비자료 | 결과 보고서 / 교육 자료 / 신청서 |

이는 파일 형식이나 실제 문서 종류를 판별한 taxonomy가 아니다. **위 세 업무에 대해 정형화한 텍스트 요약 입력**만 지원한다. 공문 전체, 일반 기안·가정통신문, 개인 상담/건강 문서 전체를 지원하는 의미가 아니다. 발신 기관·제출처·문서 제목·자유 설명·담당자·원문 문단은 outbound 허용 필드에 없다.

| 검토 대상 | B의 실제 동작/한계 |
|---|---|
| 자유 입력 문장 | 일반 문장 지원 안 함. 허용 문법 외 unknown line이면 전체 요청 차단 |
| 학생정보 포함 | 학생명/학생 이름/성명/이름/학번/학생번호/학생 식별번호 등 인식 라벨의 값 전체를 제거. 남은 텍스트가 공용 문법이어야만 전송 후보 생성 |
| 교직원/보호자 | 교직원명/교직원 이름/보호자명/보호자 이름 라벨 전체 값 제거. 라벨 없는 문장이나 다른 표현은 추정해서 정리하지 않고 차단 |
| 건강정보 | 질병/질병명/진단/진단명/복약정보/검사 결과/상담 내용/건강 상태 라벨 값 전체 제거. 건강 문서의 의학적 의미를 비식별 요약하는 기능이 아님 |
| 이름·복합 식별 | 인식 라벨의 이름/생년월일/학년/반/번호/연락처/이메일/주소/주민등록번호 등을 제거. 남은 unknown·조합 표현은 차단. 임의 문장 NER나 문맥 재식별 평가기는 아님 |
| 자동 정규화 | NFKC 불일치, 제어문자 차단. fullwidth colon, CRLF의 CR도 현 코드에서 차단될 수 있음. 일반 학교 문서 파일의 형식 보정까지 지원하지 않음 |
| 마스킹 후 전송 | 위 고정 공용 어휘/절대 제출기한만. 원본과 마스킹 결과/실제 후보/Provider body 미리보기를 분리. 원문 내용의 보존·일반 의미 이해는 보장하지 않음 |
| 이미지/첨부 | 비어 있지 않으면 차단. 기존 로컬 OCR/파일 추출 후에도 같은 제한 문법을 충족해야 함. 원본 이미지·파일 안전 검사 미구현/HOLD |
| 불확실 입력 | 승인 버튼으로 무시 불가. 로컬에서 지원 형식으로 재작성하거나 외부 전송 없는 기존 기능을 이용해야 함 |
| 실제 학교 공문 예상 제약 | 대부분의 자연어 문단/기관·제출처/다양한 업무/표·붙임이 직접 전송 불가. 사용자 재작성 부담과 의미 손실이 크다. 실제 학교 문서로 실증한 것은 아님 |
| 확대 조건 | 새 업무별 최소 schema/개인정보 threat model, 라벨·문맥·복합식별 미탐/오탐 검증, 원문 근거/날짜/첨부 별도 계약, 최종 body binding 및 재승인/기존 기능 회귀. 별도 승인 필요 |

정규식+공용 문법이 공개 정보와의 모든 결합 위험이나 잘못 라벨링한 날짜의 의미를 수학적으로 보증하지는 않는다. '완전한 익명화' 표현은 부적절하다. 실제 학생/교직원 정보나 운영 공문은 이번 비교에 사용하지 않았다.

## 이번 순수 함수 교차 검증과 발견 사항

[PRIVACY-PROBES.json](docs/qa/ai-safety-01-f/PRIVACY-PROBES.json)은 실제 A/B Source의 준비 함수에만 가상 문자열을 넣은 14조건이다. Provider/계정/업무 저장 없이 네트워크 시도0. 기존 테스트 수에 더하지 않는다. A Source는 별도 git archive에서 읽었고 B 제품 파일은 원래 Source와 동일함을 확인했다. 작은 로컬 transpile은 비교용이며 제품/설정을 수정하지 않았다.

| 조건 | A 준비 단계 | B 준비 단계 |
|---|---|---|
| 허용 공용4필드 | 허용 | 허용 |
| 일반 연수 안내 문장 | 허용 | 차단 |
| 라벨 없는 TEST_STAFF 식별 문장 | 허용·marker 잔존 | 차단 |
| 공용항목+교직원 이름: TEST_STAFF | 허용·marker 잔존 | 라벨 값 제거 후 공용항목만 허용 |
| 공용항목+학생명: TEST_PERSON | 차단 | 라벨 값 제거 후 허용 |
| 공용항목+건강 상태: TEST_HEALTH | 허용·marker 잔존 | 라벨 값 제거 후 허용 |
| 공용항목+진단명: TEST_DIAGNOSIS | 차단 | 라벨 값 제거 후 허용 |
| 공용항목+학년/반/번호 TEST 식별 조합 | 허용·marker 잔존 | 세 라벨 값 제거 후 허용 |
| 이메일 라벨 | 패턴 마스킹 후 허용 | 라벨 제거 후 허용 |
| 원문 제출기한 2026-02-30 | 준비 단계 허용 | 차단 |
| fullwidth colon / CRLF | 허용·정규화 또는 유지 | 차단 |
| 업무 라벨 중복 | 허용 | 차단 |
| URL 포함 | 차단 | 차단 |

이 결과는 실재 이름/질병을 사용한 미탐률 측정이 아니다. A의 알려진 이름·번호 패턴이 아무것도 제거하지 않는다는 뜻도 아니다. **일반 문자열 허용이 문맥상의 비식별성 검증과 같지 않으며, 일부 미지원 라벨/값은 남을 수 있음**을 보여준다. A의 더 넓은 자유 입력 지원을 완전한 마스킹으로 평가해서는 안 된다.

추가 Source 관찰:

- A는 승인 digest가 prompt/binding 중심이며 Provider별 최종 URL/body 전체에 대한 승인 digest/callback이 없다. 기존 정적 network wrapper를 재사용하지만 후속 context/첨부/시스템 프롬프트 변경에 대한 일반적인 최종 body 계약 보완이 필요하다.
- B는 Main native review에 AbortSignal을 주입하지 않고 production available(quitting/installing/quitConsent) gate도 새 안전 경로에 연결하지 않는다. 토큰 무효화와 늦은 응답 폐기는 검증됐지만 실제 확인 창의 즉시 종료/종료 준비 중 신규 실행 차단은 별도 보완·검증 대상이다.
- B는 일반 legacy official-document를 유지한다. 새 safety API가 안전하다는 사실을 기존 공문 모든 진입점/스킬로 확대해서는 안 된다.
- A의 공통 response 검증은 string 검증+warning이며 일반 prose의 사실/업무 근거를 증명하지 않는다. B도 summary 의미는 검증하지 않으며 검증된 최소 원문 항목과 AI 요약/제안을 구분할 뿐이다.

이 항목들은 이번에 수정하지 않았다. 실제 exploit, 실제 개인정보 유출 또는 Windows 운영 장애를 재현했다고 주장하지 않는다.

## 검증 증거 비교

[ EVIDENCE-AUDIT.json ](docs/qa/ai-safety-01-f/EVIDENCE-AUDIT.json)의 원본 JSON과 Source hash 대조 근거를 확인했다. A 기록 source hash8개, B productFiles hash15개 모두 각 제품 Source blob과 일치했다. A의 compiled/runtime hash는 기록을 읽었으며 이번에 A runtime을 재빌드해 대조하지 않았다.

| 구분 | A 보존 증거 | B 보존 증거 | 해석 |
|---|---|---|---|
| 최종 집중 | 68/68: common-safety47 + AiService9 + ChatGPT12 | 70/70: ai-safety69 + preload1 | 서로 다른 범위. 합산/수치 우열 판정 금지 |
| 확대 회귀 | 126/130, 실패4 | 100/107, 실패7 | A는 vault/chatgpt-preload/local-events 등을 포함, B는 ai-ui/local-task-ui/local-calendar/newsletter-consent 등 다른 조합 |
| Base 결함 | summary3/6 실패 + workflow1/8 실패로 같은4개 확인 | 17/24에서 같은7개 확인 | B의 추가3개는 A 최종 회귀에 포함되지 않은 기존 AI 연결/Task selector 실패. 신규 회귀로 단정 불가 |
| 검사 이력 한계 | final-focused의 common-safety46, final-safety는47. run별 파일·시점이 다름. 첫 base-regression에는 workflow 로딩 실패, 별도 base-workflow에서 재현 | 초기 실패/설정 복원 실패/label selector 오류와 이후 재검증 기록 분리 | 모든 숫자를 같은 시점의 전체 suite로 간주하지 않음 |
| 기타 | Source 기록의 type/회귀·단위 증거 | D01 2/2, 관련 모듈31/31 | 서로 겹치는 검사를 합산하지 않음 |
| Main/Preload | 실제 createAiHandlers/Service·production preload 사용. ChatGPT runner 경계는 mock | 실제 handler/Service·production preload, 고정 safe IPC와 순수 manager 검사 | full production Main boot는 둘 다 NOT RUN |
| Electron Host | 900×680/1280×800 각각 PASS, 정상·오류·취소·shutdown-block | 보안1+두 해상도=3/3, 마스킹/만료/변경/schema/날짜/저장/취소 | QA script 실제 동작·JSON·화면 확인. 이번 F에서 GUI suite 재실행 안 함 |
| 확인 창 | 실제 showRoseConfirmation child BrowserWindow를 Playwright로 승인/거부/취소, 화면 보존 | native reviewSend 결정 port 합성 주입. 실제 제품 확인 UI/전송후보 Dialog는 검증 | A의 Linux Main 확인 창 실증은 B보다 넓다. Windows native OS confirmation과 구분 |
| Provider | 기존 fetch에 합성 응답, ChatGPT runner도 합성 | 기존 fetch 최종 경계 합성 OpenAI/Gemini, Host OpenAI fixture | 실제 Provider 품질·비용·운영 인증 NOT RUN |
| 네트워크 | Host global fetch/session deny, synthetic provider3회/viewport, blockedNetwork0 기록 | Host global fetch/HTTP(S)/Electron net/session/CSP deny, guard probe 별도, Host provider11회 | 경계·계수가 다름. A 숫자는 전체 실행의 네트워크 packet capture 증거가 아님 |
| 외부 프로그램/실제 AI | 보존 Host 각각0 기록 | 보존 Host0, 새 단위 mock만 | 이번 F도 실제 API/운영 계정/외부 업무 프로그램 실행0 |
| Windows/출시 | NOT RUN | NOT RUN | Linux Host로 Windows 운영 PASS 주장 금지 |
| HOLD/미적용 | 이미지 안전성, 다른 tool/뉴스레터/Purchase/Record/Tauri 등 | 자유문장·첨부·이미지·ChatGPT 안전 operation, legacy AI, SUDARI4종 | 둘 다 전체 제품 안전성 PARTIAL |

원본 A 증거는 원격 A의 docs/qa/ai-safety, B 증거는 bounded-proof의 docs/qa/common-ai-safety에 보존된다. F에서 보존 증거를 삭제/기대값 변경/신규 회귀 은폐하지 않았다. 원본 보고서의 PASS는 그 Source·범위에 한정한다.

## 통합 대안

| 평가 | A안: A 기준 | B안: B 기준 | C안: 별도 통합 설계 | D안: 둘 다 추가 독립 개선 |
|---|---|---|---|---|
| 개인정보 | 넓은 입력·패턴 기반 잔존 위험 | 제한 정책은 강한 차단, 일반 문서 안전 보증 아님 | 제한 정책 유지 + 기능별 검증된 policy | 핵심 요구를 일반 문서 완전 제거로 본다면 HOLD 유지 |
| 업무 활용 | 기존 공문 create/revision/summary 유지 폭 넓음 | 업무3종 정형 텍스트 한정 | 기능별 지원/미지원 명시, 단계적 확장 | 사용 가능 시점 지연 |
| 제품 재사용 | 기존 Service/Record 마스킹/Main Rose/ChatGPT 잘 재사용 | 기존 Service/전송 UI/parser/등록·Store 재사용 | 공통 authority 하나, 기존 엔진 유지 | 별도 독립 수정 범위·Base 재승인 필요 |
| 확장성 | binding/prompt 계약 확장 시 final body 검증 필요 | operation/schema 정책 확장 용이하나 매 정책 검증 필요 | typed operation→policy→최종 payload→응답 계약 통일 | 요구사항부터 재정리 |
| D01·D02 | available/abort/reason/요청 ID 통합 존재 | dirty/진단 유지, Main lifecycle 보완 필요 | A lifecycle 장점을 검토해 B 계약에 한 번만 결합 | 추가 검증 후 결정 |
| 수다리 | 서비스 적용 폭은 넓지만 개인정보/응답 근거 보완 전 HOLD | 제한 summary 경로 후속 연결 후보, 4종 전체 지원 아님 | Skill Gate는 UI 개방, 공통 Main 승인으로 연결 | 4종 HOLD 유지 |
| 충돌 | B의 body/schema 장점 이식에 직접2파일 충돌 | A의 lifecycle/ChatGPT 적용에 직접2파일 충돌 | 명시 설계 후 필요한 파일만 변경·검수 | 당장 통합 없음 |
| 중복 구현 | B authority 동시 병합 금지 | A authority 동시 병합 금지 | 승인·마스킹·오류/검토 모듈 각각 하나 | 두 독립 구현 계속 분리 |
| 회귀 | A의 기존 공문/ChatGPT 범위 + body/개인정보 보강 검수 | B의 범위 + lifecycle/native/legacy routing 검수 | 기능별 합성 최종경계, D01/D02/Task/Calendar/SUDARI 비AI 재검수 | 추가 개선마다 Base 비교 |
| 추가 개발 | final body/의미 검증/불확실 개인정보 차단 | Main available/native abort/지원 범위 정책/legacy 구분 | 단일 authority와 operation별 contract, 동일 synthetic acceptance matrix | 개선 요구와 책임 Source 우선 합의 |

**추천 C안.** B의 의도적 입력 제한·원문 재유입 방지·최종 URL/body 승인 결합·구조화 근거/날짜 검증을 통합 계약의 최소 조건으로 검토하고, A의 기존 진입점 재사용·실제 Main 확인 창·AbortSignal/available·ChatGPT 경계 적용을 설계 참고로 삼는다. 이것은 코드를 섞으라는 승인이 아니다. A의 자유문장 허용을 B의 안전 범위에 포함하거나 B를 일반 공문 익명화 엔진으로 확대하지 않는다.

후속 승인 전 필요한 결정: operation별 허용 데이터와 목적, 단일 Main approval authority, Provider별 최종 body adapter, owner/account/lifecycle, 오류 reason 체계, UI 전송 미리보기, 응답 사실/제안 구분, 자동 저장0, 이미지/첨부 HOLD 기준. 기존 기능 보존과 보호 대상 경로 구분을 명시하고 동등한 합성 acceptance matrix로 재검증해야 한다.

A안/B안 단독 채택은 각각의 미검증/제한을 해결하지 않고 전체 통합 기준 완료로 선언하기 어렵다. D안처럼 기존 성과를 전면 폐기할 근거도 없다. 실제 통합, 개인정보 기준 완화, 제품 코드 개선, SUDARI AI4종 연결은 이번에 수행하지 않았다.
