# DESK22-B1 Windows 후속 QA

> DESK22-B-WIN-01 실제 실행 결과는 `DESK22-B-WIN-01-RESULTS.md`, 보안·오프라인·성능 보고서를 참조한다. 실제 Main/IPC harness는 PASS, focused tests는 13/17 PASS로 종합 PARTIAL이다.

승인된 격리 Windows runner에서만 실행한다. `npm ci`와 공식 asset staging 후 `./scripts/desk22/windows-document-engine-qa.ps1 -HwpFixture <기존 검증 합성 HWP>`를 실행한다.

실행기는 제품 build의 `windows-runtime-harness.js`를 Electron 45.2.1 `electron.exe`로 실행한다. Harness는 실제 `DocumentProcessingService`와 제한 IPC handler를 모두 경유하고, 같은 `process.execPath`를 child runtime으로 사용해 HWPX 생성·읽기·사본 편집·원본 보호·취소를 검증한다. HWP는 기존 검증 fixture를 읽기만 한다.

Artifact에는 실행파일 경로, Electron/Node/ABI, runtime/CLI/manifest SHA-256, Main/IPC 경유 여부, 실제 child runtime, 원본/결과 SHA-256, 취소 상태와 실행 후 신규 Electron process 0개를 포함한다. Outbound deny 상태에서도 같은 harness를 실행한다. 콘솔 비노출은 desktop capture 또는 Win32 window enumeration으로 별도 확인한다. Reparse point/UNC/ADS와 `taskkill /T /F`도 Windows에서만 PASS 처리한다.

비밀·문서 본문·사용자 경로는 Artifact에 넣지 않는다. Portable/NSIS 패키징은 DESK22-D 승인 전 수행하지 않는다.

현재 판정: **PARTIAL**.
