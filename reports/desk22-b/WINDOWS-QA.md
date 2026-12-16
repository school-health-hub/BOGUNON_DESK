# DESK22-B1 Windows 후속 QA

승인된 격리 Windows runner에서만 실행한다. `npm ci`와 공식 asset staging 후 `./scripts/desk22/windows-document-engine-qa.ps1 -HwpFixture <기존 검증 합성 HWP>`를 실행한다.

실행기는 제품 build의 `windows-runtime-harness.js`를 Electron 45.2.1 `electron.exe`로 실행한다. Harness는 실제 `DocumentProcessingService`와 제한 IPC handler를 모두 경유하고, 같은 `process.execPath`를 child runtime으로 사용해 HWPX 생성·읽기·사본 편집·원본 보호·취소를 검증한다. HWP는 기존 검증 fixture를 읽기만 한다.

Artifact에는 실행파일 경로, Electron/Node/ABI, runtime/CLI/manifest SHA-256, Main/IPC 경유 여부, 실제 child runtime, 원본/결과 SHA-256, 취소 상태와 실행 후 신규 Electron process 0개를 포함한다. Outbound deny 상태에서도 같은 harness를 실행한다. 콘솔 비노출은 desktop capture 또는 Win32 window enumeration으로 별도 확인한다. Reparse point/UNC/ADS와 `taskkill /T /F`도 Windows에서만 PASS 처리한다.

비밀·문서 본문·사용자 경로는 Artifact에 넣지 않는다. Portable/NSIS 패키징은 DESK22-D 승인 전 수행하지 않는다.

## DESK22-B2 실행 결과

- Run `49705962218`: 전체 beta.24/B2 비교와 실제 서비스 SUCCESS
- Run `49709902671`: 77개 회귀 identity 최종 재분류와 실제 서비스 SUCCESS
- focused tests 17/17 PASS
- 실제 descendant process timeout/cancel 후 잔여 0 PASS
- 콘솔 비노출, Electron 잔여 process 0, outbound deny 로컬 처리 PASS

현재 판정: **PASS (독립 Windows QA 범위)**. 패키징과 제품 통합은 HOLD다.
