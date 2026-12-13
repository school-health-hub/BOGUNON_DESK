# SUDARI-UX-01BC 완료 보고서

**최종 판정: 승인된 독립 구현·합성 검수 PASS. 확장 회귀 3건은 승인 Base 동일 재현. Windows 운영·C01 전체 통합은 NOT RUN / HOLD.**

- Repository: school-health-hub/BOGUNON_DESK
- 승인 Base: `bf6516c1fc46feebec199ad10c840b19d95c6f42`
- 신규 브랜치: `feature/sudari-compact-assistant`
- 최종 제품 Source: `71efc5e229ea480e78ba2799b27af1b272fe2416`
- 기존 06A 제품 Source: `ddf224d16da02d3104ef24d02fa8a9fefe95bdc3`
- 기존 A checkout: `feature/common-ai-safety` / `9a5027530c191efee0bbee1afb56de3a08e6202d`, 변경 없음
- 제품 checkpoint 1: `2a80c13` 컴팩트 패널·라우팅·집중 테스트 / checkpoint 2: `71efc5e` 작은 작업영역 입력 높이 수정
- QA/report commit은 제품 Source 후 별도 commit이다. 이 파일 자신을 포함한 최종 전체 HEAD는 GitHub commit 메타데이터와 최종 전달 메시지에 기록한다. 자기 자신의 commit SHA를 파일에 넣어 동일 SHA를 보존할 수 없으므로, 이 문서 및 ZIP은 제품 Source와 원격 branch ref를 고정 식별자로 사용한다.

## 1. 실제 구현

수다리 클릭 시 B안 기본 패널을 연다. 기본 360×456 CSS px. 상단 인사말·설정·닫기, 자연어 업무 찾기, 상태 및 취소, 빠른 업무 정확히 4개, 전체 업무·실행 기록·설정을 분리했다. 짧은 오늘 업무 집계는 컴팩트 결과로 표시하고 긴 문서·등록은 기존 도구로 연결한다. 기본에 스킬 카드·실행 이력·보안 상태 카드를 나열하지 않는다.

빠른 업무는 오늘의 업무 / 문서 작성 / 공문 정리 / 할 일 등록이다. 문서 작성은 일반 작성·기안문·안내문/가정통신문, 공문 정리는 로컬 핵심정리·지원 업무 AI 요약으로 이어진다. 상세 목록은 기존 SkillPanel이다. 기존 메뉴·숨기기·알림·업데이트·종료는 더보기에서 보존한다. 기존 위치·크기·9종 PNG와 규칙 알림은 유지했다.

자연어 입력은 외부 AI 응답창이 아닌 **로컬 업무 찾기**다. 일반 Enter는 줄바꿈, Ctrl/Cmd+Enter 또는 버튼은 찾기. 한국어 IME 조합 중에는 실행하지 않는다. 모호하거나 복합·부정 요청은 자동 실행 없이 선택지를 표시한다. 미지원 입력은 지원 범위를 안내한다. 유한 규칙에 없는 자연어를 이해한다고 보장하지 않는다.

| 입력 / 업무 | 실제 연결 |
|---|---|
| 오늘 할 일·업무 | 기존 sudari.today Gate→현재 Task/Event 집계, 완료 제외·중복 제거·한국 날짜 |
| 일정 알려줘 | 기존 Calendar 화면 열기, AI 없음 |
| 할 일 목록 | 기존 Task 화면 열기, AI 없음 |
| 기안문 작성 | sudari.official-draft → assist.text 빈 독립 LOW 작성창 |
| 가정통신문·안내문 | sudari.family-letter → assist.text 빈 독립 LOW 작성창 |
| 문장 다듬기·문서 초안 | sudari.write → assist.text 빈 독립 LOW 작성창 |
| 공문 정리·요약 | 로컬 핵심정리 / 제한 업무 항목 요약 중 명확화 선택 |
| 할 일 등록 | sudari.task-draft → 기존 Main 확인·기존 등록창, 직접 저장 |
| 사진·첨부 분석, 이음오피스, 자동 발송 등 | 지원 범위 안내, 실행 없음 |

일정·Task 화면 직접 열기는 기존 navigation callback이다. 스킬을 실행할 때는 기존 prepare/execute Gate를 거치며, 신규 API·라우팅 Provider·AI operation을 만들지 않았다. 입력에서 제목·날짜를 자동 추출·확정하거나 문서 원문을 끌어오지 않는다.

## 2. 기존 7종 및 HOLD 보호

| Skill | 결과 | operation / 범위 |
|---|---|---|
| sudari.today | PASS | AI 없는 기존 조회, 컴팩트 집계·기존 상세 화면 |
| sudari.task-draft | PASS | 기존 확인 및 LocalTaskComposer, 취소 0쓰기·직접 저장 성공 |
| sudari.document-review | PASS | 기존 규칙 핵심정리, 의미 분석 아님 |
| sudari.write | PASS | assist.text, 직접 입력·합성 결과·검토/복사 |
| sudari.official-draft | PASS | assist.text, 일반 기안 문안. 전체 공문 생성 엔진 아님 |
| sudari.family-letter | PASS | assist.text, 안내문·가정통신문 문안. 발송 엔진 없음 |
| sudari.official-summary | PASS | common.official-summary-v1, 기존 지원 3종 업무 항목만 |
| sudari.official-tasks | HOLD 유지 | 심화 추출 실행 불가 |
| sudari.ieumoffice | HOLD 유지 | 설치·다운로드·실행 불가 |

Registry·Engine·Gate·Router·설정 파일 schema를 변경하지 않았다. 기존 enabled=false는 유지되고, 비활성 작성 스킬 선택 시 DISABLED와 열린 writer 0을 실제 Host에서 확인했다. 기존 이력은 읽고 표시하며 초기화하지 않는다. historyOnly 화면을 닫는 것만으로 다른 실행을 취소하지 않게 했다. 새 DB·승인 저장소·이력 저장소는 없다.

## 3. 권한·개인정보 및 저장 계약

기존 단일 AiSafetyAuthority, Provider·인증·Main 및 production preloads, owner/frame·account/model·최종 payload·일회성 승인·만료·취소 경계를 그대로 재사용한다. 신규 bridge나 승인 토큰을 만들지 않았다. 패널은 기존 Renderer의 스킬 ID 이벤트만 사용하고 LOW context로 입력·파일·clipboard·숨겨진 prompt를 전달하지 않는다. 실제 자식 작성창의 초기 입력이 빈 값이고 parent 문안이 없음을 확인했다. Palette의 범용 Provider 접근과 잘못된 sender/frame·다른 context 권한은 기존 Main에서 거부됐다.

정상 LOW 직접 입력은 추가 Main Rose 전송 승인 0. bounded 요약은 기존 전송 후보 검토와 필요한 Main 승인·120초 만료를 유지한다. 첨부·이미지·일반 공문 전체 전송으로 범위를 확대하지 않았다. 거부·만료·지원 외 입력은 Provider 호출 0이며 늦은 응답을 폐기한다.

로컬 라우팅 중 AI 호출0. 합성 Host는 최종 Provider fetch 경계만 fixture로 주입하고 실제 fetch/net/http/https 및 외부 업무 프로그램 실행을 차단한다. `HOST-SUMMARY.json`, `CONTEXT-LIFECYCLE.json`, 두 COMPACT.json의 realAI/realOutbound/externalProcess/parentPayloadLeaks는 모두0. 테스트용 Electron renderer 프로세스 자체를 외부 업무 프로그램으로 세지 않는다.

AI 결과는 검토 대상이다. 사용자 승인 전 Task·Event·문서 자동 쓰기0. 기존 업무 등록창에서 사용자가 제목을 입력하고 저장한 경우에만 기존 TaskStore 쓰기1 및 실제 목록 반영을 확인했다. compact 등록 취소는 쓰기0. Provider 원본 오류가 UI로 유출되지 않고 기존 입력이 유지됐다. 신규 입력과 결과를 실행 이력·로컬 저장소·console에 기록하지 않는다. 기존 metadata 이력만 사용한다.

개인정보 검사 완전성을 보증하지 않는다. 기존 라벨 없는 가상 복약 문장 미탐·일반 기호 문장 오탐은 미해결이다. 이번 작업에서 탐지 정책을 약화하거나 해결 PASS를 부여하지 않았다. 실제 계정·학교 자료·학생정보·AI API 품질·실제 비용 검증은 NOT RUN이다.

## 4. 입력·취소·종료

패널 문안은 Sudari 상위 메모리 state에 보존한다. 패널 접기·다른 업무 열기·설정 전환·캐릭터 숨김은 입력을 지우는 코드가 없다. 패널 닫기·업무 전환 후 값 유지와 기존 LOW/검토창 dirty 거부·취소·늦은 결과 폐기를 실제 Host에서 확인했다. `useUpdateWorkGuard('수다리 업무 찾기', ...)`로 Base의 기존 미저장 보호에 참여한다. 새로운 영속 초안 저장은 만들지 않았다. 앱 강제 종료·재시작 뒤 복원은 보장하지 않는다.

최신 C01 전체를 이식하지 않았다. 후속 통합 시 WorkExitCoordinator / UpdateWorkGuard / RendererExitGuard의 실제 최신 owner·창 생명주기·저장 중 종료·업데이트 준비·다중 창 dirty 계약을 대조해야 한다. 현재 Host는 다른 업무 영역의 dirty 문안을 보존하는 합성 증거이며 전체 운영 다중 창 종료·업데이트 PASS가 아니다.

## 5. 집중 검수 및 실제 Host

| 검수 | 결과 | 범위 |
|---|---|---|
| Main/production Preload TypeScript | PASS | 최소 QA build의 tsc -p electron-p0/tsconfig.json |
| Renderer TypeScript | PASS | tsc -p electron-p0/tsconfig.renderer.json --noEmit |
| tests TypeScript | PASS | tsc -p electron-p0/tsconfig.tests.json --noEmit |
| 새 라우팅·패널·배치 테스트 | 34 PASS | 입력·복합·IME·부정·미지원·취소·권한 거부·경계 |
| 집중 스킬·수다리·로컬 공문 테스트 | 73 PASS | 신규34 포함, 기존 Engine/Router/today/rules/placement |
| 확장 회귀 | 191/194 PASS | 기존 안전·TaskStore/selector/UI 추가. 아래3건 실패 |
| Base 재현 | 3 FAIL 동일 | local-tasks UI 2건 + selector 1건, 새 기대값으로 덮지 않음 |
| 실제 Electron 기존 흐름 | 3/3 PASS | 900/1280 전체7종 및 context/승인/취소/만료 |
| 최종 compact·배치 | 3/3 PASS | 900/1280 새 흐름2 + 모서리/Dock/작은 화면1 |
| 실제 AI / 운영 인증 / Windows DPI | NOT RUN | 합성 Provider, Cloud Linux만 |

기존 전체 흐름3은 작은 화면 입력 padding의 최종 CSS 조정 전에 실행했다. 그 조정은 max-height480px에서만 적용되고, 해당3의 화면은900×680/1280×800이며 Main·IPC·권한·실행 logic는 동일하다. 최종 CSS 변경 후 영향 있는 compact/확대/배치3은 다시 실행하여 PASS했다. 과거 06A 보고서의 PASS를 이번 결과로 복사하지 않았다.

Base 동일 실패:
1. local-tasks-ui: 동일 이름 checkbox가 복수여서 기존 단일 selector가 실패.
2. local-tasks-ui: 동일 읽기 오류가 복수 영역에 표시되어 단일 text selector 실패.
3. local-tasks-selectors: 완료 제목 기대값 `완료 · 합성 일정·업무`와 현재 `합성 일정·업무` 차이. 앞선 보고의2건 외에 이번 확장 범위에서 확인했으며 승인 Base에서도 재현.

실제 Main factory·AiService·SkillEngine·Router·production Palette/LOW Preload, 실제 Renderer 및 기존 Store를 기존 개발 Host에서 실행했다. 전체 제품 main.mts bootstrap·Windows 설치본 실행과는 구분한다. 테스트 전용 인증·안전 우회 분기를 제품에 추가하지 않았다. 데스크톱 수동 제어 도구는 초기화 오류로 사용할 수 없었으나, 실제 sandboxed Electron Host 자동 검수는 정상 수행했다. CUA 정책을 비활성화하지 않았다.

발견·수정한 새 문제: 상세 모달과 기본 패널 바깥 클릭 간섭, 읽기용 이력 종료 시 불필요한 실행 취소, 작은 작업 영역의 빈 textarea 내부 스크롤바. 테스트 측정 보정: 한국어 공백 assertion, 합성 Dock의 상속 transform 제거, 확대 화면은 Playwright CSS viewport crop 대신 실제 Electron capturePage로 캡처했다. 설계 목업으로 대체하지 않았다.

## 6. 화면·크기·배율

실측 기본360×456 CSS px / 빠른 업무4 / 패널 내부 스크롤0. 결과와 상세는 별도 고정 영역 또는 기존 도구로 분리한다. 실제 Electron 페이지 확대100/125/150/200%에서 기본 overflow0·화면 경계를 확인했다. 작은 작업 영역에서는 높이를 줄이고, 320px 폭 창에서 패널304px로 줄었다. 900×680/1280×800/640×480/320×480 각각4모서리, 합성 Dock40px를 포함한16경계 시나리오 PASS. PLACEMENT.json 참조.

공간이 부족하면 기본 패널이 위젯이나 캐릭터를 임시로 덮을 수 있지만 Dock은 회피하고 패널 닫기 버튼을 제공한다. 폭256px 미만 또는 유효 높이280px 미만에서는 compact 배치를 제공하지 못하는 제한이 있다. Windows 실제 taskbar/workArea·다중 모니터·OS DPI는 NOT RUN이며 실제 제품 수락을 확대하지 않는다.

기본 패널은 Registry 길이를 렌더링하지 않는 고정4개 그룹이다. 전체9종 목록과 실행 기록을 열고 닫아도 기본 크기를 유지한다. 미래 Registry에 실제 신규 스킬을 추가하는 제품 변경은 이번에 하지 않았으며, 임의 신규 스킬 실행 PASS로 주장하지 않는다.

## 7. Storage Guardian

Cloud Linux, 시작 디스크약28GiB·가용RAM약16GiB. 기존 /workspace/skill-tools/node_modules와 Electron45.2.1 재사용. 신규 설치0·캐시/기존 증거 삭제0. 독립 worktree의 build/electron-p0-app 및 artifacts/sudari-ux-01bc로 출력 격리. TEMP=/tmp. TypeScript→집중 테스트→최소 Host build→Host 검수 순서이며 결함 수정 후 관련 검사만 다시 실행했다. Windows F:/C: 규칙을 Linux 볼륨에 가정하지 않았다. RESOURCE.json에 실제 후속 자원 snapshot 포함.

## 8. 실제 변경 파일

- `electron-p0/renderer/palette/sudari/CompactWorkspace.tsx`
- `electron-p0/renderer/palette/sudari/Sudari.tsx`
- `electron-p0/renderer/palette/sudari/local-routing.ts`
- `electron-p0/renderer/palette/sudari/placement.ts`
- `electron-p0/renderer/palette/sudari/sudari.css`
- `electron-p0/renderer/skills/SkillPanel.tsx`
- `electron-p0/tests/compact-routing.test.ts`
- `electron-p0/tests/compact-workspace.test.tsx`
- `scripts/qa/sudari-ux-01bc/build.mjs`
- `scripts/qa/sudari-ux-01bc/compact.spec.mjs`
- `scripts/qa/sudari-ux-01bc/index.html`
- `scripts/qa/sudari-ux-01bc/main.ts`
- `scripts/qa/sudari-ux-01bc/playwright.config.mjs`
- `scripts/qa/sudari-ux-01bc/renderer.tsx`
- `scripts/qa/sudari-ux-01bc/tsconfig.json`
- `scripts/qa/sudari-ux-01bc/vite.config.ts`

QA 증거는 `docs/qa/sudari-ux-01bc/`, 보고서/DELIVERY/gallery/handoff와 ZIP을 별도 QA commit으로 추가한다. 전체 파일 목록은 GitHub Base 대비 compare에서 확인할 수 있다.

## 9. 보호 및 후속 통합

보호 대상 Main/Preload·AI/Skill권한·스토어·9PNG·규칙·UpdateWorkGuard의 byte hash는 PROTECTED-SOURCE.json에서 전부 동일하다. 기존 A 및06A worktree clean·HEAD 동일, push 직전 모든 기존 원격 ref 동일. 신규 branch만 일반 push하며 force/merge/기존 브랜치 변경은 하지 않는다. push 후 최종 local/remote HEAD 및 보호 refs를 재조회해 최종 메시지로 제공한다.

충돌 가능 공통 파일: Sudari.tsx, sudari.css, placement.ts, SkillPanel.tsx. 최신 C01의 Main/preload/exit guard와는 직접 변경 겹침이 없으나 입력 dirty·독립 writer 종료 의미상 통합 검토가 필요하다. beta.19 후속 통합 후보이며 실제 통합·main·패키징·Release·업데이트 송출은 HOLD다.

새로 남은 제품 차단 결함은 발견하지 않았다. 로컬 라우팅은 범용 자연어 이해가 아니고, 모호한 경우 선택지를 요구한다. 입력 한 번으로 직접 AI 작성하는 개선안·심화 공문 분석·HOLD2종·이미지·외부 도구는 이번 범위 밖이다.

## 다운로드 및 Source

- 브랜치: https://github.com/school-health-hub/BOGUNON_DESK/tree/feature/sudari-compact-assistant
- 제품 Source: https://github.com/school-health-hub/BOGUNON_DESK/commit/71efc5e229ea480e78ba2799b27af1b272fe2416
- 기존 보호 Source: https://github.com/school-health-hub/BOGUNON_DESK/commit/bf6516c1fc46feebec199ad10c840b19d95c6f42
- 실제 화면 폴더: https://github.com/school-health-hub/BOGUNON_DESK/tree/feature/sudari-compact-assistant/docs/qa/sudari-ux-01bc
- 전체 ZIP: https://github.com/school-health-hub/BOGUNON_DESK/blob/feature/sudari-compact-assistant/SUDARI-UX-01BC-evidence.zip

ZIP은 실제 PNG·로그·고정 Source patch·설계 아닌 실행 gallery·보고서·DELIVERY·handoff를 포함한다. 기존 저장소 전체/캐시/빌드 설치본은 포함하지 않으며, 제품 Source는 위 Git commit으로 보존한다. 공개 인터넷에 비공개 자료를 게시하지 않았다.
