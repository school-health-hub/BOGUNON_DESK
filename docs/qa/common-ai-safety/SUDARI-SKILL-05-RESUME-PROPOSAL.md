# SUDARI-SKILL-05 재개 제안 — 이번 연결 미수행

수다리 4종 official-summary/official-tasks/official-draft/family-letter의 HOLD를 유지한다. 승인 Base에 Skill Engine이 없어 임의 이식·merge하지 않았다. 후속 통합 승인 후 다음 순서로 연결한다.

1. 안정화 D01/D02 및 최신 work-exit와 Skill Engine 완료 Source를 전체 통합 설계방에서 조합하고 실제 Main/Preload owner·종료 계약을 재확인.
2. 공문 요약/업무 추출은 수다리에서 공통 안전 UI를 여는 권한만 부여. Skill Engine에 API 키/토큰/원문을 기록하거나 Provider capability를 직접 추가하지 않음. Main의 common.official-summary-v1 prepare→approve→execute를 그대로 사용. 스킬 grant는 AI 전송 grant가 아니며 별도 검증된 전송 승인 필요.
3. 현재 bounded-public-v1가 지원하는 작은 공용 업무 항목만 제공. 자유 문장/다른 공문 유형/기관명/첨부/이미지를 지원하려면 별도 데이터 최소화·마스킹 정책과 미탐/응답 근거 검증 승인이 선행되어야 함. 기존 AI 4종을 이 제한 구현만으로 모두 정상 지원으로 표시하지 않음.
4. 기안/가정통신문 create는 이번 정책과 목적/schema가 다르므로 별도 operation/policy/응답 검토 계약을 기존 문서 생성 엔진에 맞춰 설계. Provider/인증/문서엔진 복제 금지. ChatGPT도 기존 account/runner 경계 adapter를 별도 검증한 뒤 연결.
5. 기존 검토 화면/업무 등록/문서 편집·ODT 경로만 연결, 사용자 저장 전 쓰기0. SUDARI history는 안전 metadata만 기록. 취소/만료/동시 실행/renderer 종료/계정 변경/업데이트 준비 중 신규실행 및 기존 비AI 호출0 회귀 재검증.
6. 합성 Provider 계약이 통합 Source에서 통과한 뒤 별도 승인하에 실제 계정·실제 비용/품질 검증. 이번에는 실제 Provider 호출·운영 계정·학교 문서·학생정보를 사용하지 않음.

통합 merge, Windows 패키징, Release/업데이트 송출 시점은 이번 승인 범위 밖이다.

보존 직전 원격 common-ai-safety에 별도 구현 9a502753/d8528c9가 발견되었다. REMOTE-DIVERGENCE.md 참조. 수다리 연결 전에 전체 통합 설계방에서 두 계약의 선택/보완 범위와 새 승인 Base를 결정해야 하며 중복 authority를 자동 결합하지 않는다.
