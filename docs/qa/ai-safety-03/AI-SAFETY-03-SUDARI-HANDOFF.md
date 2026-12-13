# 후속 과제와 수다리 개별 연결

> 03A 설계 제출 · 2026-12-13 UTC · 제품 구현·검수 결과가 아닌 후속 승인용 제안. 03B HOLD.

03은 기능별 위험 정책·권한·기존 업무 복구다. 04는 공문 분석·일반 문서의 자동 업무 후보화·Task 연계 개선이며 03 authority/operation을 재사용한다. 05는 ChatGPT JS runner와 Rust ApiRequest/PlanTransport의 최종 URL/body/account 결합·취소/refresh 검증이다. 새 인증/Provider/authority를 만들지 않는다.

SUDARI-SKILL-06은 검증 완료된 operation부터 별도 승인으로 개별 연결한다. 다른 operation이 미완료라고 안전성이 검증된 기능까지 일괄 HOLD하지 않는다. 다만 이번 03A에서 스킬을 직접 연결하거나 기존 HOLD를 해제하지 않는다.

| 스킬 후보 | 연결 전제·순서 |
| --- | --- |
| official-summary | 검증된 summary operation과 실제 지원 입력 범위. bounded3업무와 일반 문서 요약을 구분한 안내·개별 승인 |
| official-tasks | 검증된 근거/날짜와 기존 사용자 선택·등록 경로. 심화 자동 후보는04 이후 |
| official-draft | 해당 draft policy/Provider/결과 편집·ODT 계약이 검증되면 개별 연결 가능. ChatGPT 미완료를 API 연결의 불필요한 선행조건으로 두지 않음 |
| family-letter | 독립 실제 지원 경로·입력 정책 확인 후 개별 승인. 기존 안내문 템플릿 존재만으로 완성 기능이라고 하지 않음 |

Skill Permission Gate는 스킬 활성/권한/실행 허용을 판단한다. 실제 외부 전송과 LOW/MEDIUM 판단은 공통 Main authority가 한다. 스킬 이름이나 Gate 승인이 MEDIUM 전송 승인을 대체하지 못한다. 수다리는 별도 Provider/마스킹/승인 엔진을 만들지 않는다. 실행 기록은 기존 안전 metadata만 사용하고 원문·건강정보·응답·token을 저장하지 않는다. 알림·출근·앱 시작·환경설정 이벤트에서 AI 호출하지 않는다.

수다리의 programmatic caller는 일반 작성 자식 context의 capability를 빌리거나 raw 원문을 LOW로 대행 전송하지 않는다. Main이 승인한 skill-specific operation/입력 정책을 따르며, 안전한 공개 enum만 보내는 기존 bounded summary는 그 자체의 검증 범위로 독립 연결을 검토할 수 있다.
