# FAILURE ROOT CAUSE

분류 A=실제 제품 결함 / B=이전 기대값 / C=환경·fixture / D=승인 설계 불명확.

| 기존 실패 | 분류 | 확인 원인·보존한 계약 |
|---|---|---|
| local-events linked-storage/IPC | C | Windows 일반 사용자 file symlink 생성 EPERM, 보호 코드 전에서 중단. 실제 NTFS hardlink(nlink>1)와 directory junction(lstat.isSymbolicLink)으로 본인 합성 경로의 load/save/backup/ancestor 차단 검증. forged IPC·무변경 assertion 유지. |
| local-tasks linked file | C | 같은 권한 전제. POSIX는 실제 file symlink 유지, Windows는 실제 hardlink와 별도 junction. 원본·backup 바이트 보존, load/save 양쪽 거부. 관리자 token false; 권한·개발자 모드 변경0. Windows file symlink 자체 실행 PASS로 오인하지 않는다. |
| final04 large starter reference | B | 승인된 responsive projection은 untouched starter를 임시 배열로 투영한다. 입력 저장값과 custom geometry는 그대로. 기존 배열 참조 동일성은 projection 계약 이전 기대값. 실제 네 geometry, ID 순서/개수, 비geometry 설정·숨김 보존과 custom 참조 동일성을 강화. |
| bootstrap first write | B+C | 제품 renderer는 WorkspaceDataContext를 로컬 adapter로 alias하지만 root Vitest fixture에 없었다. 또한 untouched 첫 실행은 WorkspaceStart, Dashboard는 화면 꾸미기 후 표시한다. adapter mock과 현 시작 화면 검증을 적용, 저장 및 geometry assertion 유지. |
| bootstrap pending write | B+C | 위와 동일. 저장 대기 중 Start와 Dashboard 둘 다 미마운트, 저장 후 Start 및 단일 write 확인. |
| bootstrap StrictMode | B+C | 위와 동일. 시작 화면으로 기다림을 수정하고 read/write 각1회 유지. |
| calendar36px | B | density cap을 표시 결과로 간주한 과거 테스트. 실제 legacy eventSpace가0이면 visibleCalendarRows는0; 기존36px0행 기대를 최종 표시 행으로 그대로 보존. |
| calendar49px | B | density1이어도 실제 legacy eventSpace13px는 한 행14px을 못 담는다. 최종0행과 기존 date/overflow 공간 보호를 유지. |
| calendar319px | B | 과거320px grid cutoff가 현재 실제 측정 eventSpace 계약과 다름. 13px0행/14px1행과 actual renderer +N3→2/전체 제목/날짜 진입을 확인. 새 숫자260을 UX 승인으로 임의 선언하지 않았다. |

근거: 고정 Source의 electron-p0/vite.config.ts alias, renderer/settingsBootstrap.ts, P0App.tsx WorkspaceStart 분기, WorkspaceStart.tsx, src/widgets/CalendarWidget.tsx, renderer/palette/task-calendar.css, docs/qa/BETA17-OFFICIAL-VISUAL-POLISH-01.md, 기존 official-visual-polish.test.tsx·palette-ux-layout.test.ts·modern-rose-layout.test.ts. 문서의 작은 영역 한 줄/+N fallback·사용자 좌표/크기 저장 불변 계약을 유지했다.

기존3 report는 original-282-red 사본에273PASS/9FAIL 그대로 보존. 중간 adapter-only 및 링크 fixture 수정 후56개 중49PASS/7FAIL로 남은 기대값 오류를 재현했다. 이후62PASS, 최종297PASS. 추가 raw 저장 payload assertion 작성 과정의 두 실패는 새 검증 fixture가 raw13 preset과 정규화15 표시를 혼동한 것으로, 새 실패 로그를 보존하고 명시된 preset 저장 계약으로 수정했다. 정상 제품 코드를 실패 기대값에 맞춰 바꾸지 않았다. A/D0은 이번9건에 한정하며 제품 전체 무결함 선언이 아니다.
