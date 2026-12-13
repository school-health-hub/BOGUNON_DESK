# 응답 안전 및 사용자 저장 계약

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

B official-analysis parser와 response validator를 순수 함수로 재사용한다. Renderer parsing만으로 승인하지 않고 Main에서 schema/타입/필수 필드/크기/원문 근거/날짜를 검사한다. 기존 공문 JSON output 계약을 우선 유지하며 parser 중복 구현은 하지 않는다. A 일반 prose는 안전 실행 성공이어도 unverified-ai-proposal일 뿐 검증된 사실로 승격하지 않는다.

| 분류 | 조건 | UI/저장 의미 |
| --- | --- | --- |
| source-supported structured item | 허용 action과 정확한 근거·필드 대응 | 제한된 전송 후보 기준으로 확인됨; 원문 전체 의미 정확성을 보증하지 않음 |
| AI summary | 유효 JSON 내 요약 문자열 | AI 요약, 검토 필요 |
| AI inference | 원문 명시 근거 없음 | 추정 표시, 사실 필드에 자동 대입 금지 |
| AI suggestion | 우선순위/추가 준비 제안 등 | 제안 표시, 원문 사실과 별도 |
| unverified | 근거 불일치/지원하지 않는 정보 | 제거 또는 확인 필요; 검증 사실로 표시 금지 |
| explicit date | 유효 YYYY-MM-DD 및 해당 원문 field/evidence 일치 | 검토할 마감일 후보 |
| date needs confirmation | 연도 없음/상대/불가능/근거 없음 | deadline 비움, 원문 표현·확인 상태는 검토 영역에만 |
| validation failed | 잘못된 schema/필수 누락/치명적 타입 오류 | D02 response/evidence 오류, 기존 입력·결과 보존 |

부분 문자열 일치는 의미 검증과 다르다. 근거 문구가 존재해도 대상을 잘못 연결하거나 부정문을 잘못 해석할 수 있다. 초기 허용 4필드와 정확한 필드-근거 대응으로 범위를 줄인다. 임의 기관명/제출처/target/title/content/scheduled/urgent 등은 원문 근거 없는 사실로 유지하지 않는다. 사용자 수정은 user-confirmed이며 source-supported와 구분한다.

날짜는 엄격한 calendar validation, 윤년/월말 검사, 정확한 연도 포함 ISO 및 source 필드 일치가 필요하다. 상대 날짜 기준일은 로컬 snapshot 기준을 표시할 수 있지만 초기 정책에서 상대 날짜를 확정일로 바꾸지 않는다. 기존 제품 시간대/D-Day 정책을 변경하지 않는다.

AI 응답 내 셸/코드/URL/도구 지시는 data로만 취급하고 네트워크·외부 프로그램·파일 실행으로 연결하지 않는다. schema가 맞더라도 실행 의도나 임의 additional fields는 거부/제외한다. validation 결과에는 자동 저장 불가를 명시한다.

결과는 기존 SummaryTaskReview/문서 편집기에 전달한다. 항목 기본 선택을 자동 등록으로 바꾸지 않고 사용자 선택·등록창 확인·최종 저장을 거친다. Task/Calendar store 및 ID/idempotency 계약을 그대로 사용한다. 실패/취소 시 원문·기존 제안·편집 상태 유지, 늦은 응답은 요청 epoch/document version으로 폐기한다. 검토 이전 Task 저장 0, 사용자 저장 이전 문서 자동 변경 0을 실제 store/편집 상태로 확인해야 한다. D01 dirty registry는 후보·결과 검토까지 aggregate하고 다른 하위 컴포넌트 cleanup이 전체 dirty를 잘못 해제하지 않도록 한다.
