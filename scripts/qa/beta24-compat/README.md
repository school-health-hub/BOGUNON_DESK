# BETA24-COMPAT-02

QA 전용 함수다. 실행 호스트는 승인된 운영 QA 프로필에 접근할 수 있고 정상 Electron 로그인을 사용할 수 있어야 한다. 공개 beta.23 기준은 bb1a9cc373c1ed1be5f80d8396653d15173f0586이다.

기존 격리 QA 컨트롤러에서 beta.23 Main의 초기화 순서대로 생성한 DesktopHostedRuntime을 준비한다. 기존 AccountService와 Electron 세션을 그대로 사용한다. 승인된 계정의 세션을 복원하고 최초 로그인 또는 본인인증이 필요한 경우에만 공식 제품 로그인 화면을 사용한다. 테스트 프로필과 운영자 일상 프로필을 섞지 않는다.

Main에서만 live-read.mjs의 verifyBeta23Inventory에 기존 runtime, 승인된 QA 학교 UUID, 예상 역할을 전달한다. Renderer나 Preload에 새 권한을 추가하지 않으며 출시 빌드에도 이 파일을 포함하지 않는다. QA 컨트롤러에 붙이는 함수이므로 단독 실행 CLI는 제공하지 않는다.

OUTPUT에는 검수 시각, beta.23 소스와 사용한 QA 컨트롤러 식별자, 함수가 반환한 판정만 남긴다. 학교 ID와 서버 응답 원문을 출력하지 않는다. FAIL은 종료 실패로 반영한다. 로컬 fixture 성공은 운영 PASS로 취급하지 않는다.

GitHub Actions의 기존 beta.23 RC Windows 작업을 패키징 및 격리 검수에 재사용한다. 운영 인증 단계는 승인 프로필이 이미 존재하는 호스트에서만 실행한다. 임시 GitHub-hosted Windows Runner에는 로컬 프로필 및 세션 자격 증명을 전달하지 않는다. 출시 작업에는 비식별 판정만 넘긴다.

## 로컬 Codex 연결 및 실행

```powershell
git fetch origin refs/heads/qa/beta24-compat-03
git worktree add --detach ../beta24-compat-03 FETCH_HEAD
Set-Location ../beta24-compat-03
node --test scripts/qa/beta24-compat/live-read.test.mjs
```

컨트롤러 연결 위치는 `electron-p0/main/main.mts`의 `desktopRuntime=new DesktopHostedRuntime(...)` 이후다. 로컬의 폐기 가능한 QA 빌드에서만 아래 어댑터를 Main의 준비 완료/인증 완료 콜백에 한 번 등록한다. QA 컨트롤러는 기존 프로필 선택과 필요 시 기존 앱 로그인을 완료한 다음 콜백을 호출한다. Main의 기존 egress 검증과 AccountService는 그대로 둔다. 파일 경로는 격리 체크아웃의 절대 경로를 사용한다. 학교와 역할은 로컬 QA 설정에서 공급한다.

```ts
// Local QA controller callback after normal app authentication.
const { verifyBeta23Inventory } = await import(pathToFileURL(qaHelperPath).href);
const evidence = await verifyBeta23Inventory(desktopRuntime, qaSchoolId, qaExpectedRole);
console.log(JSON.stringify({ check: 'BETA24-COMPAT-03', ...evidence }));
```

`pathToFileURL`은 `node:url`에서 가져온다. 승인 학교 소속, 예상 역할, 운영 재고 응답을 모두 확인하면 PASS다. 기존 QA 컨트롤러가 결과를 수집하고 FAIL을 실패 종료로 처리한다. 이 훅은 제품 소스에 커밋하지 않으며 별도 IPC나 인증 경로를 추가하지 않는다.

## 합성 결과

`node --test scripts/qa/beta24-compat/live-read.test.mjs` 결과 5 PASS. 정상 순서와 허용 호출, 오프라인 차단, 타교 행 차단, 소속 누락 차단, 민감 오류 상세 출력 방지를 확인했다. 운영 조회는 이 테스트에 포함하지 않았다.
