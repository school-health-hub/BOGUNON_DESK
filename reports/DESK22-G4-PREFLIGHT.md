# DESK22-G4 통합 사전 검사

**PARTIAL.** 공개 태그는 beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`까지 확인했다. GitHub 원격은 beta.25 기능별 후보와 별도 baseline QA를 제공한다. GitHub Release API에서도 beta.24가 최신 공개 항목이며 beta.25 공개 태그는 보이지 않았다. 저장소의 beta.25 이슈 검색에서도 승인된 단일 SHA를 증명하는 기록은 확인하지 못했다. 내부 승인 기록의 위치는 통합 담당자가 제공해야 한다. 공식 통합 Windows QA, 통합 Artifact와 실제 통합 회귀는 NOT RUN.

## 선택 이식 증거

`bash scripts/desk22/g4-port-preflight.sh FULL_BASE_SHA`는 G3의 15개 B–C6 항목, C6의 수다리 대응 테스트 두 파일, R4의 controller와 대응 테스트를 임시 index에 적용한다. C6 테스트의 원본은 QA 커밋 `b2490b0d680805ae17dfd228242bf58d21df6096`의 테스트 코드다. workflow와 E2E는 제외한다. R4 `7ac4c42aad340a97aaa39146f93d4b2baf349102`의 유일한 제품 hunk는 Palette 준비 후 workspace 숨김 가드이고 `67151d2894111ff76e7134698b4e2dd5dfec7cfb`는 경합 테스트다.

beta.24의 전체 순서 및 C6 최종 HEAD `a2c2c62143c2cb752a1f322fcb4edf233ac163f2`의 `--r4-only` 양쪽에서 R5 제품·대응 테스트 checkpoint `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be` 대비 지정된 QA 경로 외 diff 0을 확인했다.

| 병렬 후보 | 임시 index 결과 | 통합 확인 |
|---|---|---|
| dialog-electron `99d2d924aa7e05352e0f578926c3cb59cf889822` | 적용 | dialog 소유 창, IPC sender/frame, 취소와 focus 귀환 |
| dialog-ux `d957ddee238a5220b242914b35379af85b8f7679` | .gitignore 해결 재현 후 C1에서 중단 | 해당 트리에 없는 `main.mts`, `preload.cts`, `bridge.d.ts`를 실제 통합 기준에서 대응 |
| newsletter-consent `76f22a06383791c52327ac21aef0c2745dc38659` | 적용 | 동의 전 AI 송신 0, 로컬 HWPX 저장의 오프라인 동작 |
| Sudari 메뉴 `6eae715d3e5fc915d3d32371c5f5b6adcff861fd` | 적용 | 실제 캐릭터 진입, assistant close, 입력과 사용자 검토 보존 |
| Inventory entry `d025ff04f8d1caa1d5d748855fd10919bb491c72` | R4 controller hunk 충돌 | 같은 tool/settings 가드가 이미 존재한다. 하나의 가드를 두고 R4 대응 테스트 및 Inventory 도구 인계를 같이 실행 |
| Update UX `e9d5b6d6fc352103cd247a4df90dcf94c5e30a9a` | 적용 | modal focus 및 업데이트 UI와 종료 lifecycle |
| Baseline QA `d739bec6c8068179575331eb6d035a60f7faeb20` | 적용 | 도구 전용 기준선. 승인 제품 기준으로 별도 확인 필요 |

dialog-ux의 정확한 원본 ignore blob이 일치할 때만 임시 index에서 공개 beta.24의 보호 규칙과 엔진 staging 제외를 포함한 B의 blob을 사용한다. 해당 후보의 diff는 삭제로만 구성된다. 기존 OAuth, 빌드, QA 규칙과 cli/wasm/licenses staging 제외를 모두 유지한다. 다른 SHA나 다른 충돌은 수동 검토 대상으로 남긴다. 적용 결과는 정적 확인이다.

## 통합 실행 순서

1. 승인 기록 URL, 전체 SHA, 승인자와 시각을 기록하고 공통 실행 패키지의 기준으로 고정한다. G4 임시 index 검사와 충돌 검토 후 별도 후보에서만 제품 적용을 진행한다.
2. 같은 Windows image, Node 24.22.1, Electron 45.2.1, lockfile과 synthetic fixture로 npm ci, manifest 해시 확인, Main/Test/Renderer tsc 및 `npm run electron:p0:build:internal`을 실행한다.
3. R5 HWPX workflow의 C2–C6 Playwright 목록 및 엔진 cancel harness를 사용한다. official-document는 read/create/copy-edit, general-writer·newsletter·sudari는 create-only다. 교차 grant/job, 60초 단회 사용, no-clobber, 원본 SHA, flag off lazy 초기화, unavailable 격리, AI 승인 유지, Main/preload sender와 frame을 확인한다.
4. 별도 PNG/PDF 작업에서 startup 경합, tool/settings 및 Sudari lifecycle, dirty·clean native close, 키보드와 focus, 종료·프로필·프로세스 정리를 확인한다. 기존 C6 비교 결과의 77 FAIL과 5 Pending은 참조치다.
5. R5 regression workflow의 `windows-c1-comparison.ps1 -EvidenceDirectory evidence/g4 -BaselineSha APPROVED_SHA -CandidateSha CANDIDATE_SHA`를 사용해 동일 scope로 실패 identity를 비교한다. 최초 시도, 동일 SHA 재시도, 집중 반복을 각각 기록한다.
6. 실패 시 다음 단계 진행을 중단하고 직전 통과 SHA에서 격리 후보를 재생성한다. 공유 후보가 이미 적용된 상태라면 해당 선택 이식 단계만 역순 revert한다. 기본 off 상태를 QA로 확인한다.

기록 필드: 승인 기록, 기준·제품·QA·원격 전체 SHA, OS/runner image, Node/Electron, 변경 hunk, 분류된 회귀 수, Run/attempt, Artifact/digest/만료, 미검증 조건 및 롤백 SHA. 공식 병합은 별도 승인 Gate다.
