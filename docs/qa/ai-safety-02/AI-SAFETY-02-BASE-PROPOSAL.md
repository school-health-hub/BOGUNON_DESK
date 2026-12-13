# 통합 Base 및 단일 작업 환경 제안

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

| 후보 | 재사용성·ancestry | 변경·회귀 위험 | 판정 |
| --- | --- | --- | --- |
| 공통 승인 Base `99ed065f0c10de6381968906ed9be42034d18681` | A/B 공통 조상, D01/D02 기준, 단일 구조를 명시적으로 구성 | B 순수 모듈과 A 창/수명주기를 검토해 재구성해야 함 | 추천 |
| B 제품 Source `c2bd1bc68468d2835b22730968eb3a53300654d1` | 제한 정책·parser·preload·payload callback 이미 있음 | 기존 requests authority를 다시 변경하고 미보호 legacy 및 창 수명주기를 교체해야 함; B 채택으로 오인 가능 | 대안 |
| 최신 안정화 HEAD | C01 다중 창 종료·업데이트 lease 포함 | 승인 Base 밖이며 종료 계약 재분석/회귀 범위 증가 | 별도 승인 후보만, 자동 채택 금지 |

추천은 공통 Base다. B를 버리는 뜻이 아니라 검증된 순수 함수와 A의 UX/수명주기 개선을 함수별 출처 기록으로 재사용하면서 중복 authority를 처음부터 두지 않기 위함이다. merge/cherry-pick 없이 Source별 비교와 재작성 diff를 검토한다. 원본 A/B 테스트 기대값은 보존하고 통합 acceptance를 별도로 작성한다.

승인 후에만 `feature/common-ai-safety-integration` 존재 여부를 재조회한다. 없고 선택 Base가 승인 SHA와 일치할 때만 신규 독립 worktree/branch를 만든다. 이미 존재하면 덮어쓰지 않고 조사한다. 일반 push만 사용한다. 현재 단계에서는 브랜치를 생성하지 않았다.

단일 구현 담당 작업 환경 후보는 현재 Cloud 환경 `/workspace`의 승인 후 신규 독립 worktree다. 현재 B checkout `/workspace/BOGUNON_DESK`는 읽기 전용 원본으로 보존한다. 실제 worktree 경로는 executor의 configured worktree directory 확인 후 확정·chat 연결하고 기록한다. 같은 구현 브랜치를 다른 작업자가 독립 개발하지 않도록 단일 소유 작업 세션을 지정한다. 보조 검토가 필요해도 별도 구현 authority/branch를 만들지 않는다.

보호 ref: A `9a5027530c191efee0bbee1afb56de3a08e6202d`, B `5e2ed1f933db0a0de2e34a524f3baf94a99341c3`, 안정화 `b5f69e8c41e3396204b9f104aa5e168a382a141d`, SUDARI `f0a084b3590e771e0e7f53a9a71c0c15a2629cb5`, beta.18 `9a2654921c6a383b72addf2b55be6b31b1326534`. 이 값은 조사 시점이며 후속 작업마다 재조회한다. 다른 작업자의 전진은 되돌리지 않고 영향만 조사한다.

Base 이후 C01의 Main exit coordinator와 RendererExitGuard 관련 변경은 후속 통합 충돌 후보다. 이번 Base의 available predicate를 보존하는 것만으로 최신 안정화와 호환됐다고 하지 않는다. 후속 통합 시 active exit lease/prepare/commit/abort와 safety cancellation의 순서를 별도 검증해야 한다.
