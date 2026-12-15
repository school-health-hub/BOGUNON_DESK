# WEB-ASSET-03 · beta.23 제품 PNG

촬영 대상은 Windows x64 NSIS로 설치한 BOGUNON DESK 2.0.0-beta.23이다. 제품 Source는 `bb1a9cc373c1ed1be5f80d8396653d15173f0586`, 패키징 Source는 `d7479f912340c3a4981f614cf4075b579a99195a`다. 입력은 [기존 BOGC RC Artifact 16846648200](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49470348060/artifacts/16846648200)의 NSIS이며 SHA-256은 `2f1861e1adaa928ed8d7156e5319376b40f2a603e465cb8e70eba5157ef3b06e`다.

[WEB-ASSET-01 원본 목록](https://github.com/school-health-hub/BOGUNON_DESK_WEB/tree/a77b8795cb208e710496ef658eab6c5306dc596e/docs/assets/web-asset-01)과 [WEB-ASSET-02 촬영 대응표](https://github.com/school-health-hub/BOGUNON_DESK_WEB/blob/codex/web-02b8-official-content/docs/assets/web-asset-02/CAPTURE-PLAN.json)를 재사용했다. 이미 확보한 캐릭터 PNG 9종과 듀얼 모니터 자료는 기존 출처와 버전으로 유지한다.

## 적용 원칙

- 바탕화면 원본과 개별 앱 렌더러의 PNG를 구분한다. `CATALOG.json`에서 해상도, 파일 해시, 화면의 설명과 배치 위치를 확인한다.
- 일정과 할 일은 격리한 Windows CI에서 만든 합성 자료다. AI 및 공동업무 계정은 미연결 상태이고 외부 호출은 차단했다. 업데이트 완료 카드는 시험 영수증을 사용한 제품 화면이다.
- 연결·생성 실연동 확인은 기존 승인 검수 기록의 범위로 유지한다. 이번 홈페이지 PNG에는 시험 계정도 로그인하지 않았다. [LIVE-01 인계 기록](https://github.com/school-health-hub/BOGUNON_DESK/blob/bb1a9cc373c1ed1be5f80d8396653d15173f0586/docs/qa/beta23-integration/INTEGRATION-HANDOFF.md)
- 홈페이지에는 파일별 원본 종횡비를 유지한다. 운영 계정·사용자 작업환경 예시로 표기하지 않는다.

## 다운로드 및 확인

[Windows 제품 PNG 16장과 CATALOG.json](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49494194698/artifacts/16856757320). 만료는 2027-01-14 17:08 KST다. Artifact ZIP SHA-256은 `ace76012afbcd8f31cce66baa2ad09b383673a1552eefa9c2f32eb0b60e4cfd8`이다.

Windows CI 촬영 및 합본 검수는 PASS다. 기준 촬영 스크립트는 `c5363fdb381713a132f79b510d6f0cf32f0b3897`이며 합본에 재사용한 PNG의 촬영 Run과 Source는 각각 기록했다. 바탕화면은 Win32에서 1920×1080 및 100% 배율로 촬영했고 개별 창과 위젯은 실제 렌더러 크기를 보존했다. 화면 데이터는 테스트 실행용이다.

| 원본 파일 | 크기 | 추천 위치 | 설명 |
| --- | --- | --- | --- |
| `01-windows-desktop.png` | 1920 × 1080 | homepage / hero | 기본 위젯과 Dock이 배치된 Windows 바탕화면 |
| `02-clock.png` | 332 × 158 | homepage / 기능 소개 | 시계 위젯 |
| `03-monthly-calendar.png` | 564 × 448 | homepage / 기능 소개 | 월간 달력 위젯 |
| `04-today-tasks.png` | 448 × 332 | homepage / 기능 소개 | 오늘의 업무 위젯 |
| `05a-schedule-management.png` | 1120 × 984 | manual / 일정 | 합성 일정이 표시된 일정 관리 |
| `05b-task-management.png` | 800 × 713 | manual / 할 일 | 합성 업무가 표시된 할 일 관리 |
| `05c-schedule-create.png` | 1120 × 984 | manual / 일정 등록 | 일정 관리의 새 일정 작성 단계 |
| `05d-task-edit.png` | 800 × 713 | manual / 할 일 수정 | 합성 업무를 선택한 수정 단계 |
| `06-desktop-palette.png` | 1440 × 1032 | homepage / Desktop Palette | Desktop Palette 위젯 배치와 Dock |
| `07a-widget-edit.png` | 1440 × 1032 | manual / 위젯 편집 | 위젯 선택창과 편집 중인 배치 |
| `07b-widget-settings.png` | 844 × 721 | manual / 위젯 설정 | 설정 센터의 위젯 화면 |
| `08-workspace.png` | 1104 × 761 | manual / 우리 보건실 시작 | 계정 미연결 상태의 우리 보건실 Workspace 진입 화면 |
| `09-sudari-character.png` | 94 × 100 | homepage / 수다리 | 바탕화면의 수다리 캐릭터 |
| `10-sudari-assistant.png` | 360 × 440 | homepage + manual / 수다리 | Sniglet 워드마크와 ChatGPT 미연결 상태의 Compact Assistant |
| `11-ai-provider-settings.png` | 844 × 721 | manual / 연결 설정 | 실제 계정 없이 열린 AI 연결 화면 |
| `12-update-notice.png` | 260 × 132 | manual / 업데이트 | 시험 영수증으로 표시한 업데이트 완료 안내 |
