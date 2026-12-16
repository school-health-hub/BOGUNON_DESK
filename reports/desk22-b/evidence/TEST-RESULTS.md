# DESK22-B 실행 증거

- `npx tsc -p electron-p0/tsconfig.json --noEmit`: PASS, exit 0
- `npx vitest run electron-p0/main/document-engine/document-engine.test.ts electron-p0/main/document-engine/staging.test.ts --no-file-parallelism --maxWorkers=1`: PASS, 2 files / 17 tests, 30.40초
- `npm run electron:p0:build:internal`: PASS, renderer 및 Main production build 완료
- `git diff --check`: PASS
- `npm run electron:p0:test`: 실행 완료. Rust 준비 테스트 59+16 PASS, 이후 Vitest 75 tests 및 1 suite FAIL, unhandled errors 9. 종합 FAIL.
- 주요 기존 실패 원인: `UPDATE_QA_TEMP` 미설정, Electron binary 설치 상태, UI/AI 계약 기대값과 beta.24 실제 Source 불일치. PASS로 기록하지 않음.

실제 엔진 테스트는 mock 정상 경로가 아니다. 공식 자산에서 staging된 IeumOffice 0.14.2로 합성 HWP/HWPX를 처리했다. Mock child는 timeout/cancel/env 격리 예외 경계에만 사용했다.
