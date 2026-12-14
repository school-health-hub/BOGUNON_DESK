# SUDARI-UX-02 — Practical AI Assistant 완료 보고서

작성일: 2026-12-14 (Asia/Seoul)

**최종 판정: PARTIAL. 독립 제품 구현·합성 Cloud Electron 검수 완료. Windows Native·실제 AI·통합 및 출시는 미실행/HOLD.**

## 1. 개발 기준 및 보존

- Repository: school-health-hub/BOGUNON_DESK
- Branch: feature/sudari-practical-assistant
- 승인 기준으로 선정한 Base: `fa48787c59628cdc9383c8002dbe614e435b3523`
- 제품 Source: `1c1216e230f2e7a756c6604db452cc0ceb3c4c60`
- QA/report HEAD: 본 보고서를 포함한 후속 커밋. 최종 로컬·원격 SHA는 인계 응답과 GitHub 해당 커밋에서 확인한다. 자기 자신 SHA를 파일에 순환 기록하지 않는다.
- 독립 worktree: /workspace/worktrees/sudari-practical-assistant. 기존 A/06A/UX01 worktree와 브랜치 변경 없음.

`ffbe1addd2c64b4c5d580d03404727e88602a415` → `7fd3ddc6b2f87a73712c63d7e87dedc4e63c1356` → `fa48787c59628cdc9383c8002dbe614e435b3523` ancestry를 확인했다. 첫 구간은 builder.json/package.json 패키징 변경, 두 번째 구간은 workflow/QA/report 9파일이다. RC HEAD가 통합된 C01/Common AI Safety/DESK17과 실제 RC 패키징 계약을 함께 보존하므로 이를 선정했다. 이전 독립 수다리 브랜치를 Base로 사용하지 않았고, 이후 qa/beta19-rc02 변경도 임의 이식하지 않았다. BASE-SELECTION.json 및 PROTECTED-SOURCE.json 참조.

## 2. 실제 제품 흐름

수다리 클릭 → 기존 Skill Gate의 고정 sudari.write 허가 → 기존 실제 독립 LOW 작성 context가 컴팩트 비서 화면으로 열린다. 입력은 이 context에서 사용자가 직접 한 번 작성한다. parent 요청 문자열 전달·반복 입력·중간 실행 관리창이 없다. 기존 일반 writer는 별도 사용 시 그대로 유지된다.

기본 창은 360×392 DIP, 알림 있을 때 약 440 DIP 높이이며 작업 영역과 실제 page zoom에 맞춰 제한한다. 수다리 클릭 위치 가까이에 배치하고 사용자 캐릭터 저장 위치를 바꾸지 않는다. 화면에 맞지 않을 정도의 극소 작업 영역은 실행을 거부한다. 상단 이름·인사·설정·닫기, 축소형 알림, 요청창·전송/취소, 문장 다듬기/메신저 작성/업무 질문 보조 버튼, AI 연결 상태·대화 기록을 제공한다. 큰 2×2 실행 버튼과 모든 스킬 나열은 기본 화면에서 제거했다. 기존 도구·설정·기록은 캐릭터 보조 메뉴(우클릭)에 남아 있다.

연결되지 않으면 “AI 연결 후 수다리와 대화할 수 있어요.”를 표시한다. 입력은 읽기 전용으로 남겨 선택·복사가 가능하며 전송은 차단된다. 설정은 기존 AI 연결 탭을 열고, 기존 설정창이 다른 탭에 열려 있어도 AI 탭으로 이동한다. 새 Provider·키 저장소·인증은 없다.

## 3. 입력·결과·대화 수명주기

- Enter 전송, Shift+Enter 줄바꿈, IME 조합 Enter 전송 방지.
- 실행 중 중복 전송 차단. 실패는 입력 유지+명시적 재시도, 성공은 결과 유지+입력 초기화.
- 명시적 취소는 해당 입력 초기화, epoch와 기존 Authority 취소로 늦은 응답 폐기.
- 일시 닫기는 창을 숨겨 입력·결과를 유지한다. 기존 C01 참가 등록/dirty/종료 승인 계약은 유지한다.
- 결과는 검토·편집·복사할 수 있다. 추가 수정은 결과와 수정 방향을 **보이는 입력창**에 명시하고 사용자가 편집·전송한다. 숨겨진 대화 이력 자동 주입은 없다.
- 최근 최대 10개 결과는 해당 Renderer 메모리에만 있다. 새 대화는 인라인 확인 후 정리한다. 별도 대화 DB 및 영속 저장은 추가하지 않았다.
- 기존 metadata 실행 기록은 보존한다. launcher 기록의 succeeded는 **작성 context 준비 성공**이며 AI 요청별 생성 성공을 뜻하지 않는다. 요청/응답 원문을 기록에 저장하지 않는다.
- 인증 계정 generation 변경은 기존대로 fail-closed. 기존 입력을 무조건 새 계정으로 이전/전송하지 않는다. 안내 후 사용자가 명시적으로 정리하고 다시 열도록 한다. 계정 변경 후 무손실 자동 이전은 HOLD이며 이번 범위의 계약 완화가 아니다.

## 4. 알림·기존 업무 보호

기존 planSudari/koreaTime, localTaskWorkspace/withLocalEvents와 로컬 Task/Event Store를 그대로 재사용하는 on-demand projection이다. 오늘 업무·일정·마감·D-Day·완료 상태를 기존 규칙으로 집계한다. 새 polling·알림 엔진·DB·상시 AI는 없다. 부모의 출근/완료축하/업데이트 알림, snooze·중복 claim·상태별 PNG는 유지된다. 비서 요약은 로컬 보유 자료 기준이며 외부 Calendar 강제 조회나 모바일 동기화를 추가하지 않는다.

알림 선택은 기존 Task 화면으로 이동하며 자동 저장하지 않는다. QA Host에서는 실제 LocalTasksPanel과 실제 Store를 UI 포트로 연결했다. 전체 production main.mts bootstrap/전체 제품 renderer 빌드는 실행하지 않았다. production DesktopSurfaceController의 고정 이동 연결은 Source/타입 검사로 확인했다.

## 5. 권한·전송 계약

단일 AiSafetyAuthority, AiService, Provider·인증, LOW/MEDIUM 정책, 민감정보 차단, owner/frame, Provider/account generation/model 및 최종 payload 결합, 일회성 승인·취소·만료·응답 검증을 교체하지 않았다. 기존 Source에 별도의 HIGH enum이 있는 것처럼 주장하지 않는다. 고위험/민감자료는 기존 선행검사에서 차단된다. 정상 LOW에는 추가 Main Rose 승인을 넣지 않았다.

새 UI 진입점 `p0:sudari:assistant`는 실제 Palette sender/frame 검증과 인자 없는 고정 창 열기만 허용한다. LOW preload navigate는 settings/tasks 두 고정 목적지만 허용한다. parent는 prompt·파일·이미지·clipboard·숨겨진 context를 전달할 수 없으며, AI 실행은 기존 lowExecute와 최종 Authority 경계를 통한다. Skill Gate는 context 열기 허가일 뿐 실제 AI 전송 승인이 아니다. 매 전송에서 sudari.write 비활성 상태와 종료 상태를 다시 검사한다.

건강정보의 라벨 없는 문장 미탐·일반 기호 문장 오탐 등 기존 개인정보 검사 한계는 해결했다고 주장하지 않는다. LOW 분류는 완전한 익명화 보증이 아니다. 기존 MEDIUM 경로·Main Rose 및 bounded 공문은 Source 바이트 보존과 관련 기존 집중 회귀로 확인했으며 신규 실제 MEDIUM Provider 전송은 하지 않았다.

## 6. 사용자 검수 결함별 결과

| 결함 | 이번 결과 |
|---|---|
| 캐릭터와 패널 거리 | 클릭 위치와 workArea 기반 인접 배치, 실제 paired capture 확보 |
| 설정 중복 | 비서 기본 화면 설정 진입 하나, 기존 보조 관리 메뉴 유지 |
| 두꺼운 포커스 테두리 | 얇은 Rose focus-visible로 식별성 유지 |
| 하단 여백 | 360×392 기본 크기, 알림 유무에 따라 축소 |
| 검은 Windows 타이틀바 | 비서만 Rose hidden titlebar overlay 설정; Windows 실물 NOT RUN |
| Rose 불일치 | 기존 Rose 색·버튼·승인 PNG 보존, Linux 실제 화면 확인 |
| 과도한 설명 | 기본 화면 축소, 상세 상태·기록 분리 |
| AI 설정 접근 | 고정 설정 이동+기존 창 AI 탭 retarget 검증 |
| 반복 입력 | 실제 LOW context에 처음부터 직접 입력, 한 번 전송 |
| 중간 실행 관리 | 기본 클릭 경로에서 제거, 기존 도구는 보조 메뉴 |
| 중첩 팝업 | 새 대화 확인 인라인, 단일 작성 context 재사용 |
| 완료 후 이전 요청 | 완료 시 입력 초기화, 결과는 별도 유지 |

## 7. 집중 검수 결과

| 범위 | 신규 실행 결과 | 근거 |
|---|---|---|
| Main/Renderer/test TypeScript | PASS | main-types/renderer-types/test-types.log |
| 관련 안전/Gate/Engine/Bridge/알림/DESK17 집중 | 173/173 PASS, 10 files | focused.log |
| 신규 launcher/UI/placement/projection 최종 | 21/21 PASS, 4 files | new-tests.log; 위 173건과 중복 있으므로 합산하지 않음 |
| C01 coordinator 및 기존 production wiring | 4/4 PASS | c01.log |
| 실제 Linux Electron 업무 흐름 | 9/9 PASS | electron-final.log |
| 최종 projection bundle/export 연결 수정 후 영향 검사 | 2/2 PASS | projection-final.log |
| native paint 동기화 후 paired 실제 캡처 | 1/1 PASS | paired.log; 이전 항목 재검증이므로 합산하지 않음 |
| 실제 Windows/DPI/taskbar/multi-monitor | NOT RUN | 후속 Native QA 필요 |
| 운영 Provider 인증·실제 AI 품질/비용 | NOT RUN | 실제 API 금지 |
| 전체 제품 build/Windows packaging/RC 실행본 수정 | NOT RUN | 승인 범위 외 |

최초 C01 실행에서 자체 증거 출력 디렉터리 부재로 1건 실패했고 해당 디렉터리 생성 후 4/4 통과했다. 기존 기대값을 변경하지 않았다. 최초 native paired 캡처는 compositor paint 이전 촬영으로 비었고, 실제 창 focus/paint 대기 후 재촬영했다. 과거 Base의 전체 회귀 실패를 새 구현 PASS로 승계하지 않았으며 이번 실행 범위에는 신규 미해결 테스트 실패가 없다. 전체 제품 전체 회귀는 반복하지 않았다.

ELECTRON-RESULTS.json은 마지막 선택 실행의 raw 결과이다. 전체 9건 결과는 electron-final.log, 최종 변경 영향 결과는 별도 로그로 구분한다. 스크린샷은 실제 실행물이며 목업이 아니다. 900×680/1280×800은 QA 부모 화면 크기이고, 비서 실제 창은 별도 360×392/440이다. page zoom 1/1.25/1.5/2는 실제 Electron 창 capturePage 및 nativeBounds로 확인했으며 Windows OS DPI 검사와 다르다.

## 8. 실제 실행 경계 및 0회 근거

합성 Provider 응답을 기존 payload builder 이후 최종 fetch 경계에서 주입했다. 실제 Main 모듈·production Palette/LOW preload·실제 Renderer를 실행했다. 실제 AiSafetyAuthority를 사용했고 운영코드에 인증/검사 우회 플래그를 추가하지 않았다. QA profile은 격리된 합성 계정이다.

QA의 전역 fetch/net/http/https/childprocess 및 session 네트워크 차단을 사용했고, 2개 능동 외부 송신 probe를 차단했다. BOUNDARIES.json: realOutbound=0, externalProcess=0, parentPayloadLeaks=0, taskWrites=0; syntheticProvider>0. 단순 realAI 카운터 0만을 네트워크 검증으로 주장하지 않는다. 사용자 문서·clipboard sentinel이 payload에 없는지 검사했다. 알림→실제 Task UI 이동은 syntheticProvider=0, taskWrites=0이다. 기존 스토어·Safety·C01·PNG·패키징 Source 바이트 비교는 PROTECTED-SOURCE.json에 있다.

## 9. Storage Guardian

Cloud Linux, 기존 의존성/Electron Host 재사용, 신규 설치 없음. 착수 및 독립 worktree 후 preflight로 여유 디스크 약 28 GiB, 가용 RAM 약 15~16 GiB를 확인했다. 최종 측정은 STORAGE-GUARDIAN.json: 디스크 27.09 GiB, 가용 RAM 16.59 GiB. 출력은 worktree의 build/electron-p0-app·artifacts/sudari-ux-02 및 격리 /workspace/scratch QA profile. 기존 cache/RC/증거는 삭제하지 않았다. 별도 상주 프로세스나 polling을 추가하지 않았다. BOUNDARIES/LIFECYCLE JSON의 Electron app metrics는 해당 합성 세션 순간값이며 idle baseline/Windows 성능 인증이 아니다.

## 10. 변경·통합 영향

제품 및 QA 소스 변경 31파일은 docs/qa/sudari-ux-02/CHANGED-FILES.txt 참조. 주 충돌 지점은 main.mts, low-writer.ts, DesktopSurfaceController, production preload/protocol, P0App/SurfaceSettings, Sudari.tsx/rules.ts, build.mjs다. 실제 안전 authority/AI services/Skill Engine/Permission Gate/Task/Event 저장/C01 core/PNG/빌더·업데이트·서명 workflow는 바이트 보존했다. rules.ts는 타입 import·최소 구조 타입만 조정했고 기존 rule 함수 구현은 보존했다.

C01의 WorkExitCoordinator/UpdateWorkGuard/RendererExitGuard 및 기존 LOW window 참가·dirty·lease를 유지했다. 실행 중 닫기/숨기기, 늦은 응답, 비서와 다른 업무창의 dirty veto, shutdown 신규 실행 차단을 검증했다. 전체 Windows 종료/업데이트 실제 배포 완료를 뜻하지 않는다. 후속 통합 시 기존 창 registry·owner/frame·C01 참가 등록 및 작업 중 업데이트를 다시 확인해야 한다.

내부 CJS projection은 기존 builder의 main/**에 포함되는 build 산출물이다. eager renderer 파일 import를 피하고 on-demand require하며 projection 실패는 상태 요약 없음으로 격리한다. ASSET-CONTRACT.json은 정적 경로/산출물 확인이며 전체 installer build PASS가 아니다.

## 11. 남은 과제 및 후속 승인 범위

1. Windows Native에서 Rose caption 버튼/drag/접근성/close, DPI 100/125/150/200%, taskbar/Dock·다중 모니터 workArea 실측.
2. beta.19 통합 시 main/preload/C01/settings/build 겹침 수동 검토. 기존 RC는 그대로 보존하고 이 독립 브랜치를 후보로 인계.
3. 실제 AI 연결/운영 계정/품질·비용 검증은 별도 승인 전 HOLD.
4. 계정 generation 변경 후 draft의 안전한 명시적 이전, 대화 영속 저장/진정한 multi-turn 이력은 별도 계약 검토/HOLD.
5. 기존 개인정보 미탐·오탐 개선은 이번 작업 완료 범위에 포함하지 않음.

Windows 신규 패키징, main merge, 실제 beta.19 통합, 공개 Release, 운영 업데이트, 외부 업무 프로그램, 모바일 동기화는 수행하지 않았다.

## 12. 제출 파일

- SUDARI-UX-02-REPORT.md (본 파일)
- INTEGRATION-HANDOFF.md
- gallery.html (실제 Linux Electron 화면, ZIP 해제 후 상대경로로 열기)
- docs/qa/sudari-ux-02/ (원본 PNG·JSON·실행 로그·Source/보호 증거)
- SUDARI-UX-02-evidence.zip (위 자료+제품 변경 patch; 설치본/운영 데이터 없음)

최종 원격 HEAD를 사용한 GitHub HTTPS URL을 인계 응답에 제공한다. 비공개 저장소라면 권한 있는 GitHub 계정 로그인이 필요하다. Cloud 내부 경로만으로 전달하지 않는다.
