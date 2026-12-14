# FIX REPORT

## 소스 변경

- local-events/local-tasks-store 테스트: 플랫폼별 실제 linked-file fixture, 링크 여부 사전 assertion, primary/backup/root/ancestor 거부 및 대상 무변경 검사. assertion 삭제나 무조건 PASS/skip 없음.
- settings-bootstrap: 실제 패키지와 같은 로컬 context adapter mock; raw13 approved preset/default appearance/Dock 저장 payload와 normalized15 표시를 분리. 저장 대기/실패 미노출, StrictMode 단일 read/write, 기존 사용자 geometry/hidden·추가 저장 없음 보호.
- final04-layout: 임시 responsive projection geometry + ID/비geometry·입력 불변성과 custom reference 보존.
- CalendarWidget tests: 기존7개 높이 경계 기대를 composed visible rows로 유지; modern13/14/23/24/47/48px 경계6개 추가.
- calendar-measured-layout5개: 실제 React CalendarWidget와 합성 jsdom ResizeObserver를 통해 +N 접근성·전체 제목·날짜 callback·resize 전환·console.error 없음. 실제 compositor/픽셀 검수 아님.
- scripts/qa/b20-qa-fix-01.mjs + suites.json: 원래46파일 목록+신규1파일, pending/todo/수집 누락/종료 실패를 fail-closed 처리. E 승인 canonical 경로·reparse 차단·독점 출력 생성, 최소 env allowlist, temp/cache E, 단일워커, 후보 SHA/diff/untracked fingerprint, 단계 receipt와 stderr/stdout 보존. 타입/noEmit 및 한정 lint 모드. 앱/CDP/GUI/캡처/API/빌드 호출 없음.

제품 runtime 파일, package/lockfile/version/Release/main 수정0. 원격 후보는 테스트와 QA 실행기 수정만 포함한다.

## 검토와 실패 이력

읽기 전용 ux_contract_review는 projection 출력 설정/숨김 보존과 실제 overflow 경로 검사 보강을 권고했고 반영 후 추가 지적 없음으로 종료했다. bootstrap_review는 저장 payload 검증, 실행기 승인 경로/독점 생성/실패 receipt/dirty source 결합을 권고했고 최종 검토에서 차단 문제 없음으로 종료했다. 두 검토는 코드 읽기이며 테스트 실행이나 native QA를 했다고 주장하지 않는다.

원본 RED/중간 실패를 지우지 않았다. 첫 TypeScript 시도의 sparse checkout에 school-workspace가 없어 import 오류가 발생했고, 같은 승인 Source의 기존 파일만 복원한 최종 Main/Renderer/Tests 검사3개는 PASS. 기존 실행 상태를 살리기 위해 Portable을 강제 종료하지 않았다.
