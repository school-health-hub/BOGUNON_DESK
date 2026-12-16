# SUDARI-OFFICIAL-TASK-UX-02 인계

feature/sudari-official-task-ux · 제품 54879518ede5c4e9c91d5e9df1db125ca016da5d · 테스트 a2c8365a6f21174cff463112d1cca33ddd92eed6

다음 검토는 기존 이미지 응답 실패의 IPC 기대 계약과 재정 리소스를 갖춘 C01 검사를 분리하고, 새 달력 버튼에서 원본 상세로 이동하는 실제 동작을 확인하는 것이다. 통합 버전과 순서는 전체 통합 설계방에서 결정한다.

Windows PowerShell, Node 22.23.3, TypeScript 6.0.3, Vite 8.3.0, Vitest 5.0.1, Electron 45.2.1, Playwright 1.64.1을 사용했다. 새 F: worktree에서 lockfile과 설치된 의존성 버전을 대조한다. scripts/BUILD-STORAGE.md에 따라 디스크·메모리를 재확인하고 아래 명령을 순서대로 실행한다. 기존 프로필 및 기존 출력 폴더 재사용 금지. QA 리소스 경로는 비워 두고 합성 Host만 실행한다.

```powershell
git merge-base --is-ancestor e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6 HEAD
git diff --stat e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6 HEAD
$d=Join-Path 'F:/BOGUNON_DEV/qa' ([guid]::NewGuid())
New-Item -ItemType Directory $d
$env:TEMP=$env:TMP=$d
node scripts/run-with-build-env.mjs --task=check -- node node_modules/typescript/bin/tsc -p electron-p0/tsconfig.renderer.json
node scripts/run-with-build-env.mjs --task=check -- node node_modules/typescript/bin/tsc -p electron-p0/tsconfig.tests.json
node scripts/run-with-build-env.mjs --task=unit -- node node_modules/vitest/vitest.mjs run src/official-document/dateReview.test.ts electron-p0/tests/official-summary-tasks electron-p0/tests/official-image-analysis electron-p0/tests/official-ai-workflow electron-p0/tests/official-calendar-handoff electron-p0/tests/local-tasks-selectors electron-p0/tests/local-tasks-store electron-p0/tests/work-items-sync electron-p0/tests/sudari.test electron-p0/tests/work-items-exit electron-p0/tests/work-items-ui electron-p0/tests/official-capture-ux electron-p0/tests/sudari-assistant-ui electron-p0/tests/sudari-update electron-p0/tests/sudari-provider-state electron-p0/tests/local-tasks-ui electron-p0/tests/official-task-calendar electron-p0/tests/skills-engine electron-p0/tests/skill-operation-bridge electron-p0/tests/update-work-guard electron-p0/tests/ai-safety-preload-contract --maxWorkers=1 --no-cache
${env:RUNNER_TEMP}="$d/final"
$env:GITHUB_ENV="$d/qa-source"
$h="$d/final/desk-electron-devhost"
$env:DESK_QA_RUNTIME="$h/runtime"
$env:DESK_QA_RESOURCES="$h/empty"
$env:DESK_QA_RENDERER="$h/renderer"
$env:DESK_QA_SOURCE=git rev-parse HEAD

$env:GITHUB_SHA=$env:DESK_QA_SOURCE
New-Item -ItemType Directory $env:DESK_QA_RUNTIME
if(!(Test-Path artifacts/electron-host)){New-Item -ItemType Directory artifacts/electron-host}
node scripts/run-with-build-env.mjs --task=frontend -- node scripts/qa/electron-host/rebuild-runtime.mjs
node scripts/run-with-build-env.mjs --task=frontend -- node node_modules/vite/bin/vite.js build --config scripts/qa/electron-host/vite.config.ts
node scripts/run-with-build-env.mjs --task=gui -- node node_modules/@playwright/test/cli.js test -c scripts/qa/electron-host/playwright.config.mjs -g '"Official.UX.02|D0[12]|C01.real.three|C01.another.window"'
```

실행 당시 원본은 F:/BOGUNON_DEV/worktrees/sudari-official-task-ux 아래에 있다. baseline은 Git 인덱스에서 분리한 고정 Base 사본이다. 의존성 junction, profile, trace 및 원본 로그는 Git에 포함하지 않았다. 다른 PC 복원은 미검증이다. 합성 fixture는 src/official-document/dateReview.test.ts, electron-p0/tests/official-summary-tasks.test.tsx 및 scripts/qa/electron-host/host.spec.mjs에 있다. ZIP을 풀어 SHA256SUMS.txt와 비교한다.
