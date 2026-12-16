# BETA25-QUIT-HANDOFF-FIX-01

판정: **P1 핵심 수정·실제 GUI 검증 PASS / 통합 검수 판정 CONDITIONAL**. 위젯 저장 진행 중 보충 결과는 아래 항목별 표와 원본 GUI 기록으로 구분한다. 전체 회귀·패키징·main·Release/updater·운영 활성화는 HOLD다.

## Source

- 기존 제품: `0e71b176f59f31851f813c8ce1b29eef5ce4071f`
- 기존 기술 QA: `0f7e93c8201be2d0d73f544af305c36bb70420ff`
- 기존 GUI 보고서: `5e1176ed568e0378ad7afad7f732695dd1b88b98`
- 공식 비교 기준선: `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`
- 수정 제품: `d231581a0072cc047e156544912ccbca40f967e2` (기존 GUI QA HEAD의 자식이며 제품 경로 변경은 PaletteApp 한 곳)
- 독립 브랜치: `codex/beta25-quit-handoff-fix01-20261217`
- 최초 실행 QA: `c87a038ba6f01bbdec83831d04c0538890045c22`; 진단 보강 QA: `72ad9d073583e2643f947252b3f42b60d57dc60c`, `bbe02f7f39802b9a81bdff8f35f8a94f537ca890`. 제품 Source는 모두 동일하다. 최종 보고서 commit은 실행 SHA와 구분한다.

## 실제 원인과 최소 변경

DesktopSurfaceController.openTool/settings handoff가 settingsActive를 켰고, PaletteApp이 이를 미저장 바탕화면 작업으로 등록했다. WorkExitCoordinator가 Palette를 먼저 물어 거부를 받으므로 Workspace의 기존 Newsletter prepare/저장 경고에 도달하지 못했다. settingsActive 상태에서는 Palette 종료 안내도 숨겨졌다.

제품 변경은 `electron-p0/renderer/palette/PaletteApp.tsx`의 `useUpdateWorkGuard('바탕화면 편집',editing||saving)` 및 설명 주석뿐이다. 인계·입력 비활성화·hit-test·기존 창 표시 동작은 유지한다. Main coordinator, RendererExitGuard, DesktopSurfaceController, R4 startup guard, updater 안전 계약과 도구 소유자의 기존 guard는 변경하지 않았다. 직접 회귀는 `electron-p0/tests/palette-launcher-integration.test.tsx`에 추가했다. 기존 안전 assertion을 삭제·skip·완화하지 않았다.

## RED-GREEN

기존 Source의 새 집중 identity에서 clean-tool true 기대가 실제 false로 실패했다. 기존 GUI도 경고 없음·저장된 도구 종료 차단을 재현했다. 수정 Source는 동일 집중 identity와 실제 dirty/cancel/save/exit/reopen을 통과했다. 원본 JSON·최초 실패·화면을 모두 보존한다. 기존 후보 job의 성공 상태는 예상 RED 재현 성공이지 기존 제품 PASS가 아니다.

Main·Renderer·Test TypeScript 모두 PASS. 집중 검증 **34 PASS / 0 FAIL / 0 Pending**. 전체 회귀는 실행하지 않았으며 이전 66 공통 실패·5 Pending을 해소 처리하지 않았다.

## 실제 Windows GUI

표준 무료 public Windows Actions windows-2025, Windows Server2025 Datacenter 10.0.26100 x64, Node24.22.1, lockfile의 Electron45.2.1, sandbox true, 단일1024×768 scaleFactor1. 물리 Windows11/DPI/듀얼모니터 검수로 표시하지 않는다. 격리된 합성 프로필만 사용했다.

|항목|결과|근거·한계|
|---|---|---|
|1. 도구 없는 완전 종료|PASS|run1 clean-session-full-quit; actual menu exit0|
|2. 저장 완료 소식지 열린 상태 종료|PASS|run1 same-profile-reopen-saved-tool-full-quit; source d231; exit0|
|3. 미저장 소식지 경고|PASS|run1 dirty-warning-owner-cancel-and-delayed-save-exit; actual Main owner focus|
|4. 계속 편집 및 입력값 보존|PASS|run1 exact synthetic topic title retained after explicit cancel|
|5. 저장 후 정상 종료|PASS|run1 save dialog held pending; process stays alive; release/save then exit0|
|6. 명시적 폐기 계약|PASS|run1 explicit discard; pre-existing synthetic saved file SHA256 unchanged|
|7. 설정 창 열린 상태 종료|PASS|run1 settings-open-full-quit; exit0|
|8. Inventory 및 Palette 인계|PASS|run1 Inventory visible through normal handoff; exit0; R4 focused tests retained|
|9. 위젯 편집·저장 중 종료 보호|PASS|run1 actual edit veto; run4 actual Palette save-in-flight with one-shot Main store response gate, quit veto until original write delegated/completed, then normal exit0; focused guard also PASS|
|10. Updater 종료 보호|PASS|run2 actual unpackaged update window + genuine widget quit veto, close window/save/normal quit; no update download/install|
|11. 정상 종료 후 process 정리|PASS|run1 seven normal menu exits have electron count0; run2 observed cmd launcher + Electron descendant PIDs all absent after normal exit; failed diagnostic teardown not counted|
|12. 동일 프로필 재실행·원고 재열기|PASS|run1 same profile and exact saved synthetic title restored; original source also passes isolated leave/close/restart boundary|

정상 종료 PASS는 실제 제품 완전 종료 MenuItem과 process exit0로 판정했다. app.exit/kill/QA 강제 teardown을 정상 종료로 쓰지 않았다. Playwright close는 Track B의 원래 QA 경계 진단에서만 별도 사용했다. OS 파일 저장 대화상자 응답은 합성 경로로 주입했으며 실제 OS 대화상자 사용자 조작 PASS가 아니다.

[첫 RED/GREEN 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49914361633), [Updater/descendant 보충](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49915529137), [native lifecycle 제한 진단](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49916894078). 첫 두 실행의 진단 실패를 숨기거나 전체 CI PASS로 변경하지 않는다.

## 보호 및 후속 검증

C 여유 약7.5GB로 로컬 빌드·의존성 설치·앱 실행·설치를 수행하지 않았다. 신규 파일은 승인 E: QA 경로와 기존 E: Git 객체 저장소에서 독립 브랜치로 관리했다. 기존 worktree의 수정 manifest/untracked reports 및 별도 미커밋 자료는 유지했다. 기존 설치본·실사용 프로필·사용자 데이터·계정·OAuth·학교 주소·Rose UI·SIGNAGE를 변경하지 않았다.

새로운 유료 runner, cache/Artifact 업로드, 배포 연계는 없다. 원본 evidence는 로그 base64 chunk 수와 SHA256으로 회수했다. connector decoded 로그는 UTF8/LF 정규화 사본이며 원본 서버ZIP과 byte-identical이라고 주장하지 않는다. 회수된 원본 JSON/PNG는 runner hash와 일치한다. trace ZIP은 생성됐으나 로그 전송14MB 한도를 초과하여 회수되지 않았다. trace 원본 보존·CRC 검증을 완료했다고 주장하지 않는다. 기존 E: 증거도 삭제·이동하지 않았다. 보안 검사는 별도 SECURITY-REVIEW.json 참조; 전용 secret scanner 미설치에 따른 best-effort 한계를 유지한다.

후속 승인 시 남은 DPI/듀얼모니터·실제 OS 대화상자 GUI, 그리고 고정 수정 Source의 전체 identity 회귀 비교를 제안한다. 전체 회귀·패키징·실제 AI·운영 인증·main·Release/updater는 지금 실행하지 않는다.

## 최종 보충 결과

[위젯 저장 진행 중 검증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49917914276)의 실행 QA는 `7a89715017ab4d44c4c005a65df7d8a1bb49dd2a`다. 실제 Palette의 저장 호출을 1회 Main store 응답 gate로 지연했다. 저장 중 상태와 실제 quit veto를 확인하고 원래 write를 그대로 실행·완료한 뒤 정상 종료했다. 제품 코드·저장 포맷은 변경하지 않았다. 이로써 표의12개 항목은 해당 명시된 합성 범위에서 PASS다. 실제 업데이트 설치, 운영 계정, 물리 DPI/듀얼모니터, 설치본 교체가 검증됐다는 의미는 아니다.

최종 native 반복 관찰의 수치는 closed33 / will-navigate23 / render-process-gone24 / will-quit23이며4회 닫힘 후 매번 동일했다. 기본 경고가 사라졌다고 주장하지 않는다. 이번 범위의 반복 증가가 없음을 확인했으며 장기간 메모리 누수·GC·zeroization 검증은 별개다. 실제 store는 합성1byte/1항목에서 정상 종료 중0항목이 됐고, 이후 will-quit의 추가 dispose도0을 유지했다. 첫 dispose가 before-quit handler에 등록되어 있다는 뜻은 아니다. 기존 static 실패는 그대로다.

Track B timeout은 원래 결합 상태의 정확한 정지 지점을 회수할 수 없어 UNRESOLVED로 유지한다. 제한한 저장·이탈·닫기·재실행 경계는 기존/수정 Source 모두 통과했다. Track B 제품 추가 수정은0건이다. 전체 기술 회귀와 패키징은 별도 승인 후에만 진행한다.
