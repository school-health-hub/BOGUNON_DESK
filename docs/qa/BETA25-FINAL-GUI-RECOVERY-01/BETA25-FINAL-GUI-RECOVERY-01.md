# BETA25-FINAL-GUI-RECOVERY-01

## 최종 판정

**PASS — 이번 GUI 복구 및 종합 시나리오 범위.** 기존 누적 기술 검수 1,965 PASS / 66 FAIL / 5 Pending, 신규 회귀0 결과는 재사용했으며 전체 기술 회귀는 실행하지 않았다. 기존66FAIL/Pending5 및 별도 출시 Gate를 해소한 것이 아니며 제품 전체/공개 출시 승인은 HOLD다.

- 동결 제품: d231581a0072cc047e156544912ccbca40f967e2
- 입력 QA HEAD: 75b9d4e353746bbd2edd997dc05759f567c561a8
- 독립 QA 브랜치: codex/beta25-final-gui-recovery01-20261217
- 최종 실행 QA: 2325041e4baea9620c86d3e23882a287c84f3455
- [최초 종합 PASS 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49932815562)
- [전체 원고·디자인 내용 일치 보강 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49933627647)

## STEP 1 — 실행 환경

Microsoft Windows Server 2025 Datacenter, Windows 10.0.26100 x64, Node24.22.1 / Electron45.2.1 / lockfile 고정. 기존 public 저장소 standard windows-2025 runner만 사용. Artifact/cache upload, 유료 runner, 운영 배포 연동 없음. 기존 workflow88개에서 새 브랜치의 push 및 workflow_run 위험 사전 검사. C: 약7GB Guardian 미달로 로컬 실행/빌드/설치 없이 E:에 증거만 보존했다. 내부 CI 실행본 준비는 허용된 source build이며 설치 패키징이 아니다.

실제 cwd, app package의 main entry, absolute/realpath, PE MZ header, 파일 크기/해시, TEMP/TMP·제한된 환경 플래그 및 실제 argv를 기록했다. 두 경로는 같은 249,788,928byte Electron 파일 SHA256 32e357fc856feadd1e51531f47811d2621483e5a58815eb4999154d7c9baea3b를 가리킨다. 원래 mixed-slash explicit, Windows normalized explicit, default resolver 모두 실제 시작·Palette·Main 표시와 메뉴 정상 종료 PASS. 세 Windows 환경이 아닌 동일 runner/binary의 실행 방식3종 비교다.

이전 두 path-not-found는 이번에 재현되지 않았다. 경로 정규화나 fixture가 역사적 원인을 해결했다고 확정하지 않는다. 기존 기록은 UNRESOLVED로 보존한다. Native fixture 누락 가설은 이전 fixture 준비 PASS 재현으로 설명되지 않는다. 이번 경로 집중 검증은 불필요한 Rust/전체 fixture 재생성 없이 내부 앱만 준비했다. 승인 엔진 무결성은 이전 증거 재사용, engine feature flag 기본 off 및 비활성 유지.

이번 QA 자체의 오류도 모두 보존했다: product checkout 기준 의존성 resolver 누락, 존재하지 않는 private Playwright 내부 파일 경로 가정, Palette Home을 Main 열기로 해석한 관찰 계약 불일치. Home은 desktop-surface-controller.ts의 open-workspace → restorePaletteVisibility 경로이며 현재 Palette 복귀 계약이다. 실제 toolbox → Newsletter tool handoff로 Main 표시를 검증했다. 제품의 표시 상태를 강제로 바꾸거나 보호를 해제하지 않았다.

## STEP 2 — 실제 native 확인창

실제 Main 모듈 showRoseConfirmation, 별도 modal BrowserWindow, owner Main id 일치, owner disabled, 초기 cancel 포커스, 실제 native/DOM 포커스 및 승인 버튼 active 상태를 확인했다. 합성 copy만 사용했고 제품 코드는 수정하지 않았다.

실제 mouseMove/down/up를 승인 버튼의 화면 내 rect 중심으로 보낸 결과 decision=true, 창 폐기, owner enabled 복귀 PASS. Enter keyDown/up만 보낸 경우 DOM keydown/keyup가 approve에 도달했지만 decision=null, 창 유지. 같은 focused 창에 keyDown + char(code13) + keyUp를 보내면 승인·닫힘 PASS. 즉 기존 QA 입력이 문자 이벤트를 생략한 것이 확인됐다. 단순 Return→Enter 문자열 교체만으로 해결했다고 기록하지 않는다. 실제 OS 키보드 자체의 제품 결함을 발견한 것은 아니다.

Mouse의 상세 DOM click trace는 창 폐기 후 남기지 않았으므로 수집했다고 주장하지 않는다. 실제 결정·폐기·owner 상태와 native 입력 경로를 증거로 삼는다. 원래 export 취소, Escape, Tab 순서, 파일 미생성 및 Workspace 포커스 복귀 assertion도 유지했다. 공통 dialog나 승인 상태를 mock으로 대체하지 않았다.

## STEP 3 — 연속 종합 시나리오

| 단계 | 현재 결과 | 근거 |
|---|---|---|
| 합성 소식지 원고 작성·반영 | PASS | 첫 기사 제목 수정 및 실제 editor 반영 |
| A4 PNG 실제 저장 | PASS | 2480×3508 PNG, 실제 byte/hash 및 화면 확인 |
| A4 PDF 실제 저장 | PASS | pdf-lib 실제 parse,1page 및 byte/hash |
| 원고 작업 파일 저장 | PASS | actual-saved-manuscript.json, 저장 완료 UI |
| 제품 메뉴 완전 종료 | PASS | 실제 MenuItem, launcher exitCode0; app.exit/kill/app.close 사용 없음 |
| 잔여 프로세스 | PASS | launcher와 실제 Electron 포함 추적 descendant0 및 최종 electron census0 |
| 동일 QA 프로필 재실행 | PASS | 동일 root/runID, 새로운 실제 Electron 실행 |
| 저장 원고 재열기·내용 일치 | PASS | 수정 기사 제목 일치 + 별도 reopened-roundtrip.json 전체 JSON deep equality |
| 다시 정상 종료 | PASS | 실제 제품 메뉴, exitCode0 및 descendant0 |

원본 작업 파일을 덮어쓰지 않고 별도 합성 roundtrip 파일로 다시 저장했다. 비교는 전체 canonical 원고와 디자인을 포함한 working-file JSON 구조 전체다. 프로젝트 전역 제목과 첫 기사 제목은 구분한다. 사용자 전체 프로필 자동 복원이나 OAuth 연결 검수로 확대하지 않는다. 파일을 명시적으로 선택하여 재열었다.

출력 해시와 크기:

- a4-png: 509048bytes, SHA256 8ca0a6981e2841f7a1f6ecada83f389522d90722f181f9e3108913c0ff668d91
- a4-pdf: 253355bytes, SHA256 05761437d334056a74a0e0156f6313b597637b2646c3d2a930f59a893da0c83c

전체 내용 비교: 원본 SHA256 847b9ad9aacb628f0f8f1fa9a388f2f5836c7c6c692bca6231b13cc295dd420a, 재저장 SHA256 847b9ad9aacb628f0f8f1fa9a388f2f5836c7c6c692bca6231b13cc295dd420a. 실제 PNG/PDF는 합성 template/placeholder를 포함하므로 출판 디자인 최종 승인과 별개다. 재시작 시 이미지 원본의 재선택 안내는 기존 계약이며 전체 이미지 byte 자동 복원을 검증했다고 주장하지 않는다.

## 기존 실패와 현재 결과 구분

최초 GUI 실패와 중간 하네스 수정/cancel 전부 EXECUTION-HISTORY.json에 보존했다. 기존 240000ms 시나리오 bound와 출력120000ms, 종료30000ms, descendant15000ms를 유지했으며 timeout 증가/skip/기대 완화 없음. 초기 cancel focus는 같은 기대값을 bounded poll로 확인하여 비동기 준비 경합만 제거했다. 정상 종료의 transport-close는 실제 exitCode0일 때만 허용하며 descendant 검사는 그대로다.

역사적 전체 출력 timeout/시작 오류의 정확한 원인은 UNRESOLVED. 현재 후보의 실제 출력·종료·재실행 PASS와 과거 원인 해소를 동일시하지 않는다. 기존 before-quit 정적 테스트 실패, lifecycle listener warning은 기존 증거와 함께 유지한다. 이번 Main 로그에도 MaxListenersExceededWarning 및 종료 시 p0:tool:dismissed Invalid tool request가 관찰돼 로그 참고사항으로 보존한다. 경고만으로 leak를 확정하지 않으며, 실제 이번 종료·원고 보존을 차단하지 않았다. 해당 로그 원인/개선은 이번 제품 수정 범위에 포함하지 않았다.

## 증거 및 보호

각 단계 timestamps, 실제 창 캡처, native owner/focus/input, actual PNG/PDF/JSON, Playwright JSON·trace 및 stdout/stderr를 분리 보존했다. 로그 chunk 복원 시 SHA256 일치 검증, trace ZIP CRC 검사 PASS. Actions API 로그 텍스트는 LF 정규화한 사본이며 서버 log ZIP 원본 byte와 동일하다는 주장은 하지 않는다. Evidence manifest는 로컬 증거 전체 파일별 SHA256을 기록한다. 공개 QA 제출은 합성 코드와 정제 메타데이터/보고서만 사용하며 프로필·로그인정보·키는 포함하지 않는다. 전용 secret scanner 미설치로 패턴 검사+수동 검토의 한계는 남는다.

제품 d231과 최종 QA의 electron-p0/src/package/lockfile diff 없음. 새 QA workflow/scripts/docs 외 변경 없음. 기존 main/동결 QA 브랜치, 로컬 worktree 미커밋 항목, 운영 설치본·사용자 자료 보호. 별도 저장 원고만 합성 QA 경로에서 생성했다. 실제 AI/운영 인증/DB/설치/업데이트를 사용하지 않았다.

## 남은 출시 Gate

GUI 복구 차단은 이번 후보에서 해제 가능하나 전체 통합 설계방의 후속 승인을 기다린다. 기존 공통66FAIL/Pending5의 출시 영향 검토, 역사적 원인 UNRESOLVED 관리, physical Windows11·고DPI·dual-monitor·실제 OS 파일 대화상자 조작은 별도다. OS save dialog API 응답은 합성 경로로 주입했으므로 실제 OS 사용자 조작은 NOT RUN.

제품 추가 수정·실제 AI 호출·설치본 교체·main 병합·패키징·보안/엔진 재배포 승인·Release/updater·운영 활성화는 계속 HOLD. 전체 기술 회귀 결과를 전체 PASS로 재표현하지 않는다.
