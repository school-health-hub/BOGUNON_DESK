# beta.16 일반판 실제 Windows 화면

제품 Source: `7d3a67acd998ceae0661e7ef77af7d28d9d051a9`. Windows Server 2025 x64의 실제 packaged Electron 창에서 격리 합성 데이터로 캡처했습니다. 브라우저 Mock·운영 데이터 화면이 아닙니다.
GitHub 로그인 권한이 있는 사용자는 아래 artifact를 받아 PNG와 SCREENSHOT-SHA256SUMS.txt를 함께 확인할 수 있습니다. 암호화 EXE artifact와 화면 evidence는 별개입니다.

| 화면 | 실제 PNG | GitHub artifact |
|---|---|---|
| 독립 최초 시작 안내 | `01-first-run-independent.png` | [47744613665](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744613665/artifacts/16027616083) |
| 홈 · 4개 기본 위젯 · Dock | `03-four-core-widgets-dock.png` | [47744613665](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744613665/artifacts/16027616083) |
| 900×680 바탕화면 | `04-palette-900x680.png` | [47744077591](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744077591/artifacts/16026908685) |
| 최대화 바탕화면 | `05-palette-maximized.png` | [47744077591](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744077591/artifacts/16026908685) |
| 메인 업무 시작 화면 · Dock Home 복귀 | `07-dock-home-workspace.png` | [47744077591](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744077591/artifacts/16026908685) |
| 위젯 이동 · 크기 변경 완료 | `06-saved-widget-move-resize.png` | [47744077591](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744077591/artifacts/16026908685) |
| 재실행 사용자 배치 | `07-restarted-layout.png` | [47744077591](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744077591/artifacts/16026908685) |
| 6주 달력 1280×800 | `12-six-week-1280.png` | [47744613665](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744613665/artifacts/16027616083) |
| 6주 달력 900×680 | `12-six-week-900.png` | [47744613665](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744613665/artifacts/16027616083) |
| +N 상세 일정 9건 | `13-overflow-detail-900.png` | [47744613665](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47744613665/artifacts/16027616083) |
| 업무 창에서 생성한 로컬 일정의 위젯 반영 | `10-cross-window-created.png` | [47741450891](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47741450891/artifacts/16025968568) |

대표 공개 후보는 홈·Dock / 메인 업무 시작 / 달력 상세 3장입니다. 게시 여부는 최종 승인 후 결정합니다. Google Calendar OAuth가 표시된 과거 화면은 이번 일반판 홍보용으로 사용하지 않습니다.
이 화면 QA를 실제 BOGUNON/Google 서버 검증이나 Windows OS DPI 125%·150% 검증으로 표시하지 않습니다.

모든 증거의 Source는 동일하며, 각 run 전체 conclusion과 개별 기능 PASS는 [최종 보고서](../../qa/BETA16-GENERAL-FINAL-02.md)에 구분했습니다. 최초 실패 로그와 캡처도 삭제하지 않았습니다.
