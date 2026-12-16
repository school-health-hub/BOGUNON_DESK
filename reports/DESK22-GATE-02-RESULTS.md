# DESK22-GATE-02 — 승인 입력, 충돌 및 증거 보존

**PARTIAL — 승인 입력 대기.** R5 동결 제품·테스트 후보 `42e5a0c1e033a9ccc4daa4fd13dc3218f60042be`의 Git commit 객체를 확인했다. R5 `d62110a70a91e50f6bbe7b61d9f367d929a5b821`, G4 `9f4035a7eabe3ccfdce0c229fa6632d9d639061d`, S4 `0ea84e4d59d0f971156f5840f78021f00b60518d`, GATE-01 `5b17a85728cbe28e77f482d3ea76b37b0c752423`의 원격 HEAD를 대조했다. GATE-01에서 분기한 `docs/desk22-gate-02`에는 이 보고서만 추가한다.

## A — beta.25 승인 입력

원격 태그와 GitHub Releases에서 확인한 최신 공개판은 `v2.0.0-beta.24`, Source `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`이다. beta.25 관련 원격은 GATE-01과 같은 여섯 기능 후보와 한 Baseline QA 후보를 가리킨다. GitHub 이슈 검색에서 beta.25 승인 기록이 반환되지 않았고, 연결 Pages Space 목록은 비어 있었다. 공식 단일 SHA·승인자·시각·범위·포함/제외 후보를 확인할 수 없었으므로 **승인 대상 Git 객체 검증과 실제 통합 적용은 NOT RUN**이다. [공개 Releases](https://github.com/school-health-hub/BOGUNON_DESK/releases) · [병렬 후보 원장](DESK22-GATE-01-RESULTS.md)

| G4 입력 검증 | 실제 결과 |
|---|---|
| 입력 없음, `HEAD`, 잘못된 모드 | 종료 2 |
| 존재하지 않는 40자리 SHA | 객체 확인 단계에서 종료 1 |
| dialog-ux 경로 누락, Inventory controller 충돌 | 각각 종료 1, 임시 index에서 중단 |
| beta.24 전체 SHA 및 `--cumulative` | 종료 0, 지정 경로 제외 후 R5 차이 0 |
| 정상 인수 뒤 추가 인수 | 추가 인수를 무시하고 종료 0 |

스크립트는 40자리 소문자 SHA, commit 객체, 모드를 검사하고 임시 index에서 해결되지 않은 충돌을 만나면 중단한다. 승인은 호출자가 확인해야 한다. 운영 체크리스트에서 정확히 SHA와 선택 모드만 전달하고 종료 코드를 확인한다. 이번 단계에서 G4 스크립트 원본은 수정하지 않았다.

## B — 충돌별 해결 준비

### dialog-ux

`d957ddee238a5220b242914b35379af85b8f7679`의 정확한 ignore blob에서 G4가 OAuth 설정·빌드·QA 출력 보호 규칙과 문서 엔진 CLI/WASM/licenses 제외를 보존하는 해법을 재현했다. 이어 C1은 Electron Main, preload, renderer 선언 경로가 모두 없어 중단했다. dialog-ux의 제품 checkpoint `004c2894f2d652d56c32a8576bae0d567cce4243`는 Tauri 계열이다. `AppDialogContext.tsx`와 `useDesktopNavigation.ts`의 공통 확인창·탐색 UX를 참조할 수 있지만, Rust `execute_desktop_action` 실행 경계에는 C1 Electron 경로와 직접 대응하는 파일이 없다.

| C1 Electron 경로 | 승인 기준에서 검토할 연결점 |
|---|---|
| `electron-p0/main/main.mts` | 기존 Window·URL의 `assertSender`와 lifecycle에 C1 handler 등록을 한 번만 연결. 업무포털 review 흐름과 문서 dialog의 Main 소유권을 각각 검증 |
| `electron-p0/preload/preload.cts` | 동결된 typed `electronDocuments`를 유지. dialog 호출·완료는 기존 Electron 채널 계약을 검토 |
| `electron-p0/renderer/bridge.d.ts` | Main/preload와 같은 프로토콜 타입을 노출. 문서 grant/job과 포털 확인 동작을 검증 |

Electron 후보 `99d2d924aa7e05352e0f578926c3cb59cf889822`에는 세 경로가 있고 G4 선택 이식은 임시 index에서 완료됐다. 해당 후보는 경로와 채널을 검토할 참조점이다. 승인 기준에서 Window 소유자, sender/frame, 취소·Escape, 확인 후 실행, focus 복귀, Window 종료와 handler 정리를 Windows에서 입증해야 한다. Tauri 후보의 기존 QA 결과는 해당 제품 계열에 한정된다. [dialog-ux 인계](https://github.com/school-health-hub/BOGUNON_DESK/blob/d957ddee238a5220b242914b35379af85b8f7679/docs/BETA25_DIALOG_UX_HANDOFF.md) · [dialog-electron 인계](https://github.com/school-health-hub/BOGUNON_DESK/blob/99d2d924aa7e05352e0f578926c3cb59cf889822/docs/BETA25_DIALOG_EL_01_HANDOFF.md)

### Inventory entry

`d025ff04f8d1caa1d5d748855fd10919bb491c72`에서 R4 패치가 `desktop-surface-controller.ts`에 충돌했다. Inventory blob `7aaed7ea9856bae607b6360928351e138837a6d2`와 R4 blob `11dc780fca6953ab46ef965e3d76293258b721d1` 모두 Palette 시작 준비 후 **종료 중이 아니며 tool/settings handoff가 없을 때만** workspace를 숨긴다. 지역 임시 스크립트에서 브랜치 SHA와 두 blob, 단일 충돌 경로가 정확히 일치할 때 기존 Inventory blob을 유지했다. 그 상태로 B2–C6 및 R4 대응 테스트까지 이식이 종료 0으로 완료됐다. 제품이나 동결 브랜치에는 반영하지 않았다.

실제 Windows 합격 기준은 Inventory 도구 열린 상태에서 늦은 Palette 준비 완료가 workspace를 숨기지 않는 것, 도구 닫기 및 설정 닫기의 기존 소유권과 Palette 복귀가 유지되는 것, dirty 취소 시 원고가 유지되는 것이다. 이 런타임 검증은 **NOT RUN**이다.

## C — B2/C1 증거 보존

| Artifact | 원본 ZIP SHA-256 | UTC 만료 |
|---|---|---|
| B2 16959216535 | `b38d685fb50a54a46056d74fe6f50eb0552ac89553d4763d9e262622a50fc328` | 2026-12-30 03:30:13 |
| C1 16966613516 | `de221f39421f80ca83071b09b09c640ddc4475823b6c0ade339da7da56a1f470` | 2026-12-30 05:37:15 |

Cloud 임시 ZIP 두 개의 CRC 검사 통과와 원본 SHA-256의 GitHub 메타데이터 일치를 확인했다. 두 Artifact는 조회 시 미만료였다. 연결 조직 저장소의 QA·artifact·evidence 검색과 Pages 목록에서 승인된 목적지를 확인할 수 없었다. Cloud 임시 복사본을 유지했으며 외부 전송은 수행하지 않았다. [B2 원본 Run](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49709902671) · [C1 원본 Run](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49726273997)

조직 저장소 소유자와 개인정보·보안 담당자의 승인에는 목적지와 소유권, 최소 reader/writer 권한, 삭제·보존 기간, 반출 적합성 검토 주체 및 감사 기록이 포함되어야 한다. 승인 후 원본 ZIP을 전송 전후 SHA-256으로 대조하고 별도 승인 reader로 다운로드·CRC·복구를 확인한다. B2 만료 전에 처리한다.

## D — 승인 후 실행 순서

1. 통합 설계방 승인 링크, 승인자, 시각, 포함·제외 범위를 기록하고 지정 SHA와 원격 commit 객체를 대조한다.
2. G4를 실행해 임시 index에서 시작하고 종료 코드와 충돌 경로를 보존한다.
3. 승인 SHA의 Main/preload/renderer 경로와 typed bridge를 확인하고 dialog 및 Inventory의 소유권 해법을 검토한다.
4. 별도 승인 작업의 격리 후보에서 선택 이식하고, 실패 시 직전 통과 SHA로 격리 후보를 다시 만든다.
5. feature flag 기본 off와 unavailable 격리를 검증한다.
6. sender/frame 및 consumer grant/job 격리, 원본 SHA와 no-clobber를 확인한다.
7. HWPX UI 5개와 기존 AI 동의 계약을 검증한다.
8. PNG/PDF 실제 출력을 각각 검증한다.
9. R4 네이티브 창 닫기, handoff, 취소·timeout 및 프로세스·임시 파일 정리를 검증한다.
10. 같은 Windows 환경에서 Main/Test/Renderer TypeScript, production build 및 기준·후보 전체 회귀 비교를 실행한다.
11. 원본 JSON의 파일·테스트 identity로 기존 실패와 신규 실패를 분류하고 Run·Artifact·digest를 보존한다.
12. Windows 통합 결과를 배포 승인과 분리한다. S4의 보안·라이선스·서명 Gate 승인 후 별도 작업에서 패키징을 판단한다. [상세 검증 계획](DESK22-GATE-01-RESULTS.md)

**인계** — 이 단계에서 실행한 QA는 Git 객체·입력·임시 index 검사와 ZIP 무결성 확인이다. 공식 통합, Windows 통합 QA 및 패키징은 NOT RUN이다. 설계방의 단일 기준 SHA 승인과 조직의 비공개 보존처 지정이 다음 결정 사항이다. 문서 커밋이 이 인계 브랜치의 Source이며 제품 Source는 R5 동결 SHA를 유지한다.
