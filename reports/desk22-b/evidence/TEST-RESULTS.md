# DESK22-B 실행 증거

- `npx tsc -p electron-p0/tsconfig.json --noEmit`: PASS, exit 0
- `npx vitest run electron-p0/main/document-engine/document-engine.test.ts --no-file-parallelism --maxWorkers=1`: PASS, 1 file / 11 tests, 약 21초
- `npm run electron:p0:build:internal`: PASS, renderer 및 Main production build 완료
- `git diff --check`: PASS
- `npm run electron:p0:test`: BLOCKED, 준비 단계 `spawnSync cargo ENOENT`
- 준비 단계를 생략한 전체 Vitest: native helper/fixture 의존 테스트가 다수 실패하여 판정에 사용하지 않고 중단. PASS로 기록하지 않음.

실제 엔진 테스트는 mock 정상 경로가 아니다. 공식 자산에서 staging된 IeumOffice 0.14.2로 합성 HWP/HWPX를 처리했다. Mock child는 timeout/cancel/env 격리 예외 경계에만 사용했다.
