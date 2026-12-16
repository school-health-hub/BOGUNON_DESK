# DESK22-B Windows 후속 QA

승인된 격리 Windows runner에서만 실행한다. 먼저 `npm ci`, 공식 설치 자산 staging을 수행한 다음 `scripts/desk22/windows-document-engine-qa.ps1`을 실행한다.

필수 판정은 Electron 45.2.1 `process.execPath` + `ELECTRON_RUN_AS_NODE=1`, ABI 150, 실제 서비스/IPC 경계의 HWP/HWPX 시나리오, offline firewall 상태, console 비노출, timeout 후 child tree 0개, reparse point/UNC/ADS, Portable/NSIS resource 위치다. 패키징은 DESK22-D 승인 전에는 수행하지 않고 경로 계약만 검사한다.

Artifact에는 Vitest JSON, runtime/CLI/manifest SHA-256, runner OS와 Electron/Node 버전, Authenticode JSON을 포함한다. 비밀·문서 본문·사용자 경로는 Artifact에 넣지 않는다. 합성 정보만 사용한다.

현재 판정: **NOT RUN**.
