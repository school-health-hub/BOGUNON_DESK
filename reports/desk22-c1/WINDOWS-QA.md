# DESK22-C1 Windows QA

- Run: https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49726273997
- Source: `773fe3f6552bba88e5d58ee8b5cd512a7b06fa91`
- OS: GitHub-hosted `windows-latest`
- Electron: 45.2.1; Node: 24.22.1; ABI: 150
- Artifact ID: `16966613516`
- Artifact SHA-256: `de221f39421f80ca83071b09b09c640ddc4475823b6c0ade339da7da56a1f470`
- Artifact size: 271,170 bytes

모든 workflow step가 SUCCESS다. 실제 서비스 test는 14.1초, 전체 Playwright 실행은 14.6초였다. 실제 Main, preload, 제한 IPC, `process.execPath`, 고정 CLI/manifest, 합성 HWP/HWPX와 SHA 증거를 Artifact에 기록했다. 방화벽 rule은 test 범위에서만 Electron outbound에 적용하고 `finally`에서 제거했다.

회귀 비교는 beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`와 C1 검증 SHA를 별도 detached worktree에 두고 동일 Node/dependency/prepare/test 조건으로 실행했다. 결과는 기존 실패 77, 신규 0, 해결 0이다.

실패했던 Run `49719935907`, `49720166632`, `49721205170`, `49722494084`, `49723164851`은 staging, QA 경로, 종료 정리, 분류기 결함의 재현 증거로 보존한다. 최종 판정은 SUCCESS Run만 사용한다.
