# beta.19 통합 인계 및 Windows RC 계획

대상 저장소는 `school-health-hub/BOGUNON_DESK`, 브랜치는 `integration/beta19`다. 제품 동결 및 Cloud 집중 검수는 완료했다. 수신 Windows PC에서 checkout 복원·실제 RC 실행은 남아 있어 전체 PC 인계는 **PARTIAL**이다. 제품 SHA는 [인도 기록](BETA19-DELIVERY.json), QA/report SHA와 최종 원격 HEAD는 제출 메시지를 사용한다.

## 수신 PC 복원

최종 제품은 `3bdc5cf39193b5ea5f2d33f925ed4942fe7c8152`, 후속 Host 기준은 `69dafee95a6560e0e6aae3be2809f41a561c9a46`이다. 후속 SHA에는 다중 창 종료 거절 검수가 포함된다. `git diff --name-status 3bdc5cf3 69dafee9` 결과는 QA 파일 4개다.

후속 검수의 종료 거절 관측값은 [실행 로그](docs/qa/beta19/69dafee9/CI-CHECKS.EXTRACT.txt), [LOW 문안 보존 화면](docs/qa/beta19/69dafee9/beta19-low-draft-after-veto.png), [SHA-256](docs/qa/beta19/69dafee9/SHA256SUMS)에서 확인한다.

1. 원격 보존 후 `git ls-remote --heads origin integration/beta19` 결과를 최종 제출 SHA와 대조한다. 별도 경로에 checkout한 뒤 `git status --short --branch`와 `git rev-parse HEAD`를 기록한다.
2. `git diff --name-status b5f69e8c41e3396204b9f104aa5e168a382a141d <제품SHA>`로 실제 변경 목록을 확인한다. QA/report 후속 커밋이 제품 파일을 변경했는지 검사한다. 원본 증거의 SHA-256, 관련 모듈·환경과 실행 핀을 대조한다.
3. 검수 환경은 Node 24.22.3 및 package-lock.json에 고정한다. [Cloud 실행 명세](.github/workflows/beta19-integration-qa.yml)의 격리 runner에서 `npm ci --no-audit --no-fund`, `npm run electron:p0:build`, 고정 Vitest 목록, C01·수다리·desktop Host, disposable DESK17 fixture 순서로 실행한다. 사용자 업무 자료·인증 토큰·실제 DPAPI vault는 전송 대상에서 제외한다. 동기화는 기본 비활성 상태에서 시작한다.
4. [제품 파일 해시](BETA19-SOURCE-SHA256.txt)는 Git 객체에 저장된 118개 변경 파일의 SHA-256이다. Windows checkout에서 줄 끝이 변환될 수 있으므로 제품 SHA에서 읽은 blob 바이트로 재계산한다. 제품 tree는 `4aa72c5cfe7e77f89947731e127c900352f49ddc`다.

## 후속 Windows RC

통합 Cloud 검수의 도구 핀은 Node 24.22.3, Electron 45.2.1, TypeScript 6.0.3, Vitest 5.0.1, Playwright Test 1.64.1, Vite 8.3.0, disposable fixture용 Supabase CLI 2.109.1이다. 신규 PC에서는 잠금 파일로 설치한 뒤 `node --version`, `npm ls electron typescript vitest @playwright/test vite --depth=0`로 확인한다.

| 순서 | 합성 시나리오 | 수락 기준 |
| --- | --- | --- |
| 1 | 승인된 RC를 격리 프로필에서 시작 | 버전·제품 SHA 일치, 기존 설정·일정·할 일·메모와 출처 보존 |
| 2 | 100/125/150/200% DPI, 실제 작업 표시줄·다중 모니터에서 패널 열기 | 기본 360×456 CSS px, 내부 스크롤 0, 네 버튼, 위치·알림·닫기 접근 |
| 3 | LOW 작성창·팔레트·업무 창에 각각 입력 후 취소/저장 중 종료/업데이트 준비 실패 | 입력 보존, 신규 작업 차단·늦은 응답 폐기, 재시도 복원 |
| 4 | 기존 도구 실행과 소식지 이미지 승인·복원·PNG/PDF 출력 | 정상 결과와 원본 Scene 보존, 테스트 산출물 해시 기록 |
| 5 | 격리된 테스트 계정 및 disposable 연동이 승인된 경우 재시작·계정 전환·outbox 재시도 | Windows DPAPI 격리, 버전 충돌과 중복·삭제 보호, 운영망 전송 0 |

Windows에서는 `pwsh -NoProfile -File scripts/measure-storage.ps1`로 C/F 저장공간을 확인하고 Guardian에서 RAM, commit 여유, paging과 응답성을 확인한다. GUI QA는 가용 RAM 4 GiB 이상, C 10 GiB/F 30 GiB 이상에서 시작한다. 빌드·QA 캐시와 증거는 F의 worktree별 격리 경로에 둔다. 운영 업데이트 검수는 별도 승인 조건에 따른다.

## 실패 복구와 자료 보존

제품 SHA의 주요 실행 화면 및 원본 해시는 [Host 증거 설명과 출처](docs/qa/beta19/3bdc5cf3/README.md), [CI 로그 발췌](docs/qa/beta19/3bdc5cf3/CI-CHECKS.EXTRACT.txt), [Host 파일 해시](docs/qa/beta19/3bdc5cf3/SHA256SUMS), [DESK17 fixture 파일 해시](docs/qa/beta19/3bdc5cf3/manifest.json)로 복원한다. GitHub 원본 artifact ID는 synthetic `16705588174`, DESK17 `16705603924`다. Linux에서는 해당 증거 디렉터리에서 `sha256sum -c SHA256SUMS`로 manifest 목록을 확인한다. 전용 scanner 가용성의 제약 때문에 패턴 검사와 합성 화면 확인 범위 밖의 잔여 위험이 있다.

실패한 단계의 제품 SHA·명령·종료 코드·합성 입력 및 오류를 보존한다. 통합 worktree의 대상 변경만 수정하고 영향 검사를 다시 실행한다. 저장 실패 시 원본을 유지하고, 모바일 버전 오류 후 legacy 쓰기를 금지한다. 공유 커밋 철회가 필요하면 일반 revert를 사용한다. 공개 제출은 검사한 합성 화면과 로그만 대상으로 삼고, 증거 누락·환경 미검증은 해당 판정에 기록한다.
