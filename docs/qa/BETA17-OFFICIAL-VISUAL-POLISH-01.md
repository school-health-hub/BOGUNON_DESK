# beta.17 — 공문 간편 생성 최종 시각 보완

## 기준과 범위
- 브랜치: `codex/final-product-experience-fixes`.
- 이전 제품 Source: `df599226e006de4160bc3fc244da1b8c2ac968a7`, 이전 최종 HEAD: `373f94750de1f6dea73557b17eefaec19b0b66ac`.
- 이번 Source: `d860b0350a712abc88152c7b14e40ef909564583`.
- 기존 29 PASS, 통합 캡처 36장, 실제 OCR/연동 증거는 출처를 유지하여 재사용. 전체 기능 QA 및 다른 업무 창 캡처를 반복하지 않음.
- 새 기능·새 저장소·버전 변경·Windows 설치본 생성 없음. 수다리 AI 업무 비서는 **[DESK] 16 별도 개발 트랙**으로 유지.

## 수정
|화면|확인한 원인|보완|
|---|---|---|
|월간 달력|체크 13px + 간격 + 기존 색상 띠가 좁은 날짜 셀의 제목 폭을 차지하고, 한 줄 줄임표로 제목이 1~2자만 보임.|체크 원을 색상 표시로 함께 사용하고 첫 줄 시작 부분에 배치. 두 번째 줄은 전체 너비를 사용하며 최대 두 줄 표시. 원래 위젯의 실제 일정 영역 높이로 표시 건수를 정하고 초과는 +N에서 확인. 작은 화면은 내부 날짜 행을 4px 줄여 제목 공간 확보. 위젯 크기·좌표·배치 저장 코드는 변경하지 않음.|
|업무 상세|제출처·제출방법에도 다중 행 textarea가 사용돼 내용에 비해 높이가 큼.|제출처·제출방법은 한 줄 input, 수행일(기존 업무 날짜)·마감일은 기존 date input 유지. 제출 자료·업무 내용은 짧은 두 줄 영역에서 필요 시 세로 확장. 기존 Rose 입력·포커스·SurfaceDialog 규칙 재사용.|
|간편 창|상세 공문작업실과 같은 이미지 선택 안내·관리·단일 이미지 순서 버튼이 기본 화면에 나타남.|달력에서 전달된 이미지가 있으면 입력 재선택 안내를 생략하고 변경·관리는 접힌 상세로 이동. 한 장의 순서/개별 관리 버튼은 숨기고 전체 변경/정리는 상세에서 제공. 여러 장의 순서·제거는 유지. 개인정보 가림, 적용본 확인, OCR 승인, 기존 AI 전송 확인은 유지.|

달력 제목은 작은 셀에서 여전히 전체 문자열을 모두 표시하지 못할 수 있다. 전체 제목 tooltip, 상세 버튼, 날짜별 +N 진입은 유지한다. 더 낮게 줄인 사용자 위젯은 공간에 맞게 한 줄 또는 +N으로 대체하며 사용자 크기를 임의로 키우지 않는다. 완료 체크·취소선·숨김·원래 Task ID와 변경 경로는 유지한다.

제출 정보 필드 이름·최대 길이·저장 매핑과 Task schema는 그대로다. Calendar 연계·실패 재시도, 긴급/오늘 마감/기한 초과, D-Day·위젯 집계, 학교 주소 자동 설정, Google OAuth는 변경하지 않았다.

## 검증
- [Windows Actions 48949548046](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48949548046): SUCCESS.
- **변경 관련 6 PASS** — 새 UI 검증 3건 + 기존 이미지 입력의 영향 범위 3건. 기존 통합 29건·전체 기능 QA는 반복하지 않음.
- Main/Renderer/tests 타입 검사, diff 검사·보호 소스/조상 검사, 원래 lockfile 의존성 설치, Production Renderer build PASS.
- 변경 화면만 **12 PNG** (900×680, 1280×800). 실제 built React Renderer + 합성 Preload/이미지, Windows Actions headless Chrome. runtimeErrors 0, document 가로 overflow 0.
- 두 크기에서 `white-space: normal`, 두 줄 clamp, 제목 영역 높이 24px을 실제 Renderer로 검사하고 PNG를 직접 확인. 자동화의 폭/높이 검사만으로 시각 승인 처리하지 않음.
- 완료 체크·취소선·숨김, 짧은 입력 수정의 기존 저장 매핑, seed 입력 시 재선택 미실행, 한 장 순서 숨김/여러 장 순서 유지, 가림 적용본·명시적 OCR 검토를 집중 확인.
- 첫 캡처에서 작은 화면의 한 줄 fallback을 발견해 실제 일정 영역 높이 측정과 compact 날짜 행을 보완. 초기 캡처를 최종 PASS로 바꾸지 않고 보존함.
- 배치 저장/계정/Calendar Provider/Task schema/외부 재시도 코드 변경 없음. 기존 실제 인증·CRUD PASS는 기존 Source의 근거로 유지.

[QA Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48949548046/artifacts/16605949190): 1,170,058 bytes, 만료 **2027-01-11 16:57:52 KST** (07:57:52 UTC).
ZIP SHA-256: `53dc006241df09f1c3fce6cd75540d9db15d95b2a7ae7bf22b43cec3a9e3d336`. EXE/사용자 자료/인증정보 없음.


## 화면 검수 링크
[이번 변경 화면 12장](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/README.md) · [통합 제품 갤러리](final-product-experience/README.md) · [다른 업무 창 Native App Experience 갤러리](final-product-experience/d957ba81a18e32f97ac74c879fd230b441b2827e/README.md)

|항목|수정 전 · 기존 Source|수정 후 · 이번 Source|
|---|---|---|
|달력 900×680|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/07-desktop-projection-900.png)|[PNG](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/P01-calendar-readable-900.png)|
|달력 1280×800|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/07-desktop-projection-1280.png)|[PNG](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/P01-calendar-readable-1280.png)|
|완료 표시 900×680|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/08-calendar-completed-900.png)|[PNG](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/P02-calendar-completed-900.png)|
|업무 상세 900×680|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/13-submission-details-900.png)|[PNG](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/P03-short-submission-details-900.png)|
|전달된 단일 이미지|[PNG](official-image-task/df599226e006de4160bc3fc244da1b8c2ac968a7/11-quick-capture-900.png)|[PNG](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/P04-quick-seeded-single-900.png)|
|가림·OCR 확인 유지|기존 승인 경로 재사용|[PNG](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/P05-quick-privacy-review-900.png)|
|여러 이미지 관리|기존 승인 경로 재사용|[PNG](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/P06-quick-multiple-controls-900.png)|

달력은 동일한 합성 제목·날짜와 고정 위젯 배치로 비교했다. 업무 상세의 이전 캡처는 다른 합성 업무/날짜를 사용하므로 입력 영역 구조 비교용이며 값 일치 증거가 아니다. 다른 업무 창 갤러리는 표시된 이전 Source의 증거를 재사용하며 이번 Source로 재실행했다고 주장하지 않는다.

[RESULT.json](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/RESULT.json) · [PNG SHA-256](official-image-task/d860b0350a712abc88152c7b14e40ef909564583/SHA256SUMS.txt)


## 미검증 및 공개 보호
실제 Windows Electron·OS DPI·Clipboard·네이티브 파일/드롭·실제 AI/서버 CRUD는 이번 UI 보완에서 **NOT RUN**. Cloud headless Chrome의 built React Renderer와 합성 Preload/이미지 데이터로 확인했으며 Windows 실화면 PASS로 표기하지 않는다.

**사용자 최종 시각 승인 대기. 패키징·공개 Release·운영 업데이트 송출 HOLD.** main, 기존 Draft/업데이트 피드, OAuth 운영 설정, 사용자 자료·배치, 별도 [DESK] 16 트랙을 변경하지 않았다.

## 변경 파일
```text
src/widgets/CalendarWidget.tsx
electron-p0/renderer/palette/task-calendar.css
electron-p0/renderer/local-tasks/LocalTasksPanel.tsx
electron-p0/renderer/local-tasks/task-detail.css
electron-p0/renderer/official-document/OfficialImageInput.tsx
electron-p0/renderer/official-document/OfficialQuickCapture.tsx
electron-p0/renderer/official-document/workflow.css
scripts/qa/official-image-renderer.mjs
.github/workflows/final-product-experience-checks.yml
scripts/qa/publish-official-image-review.mjs
electron-p0/tests/official-visual-polish.test.tsx
```

## 원격 보존
제품 Source `d860b0350a712abc88152c7b14e40ef909564583`, 캡처 증거 HEAD `01dfda158e8fdd9e3f3da3c1dca26fe381a5d47f`. 현재 기능 브랜치에 정상 fast-forward로 보존하며 이후 보고서·갤러리 색인만 추가한다. 최종 문서 커밋 HEAD는 완료 응답에서 제공한다. main 병합/공개 배포 없음.
