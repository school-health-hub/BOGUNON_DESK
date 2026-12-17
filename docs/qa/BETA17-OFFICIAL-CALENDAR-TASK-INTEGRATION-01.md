# beta.17 — 공문 캡처 간편 업무 생성 · Calendar · 완료 UX 통합

## 범위와 기준
- 브랜치: `codex/final-product-experience-fixes`
- 기존 공문 UX 제품 `8b73399ef02bd6f3fd03fb168e883f9c97c96053`, 증거 `bdd374f1b84dddd24b1c82227eb20ccd34a3abfd`를 조상으로 유지.
- 이번 제품 Source: `df599226e006de4160bc3fc244da1b8c2ac968a7`. 기존 Native App Experience, Modern Rose C안, 런처, 학교 주소 자동 설정, beta.17 버전/UpdateWorkGuard를 유지.
- Windows 패키징·공개 Release·main·운영 업데이트: **HOLD**. 설치본을 만들지 않았음.

## 실제 구현
### 달력 → 간편 창
기존 월간 달력 Panel에서 PNG/JPEG 파일 드롭 및 이미지 붙여넣기 이벤트만 처리한다. 텍스트 붙여넣기는 소비하지 않는다. 달력 포커스의 명시적 Ctrl+V에서 전달된 이미지 파일만 읽고 Clipboard 감시를 추가하지 않았다. 드롭 날짜를 수행일/마감일로 전달하지 않는다. 위젯 편집 중에는 입력 진입점을 끈다.

Palette Preload의 제한된 captureOfficial → Main의 Palette sender 검증 → OfficialCaptureInbox의 이미지 헤더·수량·장당/총 바이트 검사 → 소유한 임시 파일 → 기존 officialImages picker/normalize 세션으로 전달한다. Renderer가 지정한 임의 파일 경로는 받지 않는다. 임시 원본은 기존 입력 세션으로 가져온 직후 제거한다.

작은 공문 전용 업무 창은 기존 DesktopSurfaceController의 네이티브 업무 창 인계를 재사용한다. 공문작업실 전체를 열지 않는다. 기존 Home/다른 업무 창이나 설정/위젯 편집이 열려 있으면 강제 전환하지 않고 현재 작업을 먼저 정리하도록 안내한다. 실제 Windows의 투명 창 focus/drop 지원은 NOT RUN이므로 실환경 PASS로 주장하지 않는다.

### 재사용한 분석·검토
OfficialImageInput, 로컬 OCR, 가림 적용본 확인, OfficialAiWorkflow, 전송문 재생성/동일성 검사, 개인정보 검사, 명시적 AI 전송 승인, SummaryTaskReview, 기존 LocalWorkspaceProvider/TaskStore를 공유한다. 새 OCR·AI 엔진·업무 DB는 없다. 선택 이미지를 간편 창으로 인계해 첫 파일 선택을 반복하지 않는다.

기본 흐름은 공문 입력 → 내용 확인 → 업무 등록이다. 후보는 기본 미선택이며 제목·수행일·마감일·제출처·제출방법·업무 내용을 확인/수정한 후 **선택한 업무 등록** 한 버튼으로 등록을 요청한다. 분류·중요도·제출 자료·긴급 표시·원문 근거는 세부 영역에서 확인한다.

기존 구조화 응답은 계속 수용하며, 명시된 수행일/제출 자료/내용/긴급 원문 표현을 선택 필드로 추가했다. 원문에 인용된 전체 연·월·일만 날짜로 채운다. 불명확한 마감은 빈값/확인 안내를 유지한다. 수행일의 기존 오늘 기본값은 사용자가 검토하는 입력값이며, 공문 기한을 오늘로 추정한 값이 아니다. 긴급 표시는 실제 마감일을 바꾸지 않는다.

### 저장·외부 Calendar
기존 version 1 Task 문서에 선택 필드만 추가했다.
- Task.details: 제출처, 제출방법, 제출 자료, 간단한 내용, 원문 근거, 긴급 여부.
- Task.calendarLink: 승인 대상, 고정 요청 ID, 최소 전송 스냅샷, 연계 상태 및 이벤트 ID.
- completedOn: 완료한 당일의 업무 목록 기록 유지용 선택 날짜.
- 문서 taskCalendar: 기본 업무 연계 승인 대상 1곳 또는 비활성.
- 문서 eventCompletion: 계정/서비스/캘린더/이벤트 ID로 구분한 **이 PC의 개인 완료** 식별자.

이전 문서는 그대로 읽고, 원본/백업·revision·충돌 검사는 기존 TaskStore를 사용한다. 추가 필드를 인식하지 못하는 예전 실행본으로의 다운그레이드 호환성은 보장하지 않는다. 새 문서를 구버전으로 열어 강제 변환/초기화하면 안 된다.

설정 → 캘린더 연결 또는 할 일 관리의 **기본 업무 Calendar 설정**에서 쓰기 가능한 Google Calendar 한 곳 또는 현재 BOGUNON 계정의 내 보건업무 일정을 명시적으로 승인한다. 기본값은 외부 전송 안 함. 이미 연결됐다는 이유로 전송하지 않는다. BOGUNON 학교 공동 일정 전체로 무조건 공유하지 않으며, 별도의 학교 공동 일정 API는 추가하지 않았다.

업무 등록을 승인하면 로컬 업무와 고정 연계 요청을 먼저 원자 저장하고, 승인 대상 계정/쓰기 권한을 다시 확인한 뒤 기존 Calendar insert API를 호출한다. Google은 기존 requestId 기반 insert/409 검증, BOGUNON은 기존 UUID 요청 ID/계정 epoch 계약을 사용한다. 실패·응답 유실 시 로컬 업무를 유지하고 기존 요청 ID로 연계만 다시 시도한다. 새 Task를 재생성하지 않는다. 성공한 연계는 다시 insert하지 않는다.

전송 대상은 제목·확정된 마감일 또는 수행일·제출 정보·짧은 내용뿐이다. 이미지, 전체 OCR, 분석 프롬프트, 원문 근거 필드는 Calendar description에 넣지 않는다. 전송 전 기존 개인정보 검사도 실행한다. 연계 실패를 전체 성공으로 표시하지 않는다.

연계 ID가 확인되는 외부 일정은 통합 위젯에서 Task 투영과 중복 표시/집계하지 않는다. 일반 외부 일정의 수정·삭제 계약은 유지한다. 이번 범위는 생성/재시도/표시 연결이며 복잡한 Task↔외부 일정의 양방향 수정/삭제 동기화를 추가하지 않았다.

### 완료 UX와 위젯
월간 달력 Task 투영에 원래 Task ID와 완료 상태를 연결한다. 체크는 기존 완료 저장만 호출하고 상세 열기와 분리한다. 완료 제목은 취소선·낮은 채도로 표시하고 삭제하지 않는다. 완료 해제/완료 숨김을 제공한다.

오늘 수행·오늘 마감·명시적 긴급·미완료 기한 초과 업무를 오늘의 보건업무에 반영한다. 미래 일반 업무를 모두 오늘 목록에 넣지 않는다. 완료한 당일에는 완료 기록을 유지하며 진행률/남은 업무/D-Day는 기존 데이터 경로에서 다시 계산한다. 완료 업무는 미완료 건수와 가까운 마감에서 제외된다. 달력 월 이동 시 해당 월의 Task 투영도 재계산한다.

독립 Google/BOGUNON 이벤트의 체크는 외부 write API를 호출하지 않고 이 PC의 개인 완료만 저장한다. 학교 전체 완료로 취급하지 않는다. 원본 제목을 바꾸거나 삭제하지 않는다. 연계된 외부 이벤트는 같은 Task의 완료 상태를 사용한다.

달력/오늘 업무의 상세 진입은 기존 할 일 관리 화면을 열고 저장된 제출 정보를 다시 보여준다. 바탕화면 전체 Workspace를 강제로 띄우지 않는다.

## 변경 파일
제품: CalendarWidget/Panel/DesktopPanelContext, PaletteApp/Preload/Protocol/DesktopSurfaceController, Main official capture inbox/기존 official images 인계, OfficialQuickCapture/OfficialImageInput/OfficialAiWorkflow/SummaryTaskReview/imageAnalysis/summaryTasks, LocalTask 타입·Provider·selectors·기본 Calendar 설정·상세 화면, Workspace 투영/상태 문구.
QA: 기존 집중 workflow, official-task-calendar 테스트, 변경 UI에 맞춘 기존 공문 테스트, 실제 built Renderer 캡처 스크립트. 개별 파일은 이 Source의 Git 비교에서 확인 가능하다.

## 개인정보·보호
합성 공문과 합성 계정 식별자만 검수에 사용한다. 원본 공문·실제 학교/학생/금융 자료·토큰·암호는 Git/QA 자료에 넣지 않는다. OAuth Client/Scope, 계정 Vault, 학교 주소 설정, 기존 C안 CSS/배치/저장 파일 경로, 업무 도구, SIGNAGE 및 제작소 별도 트랙을 변경하지 않는다.

## 검증
- [최종 Actions 48945856414](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48945856414) — **SUCCESS**, Windows 2025 격리 runner.
- 변경 관련 5개 테스트 파일 **29 PASS**. Main/Renderer/tests TypeScript 검사, 원래 lockfile npm ci, git diff --check, 보호 코드 불변·조상 검사, Production Vite Renderer build PASS.
- 실제 TaskStore의 구형 문서/새 선택 필드 roundtrip, 등록 실패/취소/동일 요청 재시도, Google 계정·쓰기 대상 불일치 차단, BOGUNON owner/epoch 요청 계약, Calendar 최소 설명, Task 상세 편집 중 다른 위젯 완료를 저장으로 되돌리지 않음, 원본 이미지가 아닌 소유 temp 인계·삭제를 확인.
- 새 개인 외부 완료 키의 저장/재읽기는 로컬 문서 검증 범위. 실제 외부 Calendar 화면·서버를 사용한 개인 완료 검증은 NOT RUN이며 서버 상태 변경 PASS가 아니다.
- built 제품 React Renderer 캡처 **36 PNG**, 900×680/1280×800. 합성 Preload·OCR·AI 응답, 외부 네트워크 차단. runtimeErrors **0**, document 가로 overflow **0**.
- Renderer 시나리오에서 1건 선택 저장, 불명확한 날짜, 원문 가림 좌표, 검토 전송문=실제 요청문, 재분석 취소, Calendar 체크/해제/숨김·재로드, 오늘 마감·긴급·기한 초과/미래 분리, 제출 상세, 외부 연계 실패 시 5개 로컬 업무 유지, seed 이미지 간편 창 인계 및 선택한 1건 저장을 실행.
- 자동 실행 성공은 사용자 시각 승인과 구분한다. 좁은 날짜 셀은 제목을 줄임표로 표시하고 전체 제목/상세를 제공한다. 최초 래퍼 때문에 C안 direct-child 레이아웃이 끊긴 문제, 작은 셀의 업무 행 숨김, 큰 내용 입력칸, OCR label 조회 문제를 실제 Renderer에서 확인하고 수정했다. 실패 실행/Artifact는 삭제하지 않았다.
- 이전 OCR 엔진 검증과 기존 Native/설치/실서버 QA는 출처를 보존해 재사용했으며 다시 실행하지 않았다.

[전체 36장 갤러리](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/README.md) · [RESULT.json](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/RESULT.json) · [PNG SHA-256 목록](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/SHA256SUMS.txt)

|대표 화면|900×680|1280×800|
|---|---|---|
|이미지 드롭 표시|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/10-calendar-image-drop-900.png)|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/10-calendar-image-drop-1280.png)|
|간편 창 이미지 인계|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/11-quick-capture-900.png)|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/11-quick-capture-1280.png)|
|복수 업무·제출 정보 검토|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/15-quick-multiple-work-review-900.png)|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/15-quick-multiple-work-review-1280.png)|
|한 업무 선택 등록 완료|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/16-quick-single-work-saved-900.png)|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/16-quick-single-work-saved-1280.png)|
|달력 완료·진행률|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/08-calendar-completed-900.png)|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/08-calendar-completed-1280.png)|
|오늘 우선 업무 및 미래 마감|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/12-priority-and-future-tasks-900.png)|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/12-priority-and-future-tasks-1280.png)|
|저장된 제출 상세|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/13-submission-details-900.png)|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/13-submission-details-1280.png)|
|Calendar 연계 실패|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/14-calendar-link-failure-900.png)|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/14-calendar-link-failure-1280.png)|

[QA Artifact 16604642368](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48945856414/artifacts/16604642368), 4,035,819 bytes. 만료 **2027-01-11 16:16:25 KST** (07:16:25 UTC). ZIP SHA-256: `afc7a0b89162c0326ef187f9c88e908ed9de058ca79592fa27a3eddcd6274bf3`. 합성 PNG/결과만 포함하며 EXE·실제 사용자 이미지·인증정보는 없다.


## 실제 Windows 및 외부 검증 — NOT RUN
Windows 캡처 도구 Clipboard, Explorer 네이티브 드롭, 투명 Palette의 실제 OS focus, 네이티브 창 인계/닫기, DPI/다중 모니터, 실제 AI 호출, Google/BOGUNON 실서버 CRUD·계정 복원은 이번 Source에서 수행하지 않았다. 기존 PASS는 출처를 보존해 재사용하며 새 실연동 PASS로 바꾸지 않는다. 합성 Renderer의 재로드/실제 TaskStore 재읽기는 제품 전체 종료 후 Windows 재실행과 구분한다.

사용자 GitHub 시각 승인 전 **패키징 HOLD**. 공개 배포/운영 송출 승인은 별도다.

## 원격 보존 및 판정

- 제품/검증 Source: `df599226e006de4160bc3fc244da1b8c2ac968a7`.
- 캡처 증거 및 보고서 작성 직전 원격 HEAD: `6ff76942049970e37150345ec6989f4147b722b6`. 이후 이 보고서·갤러리 색인만 정상 fast-forward로 추가한다. 최종 보고서 커밋 HEAD는 완료 응답과 GitHub commit history에서 확인한다.
- 기준 `bdd374f...` 대비 ahead/behind 확인: ahead, behind 0. 기능 분기·main 병합·force push 없음. 최종 비교에서 삭제된 파일 없음. 이전 A/B/C·Native·공문 이미지 검수 자료를 보존했다.
- **CONDITIONAL — Cloud 구현·집중 검증 완료, 사용자 시각 승인/실제 Windows·실서버 후속 확인 필요. 패키징 HOLD.**

### 제품 변경 파일

```text
electron-p0/local-tasks.ts
electron-p0/main/desktop-surface-controller.ts
electron-p0/main/main.mts
electron-p0/main/official-capture.ts
electron-p0/palette-protocol.ts
electron-p0/preload/palette-preload.cts
electron-p0/preload/preload.cts
electron-p0/protocol.ts
electron-p0/renderer/P0App.tsx
electron-p0/renderer/SurfaceSettings.tsx
electron-p0/renderer/adapters/workspace.ts
electron-p0/renderer/local-tasks/LocalTasksPanel.tsx
electron-p0/renderer/local-tasks/LocalWorkspaceProvider.tsx
electron-p0/renderer/local-tasks/TaskCalendarSettings.tsx
electron-p0/renderer/local-tasks/selectors.ts
electron-p0/renderer/local-tasks/taskCalendarSync.ts
electron-p0/renderer/official-document/OfficialAiWorkflow.tsx
electron-p0/renderer/official-document/OfficialImageInput.tsx
electron-p0/renderer/official-document/OfficialQuickCapture.tsx
electron-p0/renderer/official-document/SummaryTaskReview.tsx
electron-p0/renderer/official-document/imageAnalysis.ts
electron-p0/renderer/official-document/summaryTasks.ts
electron-p0/renderer/official-document/workflow.css
electron-p0/renderer/palette/PaletteApp.tsx
electron-p0/renderer/palette/task-calendar.css
electron-p0/task-links.ts
src/components/Panel.tsx
src/components/desktop/DesktopPanelContext.tsx
src/widgets/CalendarWidget.tsx
src/widgets/PriorityTaskWidget.tsx
src/widgets/TodayTasksWidget.tsx
src/workspace-data/WorkspaceDataContext.tsx
src/workspace-data/types.ts
src/workspace-data/workspaceTodayTaskAdapter.ts
```
