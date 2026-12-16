# Windows 기준선 비교

동일 GitHub-hosted Windows runner에서 두 Source를 독립 worktree로 만들고 Node 24.22.1, Rust 1.100.1, 같은 `npm ci`, `prepare-tests.mjs`, Vitest 명령으로 비교했다.

| 기준선 | 전체 | PASS | FAIL | Pending |
|---|---:|---:|---:|---:|
| beta.24 `e8c3daf3` | 1,972 | 1,890 | 77 | 5 |
| B1 `d07b123b` | 1,972 | 1,890 | 77 | 5 |

- `DESK22_NEW_REGRESSION`: **0**
- 이름으로 대조된 `BASELINE_EXISTING`: **75**
- `ENVIRONMENT`: 0
- `FLAKY`: 0
- reporter 총 FAIL 77과 이름 기반 분류 75 사이의 2건: 집계 단위 차이로 `UNRESOLVED` 처리

따라서 전체 회귀에서 DESK22 신규 회귀는 관찰되지 않았다. 다만 focused B1 Windows 테스트 4건 실패는 beta.24에 존재하지 않는 신규 서비스 테스트이므로 이 기준선 비교로 면제하지 않고 별도 결함으로 기록했다.

상세 테스트 이름·양쪽 메시지는 run 49699559339 artifact의 `comparison/REGRESSION-DIFF.raw.json`, 원본 Vitest JSON과 log에 보존돼 있다.
