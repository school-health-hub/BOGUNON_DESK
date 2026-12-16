# DESK22-C6-I 수다리 문서 연계 결과

## 판정

**독립 C6 기능 PASS / 누적 후보 PARTIAL**. 수다리에서 사용자가 검토한 현재 답변을 명시적으로 HWPX 새 파일로 저장하는 create-only 흐름을 구현했다. C5-R1 PNG/PDF 실제 render Gate가 BLOCKED이고 보안·라이선스 잔여 위험이 있으므로 C1–C6 누적 후보와 공식 통합은 PARTIAL/HOLD다.

- 기준: C5 최종 `d83999903829551a8d77b3d75e5f2f1378372df3`
- 제품 checkpoint: `c63aa6545dfe8f63fe76f77d2215f2be75c49bad`
- Windows QA Source: `91e3b34c3ce480025f6191b7c8d553dce80510c4`
- 브랜치: `feature/desk22-c6-sudari-document`
- Windows Run: [49795715783](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49795715783)
- Artifact: `16999860979`, `sha256:76988f31aefd85e2ec3a97b73bea93c7f871f1cc59db832b4b81f0169e091c1b`, 만료 `2027-01-15T12:40:55Z`

## 실제 구조와 연결 방식

수다리는 Desktop Palette의 승인 캐릭터 버튼 “수다리 열기”에서 Main의 `SudariAssistantLauncher`를 호출하고, 별도 sandboxed BrowserWindow와 preload를 사용한다. 기존 `sudari.write` 스킬 메뉴는 일반 AI 작성 operation 경로이므로 C6 문서 저장의 제품 진입점으로 사용하지 않았다.

기존 assistant 창에 제목, 검토 답변 기반 HWPX 저장·취소 UI만 추가했다. AI 응답 직후 자동 저장하지 않으며 사용자가 `contenteditable` 결과를 검토한 뒤 저장을 선택할 때의 snapshot만 변환한다. brief, hidden prompt, system message, 대화 history와 다른 기능 원고는 포함하지 않는다. 실제 AI 호출 없이 합성 검토 답변으로 검증했다.

## 권한 및 안전 계약

- `sudari` consumer는 capability, create-hwpx 출력 grant, 생성, 자기 job 조회·취소만 허용한다.
- read-document와 copy-edit, renderer 경로, 실행파일·argv·환경변수, 범용 IPC와 다른 consumer grant/job 접근은 거부한다.
- Main은 실제 low-writer owner에서 consumer를 결정하므로 renderer 요청만으로 general-writer와 sudari를 바꿀 수 없다.
- 전용 preload는 consumer를 `sudari`로 고정하며 Main save dialog, opaque grant, sender/frame/operation 결속, 60초 TTL, 1회 소비, no-clobber와 lifecycle cleanup을 유지한다.
- feature flag 기본 false와 engine unavailable 장애 격리, 사용자 경로·본문 로그 금지, 기존 AI 전송 동의 계약을 유지한다.

## 검증

| 항목 | 결과 |
|---|---:|
| C5 상속 57 + C6 신규/보강 9 focused | PASS, 66/66 |
| Main/Test TypeScript | PASS |
| Electron production build | PASS |
| C2/C3/C4/C5 실제 Windows UI | PASS, 4/4 |
| C6 실제 수다리 캐릭터→전용 preload→Main HWPX | PASS |
| 한글·표·공백 경로, 재열기, no-clobber | PASS |
| 200% 확대·forced-colors·키보드·focus | PASS |
| timeout/cancel, descendant process cleanup | PASS, 잔여 0 |
| beta.24 대비 신규 회귀 | PASS, 0 (기존 77 FAIL, Pending 5) |
| 실제 화면읽기 프로그램 | NOT RUN |

Windows QA는 실제 제품 기본값(`enabled:false`)을 유지하고 격리 QA의 `sudari.json`에서만 수다리를 명시적으로 활성화했다. 초기 harness는 숨겨진 검토 화면의 저장 버튼을 검토 전부터 visible로 기대한 결함이 있었으며, DOM 생성 확인 → 사용자 검토 화면 표시 → visible/focus 검증 순으로 정정했다. 상속 공문 UI 테스트 1회의 비동기 대기 실패는 동일 immutable SHA 재실행에서 통과해 FLAKY로 분류했다. 최종 실행은 실제 UI 5/5, focused 66/66, 원본/no-clobber, user-cancel·near-complete-cancel·timeout·timeout/cancel race의 parent/descendant 종료 및 잔여 Electron process 0을 확인했다.

## 증거 보존과 잔여 위험

B2 Artifact `16959216535`와 C1 `16966613516`은 GitHub 인증 커넥터로 ZIP materialization이 가능함을 확인했다. 만료는 2026-12-30이며 승인된 장기 비공개 저장소가 없어 외부 업로드하지 않았다.

C5-R1의 baseline 공통 PNG/PDF timeout, OS Job Object, 모든 Windows reparse tag handle 검사, 제품 자체 네트워크 강제 차단, 실제 화면읽기 프로그램과 재배포 라이선스 검토는 미해결이다. Electron outbound firewall 검증은 폐기 가능한 runner 조건일 뿐 제품 자체 방화벽 보장이 아니다. beta.25 통합, builder extraResources, 패키징, Release/updater는 변경하지 않았다.
