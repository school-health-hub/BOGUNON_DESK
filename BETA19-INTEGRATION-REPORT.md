# BOGUNON DESK 2.0 beta.19 통합 보고서

수다리·종료 보호 통합 `f09033b1`과 DESK17·로컬 업무 통합 `423fee1d`에 이어, 미완료 온라인 작업 종료 보호와 로컬 업무 편집을 `a52505f4`에서 수정했다. 제품 Source `3bdc5cf39193b5ea5f2d33f925ed4942fe7c8152`는 세 preload에서 종료 이벤트 구독 시 IPC 객체가 Renderer로 반환되는 경로를 차단했다. 승인 Base 대비 118개 변경 경로와 상태를 [실제 변경 파일 목록](BETA19-CHANGED-FILES.tsv)에 기록했다. [Source 재검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49184929003)

| 통합 입력 | 제품 | 승인 HEAD | 적용 범위 |
| --- | --- | --- | --- |
| beta.18 안정화 | `28fde9bce0771d1032ae6a3f2e0c448e0c030971` | `b5f69e8c41e3396204b9f104aa5e168a382a141d` | 시작 Base, D01·D02·C01 |
| 수다리 | `71efc5e229ea480e78ba2799b27af1b272fe2416` | `6ce51bda30b7820da6789fff9bb2501a01f83586` | 컴팩트 화면, 단일 AI authority·Skill Engine과 승인 업무 |
| DESK17 | `0e54c20e34c2825d1779a96adecc900a07a0638d` | `c34442035b09d91739fa1bdf29fb67613136ee48` | 계정 격리·일정/할 일·버전 및 outbox, 기본 비활성 |
| 모바일 DESK17-G | 별도 저장소의 최종 승인 제품 | 별도 승인 기준 | 양방향 계약 대조, 공개 저장소로 원본 복사 금지 |

수다리 최종 후보에 포함된 AI-SAFETY-02·03B/C, Skill Engine, AI Skills, 06A, UX-01B/C는 기능별로 한 번 반영한다. 원본 보고서와 기존 QA는 고정 SHA로 참조한다. 파일별 적용 및 충돌 해소 기록은 [통합 매트릭스](BETA19-INTEGRATION-MATRIX.md)를 따른다.

## 결과의 적용 범위

추가 QA 커밋은 `69dafee95a6560e0e6aae3be2809f41a561c9a46`이다. 동결 제품 이후 변경은 workflow와 수다리 QA의 `main.ts`, `renderer.tsx`, `compact.spec.mjs` 네 경로다. 두 업무 창이 모두 준비된 상태에서 종료 취소와 닫기 응답을 검사해 양쪽 문안 보존을 확인했다. [검수 전용 변경](https://github.com/school-health-hub/BOGUNON_DESK/compare/3bdc5cf39193b5ea5f2d33f925ed4942fe7c8152...69dafee95a6560e0e6aae3be2809f41a561c9a46) · [추가 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49185499054)

최종 전체 검수 run 49184929003은 성공했다. 집중 Vitest 33개 파일 369/369, C01 coordinator, 컴팩트 실행 7/7, production desktop·Dock·Launcher·공문, disposable DESK17 fixture의 실행 근거를 각각 기록했다. 보호 브랜치 네 개의 제품 검수 종료 시점 원격 SHA는 시작 전 값과 일치했다. 원격 QA/report 커밋은 최종 제출 시 별도 확인한다.

저장 호환성은 기존 AccountService·계정 epoch 및 AccountVault 구현을 사용한다. DESK17 outbox는 기존 vault 형식의 격리 경로 `work-data/desk17-outbox`에 계정별로 기록한다. 기존 로컬 일정·할 일·Google Calendar의 ID와 저장 위치를 유지하며 이 통합에는 운영 DB migration이 없다. 실사용자 프로필 바이트와 Windows DPAPI 재시작은 후속 RC 확인 대상이다.

| 원격 보호 ref | 시작 전과 후속 QA push 후의 SHA | 대조 |
| --- | --- | --- |
| main | `b44c6c64995738af13a969352b4ccdac87af16e9` | 일치 |
| fix/beta18-stabilization | `b5f69e8c41e3396204b9f104aa5e168a382a141d` | 일치 |
| feature/sudari-compact-assistant | `6ce51bda30b7820da6789fff9bb2501a01f83586` | 일치 |
| feature/desk17-mobile-sync | `c34442035b09d91739fa1bdf29fb67613136ee48` | 일치 |

최종 실행 화면 101장은 수다리 Host 94장, production desktop 5장, DESK17 fixture 2장이다. [기본 패널](docs/qa/beta19/3bdc5cf3/900x680-compact-01-home.png) · [문서 작성 선택](docs/qa/beta19/3bdc5cf3/900x680-compact-06-writing-group.png) · [결과 검토](docs/qa/beta19/3bdc5cf3/900x680-04-result-review.png) · [미저장 입력 보호](docs/qa/beta19/3bdc5cf3/900x680-12a-sudari-close-protection.png) · [오류](docs/qa/beta19/3bdc5cf3/900x680-13-safe-error.png) · [오늘 업무](docs/qa/beta19/3bdc5cf3/900x680-compact-11-today.png) · [바탕화면과 Dock](docs/qa/beta19/3bdc5cf3/desktop-dock.png) · [Launcher](docs/qa/beta19/3bdc5cf3/desktop-tools.png) · [공문작업실](docs/qa/beta19/3bdc5cf3/desktop-official-workspace.png) · [DESK17 업무](docs/qa/beta19/3bdc5cf3/electron-task-panel.png)

실제 AI Provider, 운영 계정·DB, 외부 업무 프로그램, Windows 설치본 패키징, 공개 Release 및 업데이트 송출은 HOLD다. 정상 LOW 작성 및 일반 업무의 접근성, 종료 거절 시 입력 보존, 전송 검토와 사용자 설정 호환성을 통합 Source에서 검증한다. 개인정보 탐지에는 문맥에 따른 미탐·오탐 가능성이 있다.
