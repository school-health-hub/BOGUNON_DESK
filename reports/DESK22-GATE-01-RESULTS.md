# DESK22-GATE-01 — R5 동결 및 beta.25 통합 Gate

**준비 완료 · 공식 통합 및 패키징 HOLD.** R5 독립 후보 PASS를 동결 기준으로 기록했다. 공식 승인 SHA와 승인 기록, Windows 통합 검증, 보안·재배포 승인, 장기 보존처는 각 Gate에서 확정한다.

## 동결 Source와 검증 증거

| 구분 | 전체 SHA |
|---|---|
| R5 제품 | `56dc27b00d49bf888ed5d60243fc84433864154b` |
| R5 동결 후보 | `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be` |
| R5 원격 HEAD | `d62110a70a91e50f6bbe7b61d9f367d929a5b821` |
| G4 원격 HEAD | `9f4035a7eabe3ccfdce0c229fa6632d9d639061d` |
| S4 원격 HEAD | `0ea84e4d59d0f971156f5840f78021f00b60518d` |

세 원격 브랜치와 로컬 clean 상태, R5 제품 → 동결 후보 → 원격 HEAD의 조상 관계를 확인했다. G4 HEAD에서 별도 `docs/desk22-gate-01` 문서 브랜치를 만들었다. 이 보고서 커밋이 문서 브랜치 인계 SHA다.

| 기존 독립 증거 | QA SHA | Actions / Artifact ID |
|---|---|---|
| HWPX UI 5/5, 취소·타임아웃 4/4, 잔여 Electron 0 | `daffad21bf08e9713b55e611e26d7c27be1f174d` | [49840814796](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49840814796) · 17019883553 |
| PNG/PDF 출력, dirty/clean 닫기, 포커스·정리 | `a56c7fa5867d23c18a306f84e412026956985cd4` | [49842465673](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49842465673) · 17021036412 / 17020263252 |
| beta.24·C6 대비 신규 회귀 0, R5 1,915 PASS / 77 FAIL / 5 Pending | `6bc2e23ebca485a3644c7b825f67c9d01d051111` | [49839896092](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49839896092) · 17021461626 / 17022136207 |

위 다섯 Artifact의 GitHub SHA-256 메타데이터가 기존 R5 보고서와 일치했고 2027-01-15 UTC 만료 예정이다. 첫 PNG의 출력 후 창 상태 관측 지연과 재시도 기록은 R5 보고서에 보존됐다. [고정 R5 결과](https://github.com/school-health-hub/BOGUNON_DESK/blob/d62110a70a91e50f6bbe7b61d9f367d929a5b821/reports/DESK22-R5-RESULTS.md)

## A — 공식 기준선 승인 대기

공개 최신 Release는 `v2.0.0-beta.24`이며 Source는 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`, 공개 시각은 2026-12-15 14:19:02 UTC다. 원격 beta.25 태그는 조회되지 않았다. GitHub 이슈 검색에서 beta.25 승인 기록을 찾지 못했고, 연결 계정의 Pages Space 목록에도 설계방이 표시되지 않았다. 내부 단일 SHA·승인자·승인 시각은 모두 미확인으로 기록한다. 아래 브랜치는 병렬 후보이며 Baseline QA는 검증용이다. [GitHub Releases](https://github.com/school-health-hub/BOGUNON_DESK/releases)

**완료 조건** — 전체 통합 설계 책임자가 단일 전체 SHA, 승인자, UTC 승인 시각, 승인 기록 링크, 포함 후보와 제외 범위를 제공하고 저장소 관리자가 원격의 해당 객체를 대조한다. 공개 태그는 배포 근거로 별도 기록한다.

## B — 선택 이식 사전 검사 재현 완료

G4 고정 스크립트를 새 worktree에서 임시 index로 실행했다. 공개 beta.24에서 전체를 이식하고 C6 `a2c2c62143c2cb752a1f322fcb4edf233ac163f2`에서 `--r4-only`를 실행한 결과, 양쪽 모두 지정된 QA·보고서 제외 범위에서 R5와 차이가 0이었다.

| 개별 원격 후보 | 전체 SHA | 사전 검사 및 남은 의미 검증 |
|---|---|---|
| dialog-electron | `99d2d924aa7e05352e0f578926c3cb59cf889822` | 적용 성공. Main dialog 소유권, 제한 IPC, 취소·focus 확인 |
| dialog-ux | `d957ddee238a5220b242914b35379af85b8f7679` | 지정 blob에서 .gitignore 복구 성공. C1 적용 시 `electron-p0/main/main.mts`, `electron-p0/preload/preload.cts`, `electron-p0/renderer/bridge.d.ts` 경로 누락으로 중단 |
| newsletter-consent | `76f22a06383791c52327ac21aef0c2745dc38659` | 적용 성공. AI 동의와 로컬 HWPX 처리 경계 확인 |
| Sudari 메뉴 | `6eae715d3e5fc915d3d32371c5f5b6adcff861fd` | 적용 성공. 캐릭터 진입, 설정 인계, 닫기·재열기, create-only 확인 |
| Inventory entry | `d025ff04f8d1caa1d5d748855fd10919bb491c72` | `desktop-surface-controller.ts`에서 R4의 tool/settings handoff 가드와 충돌. 실제 통합 시 승인된 단일 가드와 Inventory 진입을 함께 검증 |
| Update UX | `e9d5b6d6fc352103cd247a4df90dcf94c5e30a9a` | 적용 성공. 업데이트 UI의 모달·포커스·종료 정책 확인 |
| Baseline QA | `d739bec6c8068179575331eb6d035a60f7faeb20` | 적용 성공. 검증용 SHA |

**완료 조건** — Gate A 승인 후 `bash scripts/desk22/g4-port-preflight.sh APPROVED_FULL_SHA`를 실행한다. B2–C6 제품과 대응 테스트, R4 startup guard와 테스트를 구분해 검토한다. 해당 SHA의 Main bootstrap 등록과 지연 초기화, preload typed bridge와 sender/frame 검증, renderer bridge의 consumer 경계, dialog-ux 경로 매핑 및 Inventory 단일 가드의 의미 검증을 기록한다. 실패 시 다음 단계를 중지하고 별도 후보를 직전 통과 SHA에서 재생성한다. 이미 공유된 후보의 선택 이식 커밋은 승인 후 관련 단계만 역순 revert하고 결과를 재검증한다. [G4 사전 검사 및 롤백 상세](DESK22-G4-PREFLIGHT.md)

## C — Windows 통합 QA NOT RUN

승인 기준선과 통합 후보를 고정하고 같은 Windows image, Node 24.22.1, Electron 45.2.1, lockfile, 합성 fixture 및 준비 명령을 사용한다. 설치·배포 없이 다음 순서로 실행한다.

1. 두 checkout에서 `npm ci`와 `node scripts/electron-p0/prepare-tests.mjs`를 실행한다. manifest SHA-256 `db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5`를 검사한다. `electron-p0/tsconfig.json`, `tsconfig.tests.json`, `tsconfig.renderer.json`에 각각 `npx tsc -p ... --noEmit`을 실행한 뒤 `npm run electron:p0:build:internal`을 실행한다.
2. 고정 HWPX workflow의 focused 테스트와 ODT 계약을 재생한다. official-document는 읽기·생성·사본 편집, general-writer·newsletter·Sudari는 create-only다. 잘못된 sender/frame, cross-consumer grant와 job, 원본 SHA와 no-clobber, flag off의 초기화 방지 및 unavailable 격리를 확인한다.
3. `electron-p0/playwright.config.ts`로 C2–C6 HWPX UI 5개를 실행한다. 실제 dialog·focus, AI 동의, Palette startup 및 설정·Sudari handoff를 확인한다. PNG/PDF는 각각 실행해 실제 파일 검증, dirty/clean native close, 정상 종료와 프로필 정리를 확인한다.
4. R5의 Windows 취소 하네스로 user cancel, 완료 직전 cancel, timeout 및 경합을 실행한다. 종료 후 parent/descendant와 잔여 Electron 0, 출력 및 임시 파일 정리를 기록한다.
5. 고정 QA의 `windows-c1-comparison.ps1 -EvidenceDirectory evidence/gate01 -BaselineSha APPROVED_FULL_SHA -CandidateSha CANDIDATE_FULL_SHA`로 원본 Vitest JSON 두 개를 수집한다. 파일 경로·테스트 이름·중복 순번 identity, 준비 오류, 기존 FAIL·Pending 및 신규·해결 항목을 구분한다. 최초 실패와 동일 SHA 재시도는 둘 다 남긴다.

**완료 조건** — Windows QA 책임자가 기준·후보·QA SHA, runner와 runtime 버전, 원본 JSON, Run·Artifact·SHA-256, 신규 회귀 분류를 제출하고 통합 책임자가 검토한다. [R5 HWPX 하네스](https://github.com/school-health-hub/BOGUNON_DESK/blob/daffad21bf08e9713b55e611e26d7c27be1f174d/.github/workflows/desk22-r5-hwpx-win.yml) · [R5 출력 하네스](https://github.com/school-health-hub/BOGUNON_DESK/blob/a56c7fa5867d23c18a306f84e412026956985cd4/.github/workflows/desk22-r5-render-win.yml) · [비교 QA](https://github.com/school-health-hub/BOGUNON_DESK/blob/6bc2e23ebca485a3644c7b825f67c9d01d051111/scripts/desk22/windows-c1-comparison.ps1)

## D — 보안·라이선스·배포 승인 대기

| 항목 | 검토 가능한 증거 | 보완 및 승인 주체 |
|---|---|---|
| SPDX / CLI | 49개 항목, NOASSERTION 48개 분류 및 staged 고지 근거, `@genoffice/cli` Apache-2.0 선언과 상위 고지 | 공급자가 번들에 들어간 코드·의존성·수정 내역과 고지 적용 범위를 제공하고 법무·배포 책임자가 재배포 범위를 승인 |
| WASM·폰트 | hwp5/rhwp의 고정 Git blob, PDFium npm 배포 바이트, Pretendard와 OFL 근거 | 공급자가 PDFium 내부 vendor·발행 commit·패치·toolchain과 산출물 해시를 연결. 배포 담당자가 앱 폰트, 고지 사본과 QA 폰트 제외를 확인 |
| Windows 보안 | S4 Job Object, Win32 handle 검사·TOCTOU 및 AppContainer 설계 | 보안 책임자가 별도 구현 및 검증을 승인. Job Object hard cap·fail-closed, reparse 및 원본 보호, 제품 outbound 차단은 기능 검증 전까지 NOT RUN |
| 패키징·업데이트 | 고정 리소스 1,500개·83,108,165 bytes, manifest 및 rollback 설계 | 배포 책임자가 별도 패키징을 승인하고 Authenticode와 RFC 3161, 업데이트 payload 무결성, 설치 실패·롤백·사용자 데이터 보호를 실제 검증 |

설치판·업데이트 서명과 제품 보안 격리는 구현 및 검증 대기다. 원본 배포 바이트 일치, 법률상 재배포 승인, 독립 재빌드 성공을 각각 기록한다. [S4 승인 자료](https://github.com/school-health-hub/BOGUNON_DESK/blob/0ea84e4d59d0f971156f5840f78021f00b60518d/reports/DESK22-S4-RELEASE-READINESS.md)

## E — B2/C1 장기 보존 승인 대기

| 원본 | Artifact | ZIP SHA-256 | UTC 만료 |
|---|---:|---|---|
| B2 | 16959216535 | `b38d685fb50a54a46056d74fe6f50eb0552ac89553d4763d9e262622a50fc328` | 2026-12-30 03:30:13 |
| C1 | 16966613516 | `de221f39421f80ca83071b09b09c640ddc4475823b6c0ade339da7da56a1f470` | 2026-12-30 05:37:15 |

기존 Cloud 임시 ZIP 두 개의 SHA-256을 현재 GitHub 메타데이터와 재대조했고 ZIP CRC 검사를 통과했다. 두 Artifact의 메타데이터는 조회 당시 `expired=false`였다. 조직 내 QA·artifact·evidence 저장소 검색 및 연결된 Space 목록에서 승인된 목적지를 확인하지 못했다. 원본은 Cloud 임시 복사본으로 유지하며 Cloud 수명과 GitHub 만료에 따른 유실 위험이 남는다. 외부 업로드는 하지 않았다. [B2 Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49709902671) · [C1 Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49726273997)

**완료 조건** — 조직 저장소 소유자와 개인정보·보안 담당자가 비공개 목적지, 최소 reader/writer 권한, 보존·삭제 정책과 감사 로그를 승인한다. ZIP 내용의 반출 적합성을 검토하고 원본 그대로 전송한 뒤 전송 전후 SHA-256을 비교한다. 별도 승인 reader로 다운로드·CRC·복구 시험을 수행하고 Artifact ID, digest, 전송 및 접근 이력을 남긴다. B2 만료 이전에 우선 처리한다.

## 전체 통합 설계방 인계

설계방의 다음 결정은 **beta.25 공식 단일 SHA 승인 및 증거 보존처 지정**이다. 기준선 승인 후 G4를 실행해 두 충돌의 처리와 의미 호환성을 확인하고, 승인된 Windows 통합 QA에서 원본 증거를 확보한다. 재배포·보안 구현·패키징은 별도 책임자 승인과 검증 이후에 진행한다. 문서 브랜치만 갱신했으며 R5·G4·S4 및 공식 브랜치는 기존 SHA를 유지했다.
