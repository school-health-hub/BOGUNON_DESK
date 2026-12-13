# 필수 요구사항 추적

범위: `validated-public-fields-v1` 제한 정책 + 공문작업실의 전용 안전 텍스트 operation. 일반 자유문장/이미지 안전성을 PASS로 확대하지 않는다.

U = electron-p0/tests/ai-safety.test.ts ([UNIT.json](UNIT.json)); P = ai-preload.test.ts (동일 UNIT). H = scripts/qa/common-ai-safety/safety.spec.mjs ([HOST-RESULTS.json](HOST-RESULTS.json), HOST-SECURITY/두 해상도 JSON). F = 기존 회귀 [FOCUSED.json](FOCUSED.json). D = [D01-REGRESSION.json](D01-REGRESSION.json). 동일 이름의 test.each/loop는 UNIT의 개별 assertionResults에서 확인한다. 아래 PASS는 이 제한 범위에서만 유효하다.

| 번호 | 판정 | 구현·테스트 및 증거 |
|---|---|---|
|1 검증 미경유 요청|PASS|U B unprepared/Boolean 승인 거부; H unknown execute 거부|
|2 검사 실패 차단|PASS|U A unknown/residual 입력; H privacy-block 및 syntheticProvider 증가0|
|3 검사 불가 입력|PASS|U A nontext/invalid shape/control/unknown source; H 추가 context 거부|
|4 마스킹 재검사 실패|PASS|U A 잔존/미지원 문자열; privacy.preparePrivateText 재검사 후 fail-closed|
|5 실제 후보 잔존 검증|PASS|U A public-field proof 및 E approved body 비교; H 전송 preview에 TEST_PERSON/HEALTH 없음|
|6 마스킹 후 원문 재유입|PASS|U E exact approved body; H fetch fixture의 원문 marker 거부 검사|
|7 추가 문맥 삽입|PASS|U A context unknown shape/B payload변경; H context/실행payload 추가 거부|
|8 검사 불가 첨부|PASS(차단)|U A file attachments; H prepare attachment 거부. 첨부 안전 검사는 HOLD|
|9 검사 불가 이미지|PASS(차단)|U A image attachments; H 지원 상태 화면. 이미지 안전 검사는 HOLD|
|10 사용자 확인 우회|PASS|U A privacy 거부+B Boolean 승인 거부; native approval만으로 실패 후보 생성 불가|
|11 미승인 요청|PASS|U B NOT_APPROVED; H unknown/legacy reserved prompt 우회 거부|
|12 정상 승인 합성 연결|PASS|U E actual AiService openai/Gemini envelopes; H syntheticProvider 정상 증가|
|13 payload 변조|PASS|U B payload mutation; H execute extra payload 거부|
|14 Provider 변경|PASS|U B provider mutation; no fallback 구현·계수|
|15 model 변경|PASS|U B model mutation/E connection invalidation; H 실제 selectModel 후 승인 거부|
|16 목적 변경|PASS|정책 operation/purpose 고정, 추가입력 거부; U B purpose/body mutation|
|17 첨부 변경|PASS|첨부[] 고정/추가필드·실제payload 변경 거부; U B attachments mutation|
|18 토큰 재사용|PASS|U B single use/E replay; H 동시 실행 한 건 성공|
|19 만료|PASS|U B exact TTL; H Main clock을 통한 expired 거부+실제 만료 안내|
|20 다른 requestId|PASS|U B different request; 신규 prepare로 구 request 폐기|
|21 다른 Renderer|PASS|U B another WebContents/frame; H unauthorized sender|
|22 다른 소유자·계정|PASS|U B owner/accountScope mutation; E connection generation invalidation|
|23 취소 승인|PASS|U B cancel/late review; E late response discarded; H 실제 취소|
|24 Renderer 종료 후 승인|PASS(모듈)|U B owner cancel/E dispose; H dispose→pending0. production 전체 창 종료는 NOT RUN|
|25 동시 소비|PASS|U B concurrent consume/approval, busy duplicate cancellation-authority 회귀; H Promise.all 1회 합성 실행|
|26 자동 Provider 전환|PASS|U E fail/timeout/connection변경 후 POST계수; 구현에 retry/fallback 없음|
|27 정상 합성 응답|PASS|U C/E; H 실제 응답 검토|
|28 schema 오류|PASS|U C invalid JSON/type; E D02 RESPONSE_FORMAT; H malformed fixture|
|29 필수 항목 누락|PASS|U C missing required fields; 기존 공통 parser 재사용|
|30 원문 근거 불일치|PASS|U C invented evidence/title→EVIDENCE_MISMATCH. 원문은 검토 후 최소 텍스트 범위|
|31 사실·추정 구분|PASS|U C AI prose unverified/unknown assertions 삭제; H 분류/원문 명시/제안 표시|
|32 잘못된 날짜|PASS|U C impossible date→needs-confirmation + deadline 공백; A 원문 잘못된 날짜 차단|
|33 연도 없는 날짜|PASS|U C 12월20일→확인 필요/후보 미주입|
|34 상대 날짜|PASS|U C 내일까지→확인 필요; H 실제 화면 및 등록 후보의 미확정 날짜 제거|
|35 명령·코드 비실행|PASS|U C text data classification; H injection 응답 plain text/링크0, process/network0|
|36 취소 후 늦은 응답|PASS|U E delayed fixture + epoch check; H delay/cancel 후 이전 결과·업무 유지|
|37 실패·timeout|PASS|U E timeout, malformed + pending/active cleanup, 기존 입력 보존 H|
|38 D02 code/stage/requestId|PASS|U E response/transport diagnostic 및 원래 requestId 일치; F 기존 Service 오류 회귀|
|39 민감정보 없는 진단|PASS|U E 오류 응답에 fixture credential/원문/token 없음; raw 예외 미노출|
|40 실패 후 정리|PASS|U B deny/mutation/expiry/E failure/dispose→pending0; H pending0|
|41 검토 전 업무 저장0|PASS|H 전송·응답·후보 미선택·선택까지만 taskWrites0|
|42 최종 저장 전 문서 자동변경 방지|PASS|H 원문 유지/자동apply 없음; F 기존 first/revision tests의 본문 보존. ODT 실제 저장은 NOT RUN|
|43 기존 업무 등록창|PASS|H 실제 SummaryTaskReview 기본 미선택→기존 최종 확인|
|44 Task Store 계약|PASS|H 실제 LocalTaskStore 1건/revision, F local-tasks-store 회귀|
|45 Calendar 계약|PASS|F official-task-calendar/local-calendar-ui. 실제 Google/운영 계정은 NOT RUN|
|46 D01 미저장 보호|PASS(승인 Base)|D2/2, H updateWorkRegistry pending>0, 기존 D01 파일 무변경. 최신 안정화 전체 종료는 미통합/NOT RUN|
|47 비AI 업무 AI호출0|PASS|H 공문 입력·로컬 핵심정리/업무검토의 Provider 이전 계수0, 기존 Task/Calendar source/회귀 유지|
|48 비AI 스킬 AI호출0|N/A|승인 Base에 Skill Engine 없음. 수다리 브랜치 미이식, 후속 통합에서 재검증|
|49 원문 로그 방지|PASS|Main raw source를 저장/로그하지 않음; U E/최종 source/log scan. H 증거는 안전 metadata만|
|50 민감정보 로그 방지|PASS|동일. 합성 fixture 문자열은 실제 개인정보와 무관, 본문을 diagnostic에 포함하지 않음|
|51 자격증명 로그 방지|PASS|U E echoed credential 방어/진단 검사, AiVault 무변경, 운영 자격증명 미사용|
|52 승인 토큰 로그 방지|PASS|토큰은 일시 IPC만, 로그/Store 없음. H 구조화 증거에 token 제외; trace는 ZIP/commit 제외|
|53 종료 후 임시 상태 정리|PASS|U pending/active0 및 만료timer/drop, H pending0/closed-service lifecycle. Renderer 원문은 사용자 입력 보호 목적으로 유지|
|54 실제 외부 AI0|PASS|H 최종 network deny/카탈로그·응답 fetch 주입/deny guard probe; [NETWORK-CALLS.json](NETWORK-CALLS.json)|
|55 외부 업무 프로그램0|PASS|H child_process 경계 deny 계수0. 개발 QA Node/Electron 자체 실행은 별도|

확대 회귀 실패7건은 [BASELINE-DEFECTS.json](BASELINE-DEFECTS.json)의 동일 fullName 실패와 대조. 신규 제품 회귀로 숨기거나 기존 테스트 기대값을 완화하지 않았다. 최초 preload 목록 실패는 새 고정 safety API 계약에 맞춰 목록과 하위 IPC assertion을 추가한 뒤 PASS; 원래 arbitrary invoke/credential read 비노출 조건 유지. 최초 단위 연결/Host selector 오류와 baseline 복원 setup 실패도 별도 기록으로 보존.

미적용 경로: APPLIED-AND-UNAPPLIED-PATHS.md. 일반 자유 텍스트/이미지 안전 보장, 실제 Provider 계정/품질/비용, 전체 production Main/native Windows 종료/패키징은 NOT RUN 또는 HOLD다.
