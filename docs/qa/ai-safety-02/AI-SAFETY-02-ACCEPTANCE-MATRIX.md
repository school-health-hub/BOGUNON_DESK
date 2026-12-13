# 동등 acceptance matrix

> 02A 설계 기준. 아래 통합 테스트는 모두 **NOT RUN (02B/02C 미승인)**이다. 기존 A/B 기록은 요구 출처이며 새 통합 Source의 PASS가 아니다.

## 기존 증거 비교

| 구현 | 실제 기존 증거 | 한계 |
| --- | --- | --- |
| A | safety 68/68; focused 126/130, 실패4 Base 동일; actual Main Rose Host 2 viewports | prompt 결합, 최종 body 미결합; prose 사실성 미검증 |
| B | unit 70/70; D01 2/2; 관련31/31; focused100/107, 실패7 Base 동일; Host3/3 | native 승인 decision port 합성, Main shutdown/legacy 부족 |

68과70, 126과100을 합산하거나 우열 점수로 쓰지 않는다. A final safety와 focused는 common suite 개수가 다른 실행이며 provenance를 구분한다. B 31개 회귀는 다른 묶음과 겹칠 수 있다. A/B Base 결함의 자세한 원본 이름은 evidence/EVIDENCE-AUDIT.json 및 기존 보고서를 따른다. 02A에서는 기존 테스트를 재실행하지 않았다. 실제 운영 계정·API 비용/품질·Windows 검수는 모두 NOT RUN이다.

## 개인정보·정책

출처: B privacy / F probe / A 마스킹 한계。 기존 테스트와 동일 개수라는 의미가 아니다.

| ID | 입력/상황 | 통합 합격 기준 | 검증 경계 | 현재 |
| --- | --- | --- | --- | --- |
| P01 | 세 허용 업무 × 선택 enum 조합 | 허용된 최소 projection만 생성 | pure policy + Main wire test | NOT RUN |
| P02 | 허용하지 않는 업무·임의 추가 키 | 전송 차단 | pure policy + Main wire test | NOT RUN |
| P03 | 자유 문장·공개 문서 주장 | 전송 차단 | pure policy + Main wire test | NOT RUN |
| P04 | 라벨 없는 가상 학생/교직원/건강 식별 문자열 | 원문 전송 금지, projection 외 잔존 차단 | pure policy + Main wire test | NOT RUN |
| P05 | 이름+학년·반·번호 복합 식별 | 범위 밖 입력 차단 | pure policy + Main wire test | NOT RUN |
| P06 | 지원 민감 라벨 값 제거·재검사 | 제거 값 payload 재유입 0 | pure policy + Main wire test | NOT RUN |
| P07 | 불가능한 날짜·윤년·월말 | 입력 거부/날짜 확인 필요 | pure policy + Main wire test | NOT RUN |
| P08 | 중복 라벨·CRLF·NFKC 불일치·Unicode 혼동 | 기존 B 허용 범위 완화 없음 | pure policy + Main wire test | NOT RUN |
| P09 | 이미지·첨부·검사 불가 파일 | 원본 dispatch 0 | pure policy + Main wire test | NOT RUN |
| P10 | 추출기 임의값/evidence 위조 | Main snapshot 대조 실패 차단 | pure policy + Main wire test | NOT RUN |
| P11 | 원문·추가 context·시스템 메시지 재유입 | 실제 envelope 불일치 거부 | pure policy + Main wire test | NOT RUN |
| P12 | 사용자 강제 확인·Boolean 승인 | 검사 실패 우회 불가 | pure policy + Main wire test | NOT RUN |

## 승인·실제 dispatch

출처: A lifecycle + B requests/final payload。 기존 테스트와 동일 개수라는 의미가 아니다.

| ID | 입력/상황 | 통합 합격 기준 | 검증 경계 | 현재 |
| --- | --- | --- | --- | --- |
| A01 | 승인 없는 실행 | Provider 0 | actual Main/production preload + final adapter | NOT RUN |
| A02 | 정상 Main 승인 OpenAI | 합성 경계 1, 실제 AI 0 | actual Main/production preload + final adapter | NOT RUN |
| A03 | 정상 Main 승인 Gemini | 합성 경계 1, 실제 AI 0 | actual Main/production preload + final adapter | NOT RUN |
| A04 | 토큰 재사용·다른 requestId | Provider 0 | actual Main/production preload + final adapter | NOT RUN |
| A05 | 만료 전후 경계/승인 클릭 race | 만료 후 Provider 0 | actual Main/production preload + final adapter | NOT RUN |
| A06 | payload body·URL 변경 | Provider 0 | actual Main/production preload + final adapter | NOT RUN |
| A07 | system/context/tools/attachment 변경 | Provider 0 | actual Main/production preload + final adapter | NOT RUN |
| A08 | Provider/model 변경 | 기존 승인 무효 | actual Main/production preload + final adapter | NOT RUN |
| A09 | 다른 Renderer/frame/navigation | 기존 승인 무효 | actual Main/production preload + final adapter | NOT RUN |
| A10 | owner/account/credential generation 변경 | 기존 승인 무효 | actual Main/production preload + final adapter | NOT RUN |
| A11 | 동시 execute·중복 consume | 최대 한 번 dispatch | actual Main/production preload + final adapter | NOT RUN |
| A12 | 실패 후 자동 retry/fallback | 추가 dispatch 0 | actual Main/production preload + final adapter | NOT RUN |
| A13 | marker 삭제·tool 변경·raw IPC·ChatGPT 우회 | 정책 없이는 dispatch 0 | actual Main/production preload + final adapter | NOT RUN |
| A14 | 실제 serialized bytes callback 이후 변조 | 전송 불가, 최종 bytes 동일 | actual Main/production preload + final adapter | NOT RUN |
| A15 | account refresh 중 payload 승인 | scope 변경 시 새 승인 | actual Main/production preload + final adapter | NOT RUN |

## Main 수명주기

출처: A Main Rose/AbortSignal/available + B cancel owner。 기존 테스트와 동일 개수라는 의미가 아니다.

| ID | 입력/상황 | 통합 합격 기준 | 검증 경계 | 현재 |
| --- | --- | --- | --- | --- |
| L01 | 실제 Main Rose 승인·거부 | 실제 child 창 동작과 dispatch 계수 일치 | Main lifecycle + actual Rose Host | NOT RUN |
| L02 | Main Rose 대기 중 취소 | 창 닫힘, 승인 소멸 | Main lifecycle + actual Rose Host | NOT RUN |
| L03 | Main Rose 대기 중 만료 | 창 닫힘, 이후 클릭 무효 | Main lifecycle + actual Rose Host | NOT RUN |
| L04 | Renderer/parent 종료 | pending/active 정리 | Main lifecycle + actual Rose Host | NOT RUN |
| L05 | 새 source/document version·창 전환 | 다른 요청 승인 전용 | Main lifecycle + actual Rose Host | NOT RUN |
| L06 | quitting/installing/quitConsent/available=false | 신규 요청 차단 | Main lifecycle + actual Rose Host | NOT RUN |
| L07 | 업데이트 준비와 승인 race | 종료 상태 보존, dispatch 0 | Main lifecycle + actual Rose Host | NOT RUN |
| L08 | 취소 후 늦은 Provider 응답 | UI/Task/문서 변경 0 | Main lifecycle + actual Rose Host | NOT RUN |
| L09 | BUSY 두 요청과 첫 요청 finalizer | 다른 active 요청 오염 없음 | Main lifecycle + actual Rose Host | NOT RUN |
| L10 | 정상·실패·취소·만료 finalizer | token/payload/timer/listener 정리 | Main lifecycle + actual Rose Host | NOT RUN |

## 응답·업무 저장

출처: B parser/response + A unverified prose + Base D01/D02。 기존 테스트와 동일 개수라는 의미가 아니다.

| ID | 입력/상황 | 통합 합격 기준 | 검증 경계 | 현재 |
| --- | --- | --- | --- | --- |
| R01 | 정상 JSON 및 타입/필수 누락/크기 | 유효 구조만 검토 | Main parser + Renderer + real isolated store | NOT RUN |
| R02 | 원문 근거 불일치·잘못된 필드 연결 | 검증 사실 표시 금지 | Main parser + Renderer + real isolated store | NOT RUN |
| R03 | AI 요약/추정/제안과 source fact | 분류 분리 | Main parser + Renderer + real isolated store | NOT RUN |
| R04 | 잘못된/연도 없는/상대 날짜 | 마감일 자동 확정 금지 | Main parser + Renderer + real isolated store | NOT RUN |
| R05 | 명령/코드/URL/파일 삭제 지시 | 실행·임의 네트워크 0 | Main parser + Renderer + real isolated store | NOT RUN |
| R06 | 검토 전 실제 Task Store | 저장 0 | Main parser + Renderer + real isolated store | NOT RUN |
| R07 | 최종 저장 전 기존 문서 상태 | 자동 변경 0 | Main parser + Renderer + real isolated store | NOT RUN |
| R08 | 기존 등록창·선택·최종 저장 | 기존 store 목록 반영 | Main parser + Renderer + real isolated store | NOT RUN |
| R09 | 중복 저장·lost acknowledgement | 동일 ID 중복 0 | Main parser + Renderer + real isolated store | NOT RUN |
| R10 | Calendar/date timezone/D-Day | 기존 계약 유지 | Main parser + Renderer + real isolated store | NOT RUN |
| R11 | D01 미저장/dirty 취소·업데이트 | 사용자 자료 보존 | Main parser + Renderer + real isolated store | NOT RUN |
| R12 | D02 code/stage/requestId/reason 소비 | 단일 schema, content-free | Main parser + Renderer + real isolated store | NOT RUN |
| R13 | Provider 실패·timeout·응답 오류 | 입력·기존 제안 유지 | Main parser + Renderer + real isolated store | NOT RUN |

## 로그·호스트·제품 보호

출처: A/B evidence + 통합 신규 gate。 기존 테스트와 동일 개수라는 의미가 아니다.

| ID | 입력/상황 | 통합 합격 기준 | 검증 경계 | 현재 |
| --- | --- | --- | --- | --- |
| S01 | 원문/개인문자열/키/token/payload 로그 canary | 일반 로그 노출 0 | Host/guard/regression/provenance | NOT RUN |
| S02 | 네트워크 deny guard 자체 canary | 미허용 외부 전송 차단 입증 | Host/guard/regression/provenance | NOT RUN |
| S03 | 최종 fetch 합성 Provider 계수 | 실제 AI 0, catalog/생성 분리 | Host/guard/regression/provenance | NOT RUN |
| S04 | 외부 업무 프로그램·임의 파일 실행 | 0 | Host/guard/regression/provenance | NOT RUN |
| S05 | production preload·실제 Main sender/IPC | 정상 창만 typed API 접근 | Host/guard/regression/provenance | NOT RUN |
| S06 | 900×680 및 1280×800 실제 UI | 입력/검사/preview/차단/결과/취소/등록 gallery | Host/guard/regression/provenance | NOT RUN |
| S07 | 기존 비AI Task/Calendar/문서·Palette | AI 호출 0·기존 동작 유지 | Host/guard/regression/provenance | NOT RUN |
| S08 | 비AI SUDARI Skill | Base 미포함이면 N/A, 임의 병합 금지 | Host/guard/regression/provenance | NOT RUN |
| S09 | ChatGPT 최종 Rust 경계 | 증명 전 HOLD; runner DTO stub만으로 PASS 금지 | Host/guard/regression/provenance | NOT RUN |
| S10 | 실제 Windows 제품 | 환경 없으면 NOT RUN | Host/guard/regression/provenance | NOT RUN |
| S11 | A/B/보호 ref·source tree·bundle | 무변경 및 보존 | Host/guard/regression/provenance | NOT RUN |
| S12 | 통합 branch local/remote receipt | 02B 승인 이후만 일반 push | Host/guard/regression/provenance | NOT RUN |

## 판정规则

각 필수 정책·승인·최종 경계·legacy·Main 수명주기·저장 gate를 개별 추적한다. 필수 적용 계약 미검증은 HOLD이며 숫자 비율로 면제하지 않는다. Base 결함은 동일 Base 실행 로그와 정확한 실패명을 보존해야 기존 결함으로 분류한다. 새 실패는 회귀로 취급하고 기대값 완화 금지다.

Host 일부 port를 합성했다면 그 항목은 실제 native 동작의 증거로 사용하지 않는다. ChatGPT는 합성 helper 최종 wire 경계까지 검증하지 못하면 적용 HOLD다. 비AI SUDARI는 Base 부재 시 N/A 사유와 후속 통합 검수를 기록한다. 실제 Windows는 Linux Host PASS로 대체하지 않는다.