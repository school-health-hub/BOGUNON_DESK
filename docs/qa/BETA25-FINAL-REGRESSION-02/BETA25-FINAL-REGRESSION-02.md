# BETA25-FINAL-REGRESSION-02

## 判定 / 범위

최종 판정: **BLOCKED**. 신규 기술 회귀 0건. 전체 테스트 PASS를 의미하지 않는다. 기존 공통 FAIL 66개와 Pending 5개는 유지한다. 공식 beta.25 승인, 패키징 또는 공개 출시 승인을 대신하지 않는다.

- 공식 Electron beta.24 기준선: e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6
- 동결 제품: d231581a0072cc047e156544912ccbca40f967e2
- 입력 QA: 4e3741a7d80fcab4b012ecd081541119c95681f5
- 독립 QA 브랜치: codex/beta25-final-regression02-20261217
- 전체 기술 실행: [49924368549](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49924368549), QA ec34e67d63a57fa5355409f70d19545cc6dfacb4.
- GUI 제한 실행: [49926579653](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49926579653), QA d15886ecc5412a5e4b5ae6c10deae2f2f23607d9; [49927268506](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49927268506), QA ff18d2731e485bf1174e563d7f44faf16a68e8de.

## 환경 및 동일 조건

두 전체 회귀 job은 standard windows-2025 / win25-vs2026 / image 20261207.335.1, Windows 10.0.26100 x64, Node v24.22.1, Electron 45.2.1, Rust 1.100.1 / Cargo 1.100.1에서 실행했다. 각 고정 Source의 lockfile과 원래 prepare-tests를 사용하고 파일 병렬화 없이 workers=1, 재시도 없이 동일 scope를 실행했다. 기준선에 존재하지 않는 후보 승인 native updater helper / engine만 해당 Source에서 준비했다. 이전 run에 runner image 식별 증거가 충분하지 않아 비교용 기준선도 이번에 한 번 실행했다.

각 source npm ci 및 내부 production build는 Cloud runner에서만 실행했다. 로컬 C: 약7GB로 Guardian 미달: 로컬 빌드/설치/GUI 실행 없이 E:에 증거만 기록했다. public 저장소의 기존 standard runner 사용, 유료 runner/Artifact/cache upload 없음. workflow 87개 사전 검사로 새 QA 브랜치 push의 배포/workflow_run 위험을 확인했다.

## 타입 / 빌드 / 원본 보존

기준선과 후보 Main·Renderer·Test TypeScript, Root production build, Electron internal production build, git diff --check 모두 PASS. 엔진0.14.2 1,500파일/83,108,165bytes, manifest db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5 및 파일별 해시 일치. 실제 file symlink 생성/읽기/정리 PASS. Feature flag 기본 off, 운영 엔진 활성화 없음.

후보 실제 HEAD 불변. source-preservation의 normalizedContentChanges=[]; staging이 재생성하는 engine manifest의 플랫폼 EOL/status와 원본 제품 내용 변경을 구분했다. 별도 QA E2E overlay만 untracked로 추가했다. 기존 설치본·운영 프로필·사용자 파일은 접근/변경하지 않았다.

## 전체 회귀 identity 비교

| 항목 | 기준선 | 후보 |
|---|---:|---:|
| PASS | 1897 | 1965 |
| FAIL | 70 | 66 |
| Pending | 5 | 5 |

공통 실패 66, 해소 4, 신규 실패 0, 신규 추가 64(모두 PASS), 누락 0, 신규 Pending 0, load failure 0. 이전 후보의 공통 실패66개는 동일 identity 전부 failed, 이전 Pending5개도 동일 identity로 skipped 유지. 이름만 합산하지 않고 file + fullName + duplicate occurrence로 비교했다. 원본 full.json과 TEST-IDENTITY-COMPARISON.json / HISTORICAL-IDENTITY-COMPARISON.json 참조.

이전 신규 실패12개 전부 현재 누적 회귀 PASS. 계정6/Updater4의 과거 원인은 현재 PASS만으로 ENVIRONMENT/FLAKY로 확정하지 않는다. 기존 분류·최초 실패·제한 재검증을 그대로 연결했다. AI/Dock 승인 계약 정렬 identity도 PASS.

소식지 엄격 RED-GREEN 대응3개와 newsletter-low-consent-authority 20개 모두 PASS. 전용 동의 승인·거부·취소·owner/account/model/payload/1회소비 fail-closed 검증 유지. 실제 AI 공급자 호출은 금지했고 기존 AI 네트워크 차단 preload 및 합성/mock 사용. P1 clean handoff와 widget editing/saving 보호 직접 회귀 identity PASS. 기대값/timeout/skip 수정 없음.

## 실제 Windows GUI 종합 시나리오

현재 종합 시나리오: **FAIL**. 별도 격리 QA 프로필, 실제 Electron BrowserWindow, 합성 원고/이미지, native Rose 확인창 사용. OS 파일 대화상자 응답은 합성 경로로 주입했으므로 실제 OS 대화상자 사용자 조작은 NOT RUN. 물리 Windows11 PC, 고DPI 및 듀얼모니터는 이번에 실행하지 않았다.

최초 실행은 원고 작성/반영 및 출력 취소·포커스 복귀 후 PNG 저장 확인창 닫힘 대기에서 5초 assertion 실패. 하네스의 Return 입력을 Enter로 정렬하고 승인 버튼 실제 포커스 assertion을 추가했다. 제품/안전 assertion/240초 전체 시나리오 bound는 그대로다. 두 번째 실행은 앱 시작 자체가 path-not-found로 실패: 첫 전체 실행의 native fixture 준비를 생략했던 차이를 확인해 원래 준비 절차를 복원했다. 이 시작 실패의 정확한 OS 원인은 미확정이며 제품 결함으로 단정하지 않는다. 모든 실패 로그/trace와 단계 시간을 보존했다. 전체 회귀 재실행은 하지 않았다.

현재 세부 단계 및 출력 파일 해시/bytes/정상 종료 exitCode/descendant census는 GUI-COMPOSITE-RESULT.json에 기록했다. 최초/제한 재시도 결과를 합산해 다수 GUI PASS로 표현하지 않는다. 과거 종합 timeout의 정확한 원인은 이번 결과와 별개로 UNRESOLVED 유지한다.

## 종료 및 기존 실패

동일 제품 d231의 기존 P1 실제 Windows 12개 시나리오 증거는 재사용했다. 저장 완료 도구 종료, 실제 dirty owner 경고/계속편집/저장/폐기, settings/Inventory/widget saving/updater guard를 보호한다. 기존 인벤토리 SHA F813826F07180A5F738B14684F37E9CDBBA3D7198A0A64F5776592CB5C685FA5 불변 확인.

기존 before-quit 정적 identity는 기준선·후보 모두 FAIL 유지. 기존 실제 will-quit에서 합성 candidate store 참조1→0 제거 검증과 정적 before-quit 기대의 차이를 분리한다. 안전한 메모리 zeroization/즉시GC는 검증하지 않았다. 기존66실패를 사용자 영향 없음이나 출시 가능으로 일괄 승인하지 않는다.

## 증거 / 보안 / 잔여 Gate

로컬 원본 JSON·stdout/stderr·실제 캡처·실패 trace는 작업 폴더의 recovered 및 gui-recheck 하위에 보존. 이번 종합 시나리오의 실제 PNG/PDF는 생성 단계에 도달하지 못했다. Actions 로그의 base64 chunk를 복원해 SHA-256 대조했다. 로그 텍스트는 API 응답에서 LF 정규화한 사본이며 서버 ZIP 원본 byte와 동일하다고 주장하지 않는다. 로그 회수 manifest 및 전체 SHA256 인벤토리 별도. Raw 프로필·쿠키·토큰은 수집/업로드하지 않았다. 공개 QA 제출물은 합성 코드 및 정제 보고/identity 메타데이터만: 패턴 검사와 수동 검토, 전용 secret scanner 미설치 잔여 한계 명시.

후속 Gate: 기존66FAIL/Pending5의 출시 영향 승인, 역사적 timeout 및 시작 환경 UNRESOLVED 관리, 물리 Windows11/DPI/dual-monitor/실제 OS 대화상자, 보안 구현·엔진 재배포 승인·패키징 별도 Gate. 추가 제품 수정, 실제 AI/운영 인증/DB, main 병합, 설치본 교체, 패키징/Release/updater 송출은 HOLD.

기존 worktree HEAD/미커밋 항목 및 main/기존 동결 QA 브랜치 보호. 새 QA 브랜치 외 변경 없음. 전체 통합 설계방에 이 결과를 제출하고 후속 승인을 기다린다.

## 미완료 종합 GUI의 정확한 한계

3차 실행도 native fixture 준비 PASS 후 동일 path-not-found로 앱 시작 실패. 준비 누락 가설로 원인이 확정되거나 해소되지 않았다. Enter 입력 수정의 유효성도 앱 시작 이전 차단으로 미검증이다. 최초 승인 확인창 닫힘 실패는 QA 입력/포커스 또는 제품 원인 UNRESOLVED. 현재 종합 PNG/PDF·저장·정상 종료·재열기 완료는 NOT RUN(선행 단계 실패). 기존 출력 및 P1 종료 증거를 이번 종합 PASS로 전용하지 않는다.

각 runner 최종 electron 프로세스 census는 0이지만, Playwright 실패 처리/runner 정리 후 수치이며 이번 종합 정상 종료 PASS 증거가 아니다. QA 도구의 launch 실패 teardown과 제품의 정상 Menu 종료를 구분한다. 다음 최소 작업: 별도 승인 아래 source 동결 상태에서 시작 경로/환경/실행 파일 유효성 및 native confirmation 입력 진단 후 GUI 종합 1회만 재실행. 기술 전체 회귀 반복 불필요. 제품 결함이 확인되면 최소 수정안을 별도 승인 요청한다.
