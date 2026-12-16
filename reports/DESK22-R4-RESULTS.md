# DESK22-R4 네이티브 창 닫기 증거

종합 PARTIAL. 기준 제품은 beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`, C4 `88ab4dfa91cbd8ce0366df84e101a2fefdd9c911`, C5 `d83999903829551a8d77b3d75e5f2f1378372df3`이다.

Main native close는 settings-presented이면 settings 이벤트, tool-presented이면 `p0:tool:close-requested`, 일반 Palette mode에서는 창 숨김 및 상태 저장, 나머지는 tray 또는 quit 정책을 적용한다. NewsletterStudio의 in-app 나가기는 편집 모델에서 unapplied, 저장 원고 차이와 저장 중 상태를 검사한다. 종료 트랜잭션은 Main app quit 요청 경로와 별개로 취급한다. QA가 renderer의 Main Dock만 열거나 Main 창을 강제로 표시해도 controller의 tool handoff 객체가 생기지 않는다. R3의 해당 단언은 목적과 선행 조건이 맞지 않았다.

R4는 실제 Palette 도구 버튼으로 진입하고 Main 창 표시·도구 제목을 먼저 단언한다. dirty 원고는 닫기 → 경고 → 계속 편집 → 값 유지 → 재닫기와 폐기를, clean 원고는 native 닫기 후 Palette 복귀를 확인하도록 구현했다. 기존 확인창 포커스, 저장과 실제 파일 decode/parse, 임시 프로필·잔류 Electron 검사는 유지한다.

첫 QA `398713c8cd3505e6b779982bd8f09f5d9b0b5f17`, [Run 49824950754](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49824950754). 첫 실행은 학교 설정 버튼의 숨겨진 창 클릭 또는 네이티브 표시 단언에서 차단됐다. 다음 QA `d438f9988e2d7d2ead8404ab9c21dca28ab4209b`의 [Run 49825785687](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49825785687)에서 설정 진입을 정정한 상태로 실제 `returnToPalette=true`를 확인했다. 이어서 Main은 숨김 상태이고 일반 제목을 유지했다. 다음 QA `3eadb3a9b4e360ba4a64c6b17599bf6e5a4fd214`은 [Run 49826334770](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49826334770)에서 네이티브 show/hide 및 ready 거부 여부를 기록한다.

첫 Run Artifact
- c4-online-a4-png · 17013775965 · `sha256:2178c065b1b707361cf6a7292dbd73d060241fec7ed0b581ae7fa06013840e74`
- c5-offline-a4-pdf · 17013566336 · `sha256:662c4b42224d6fc62aa7a981b1b0d89e6923be10e51e9b8a5de8e0e215ee64dd`
- c5-online-a4-pdf · 17013382623 · `sha256:954f05392c928b431e4a5204464dde02a9b411d719c63ca908ca7a8590d42605`
- beta24-online-a4-png · 17013252749 · `sha256:2250a4cbe66f1508ec43308cfa0b667a4a82f73ca708967e6ed2c25dfb0afa0e`
- c5-online-a4-png · 17012923796 · `sha256:88741a15054fc438451b585a20cb7cdca6535618d87495123543ab7522ffdca2`
- beta24-online-a4-pdf · 17012814106 · `sha256:c7e4adc99d6bbd4d5366cf818c3b53daad6b1b0b6d27ba609706fb5a049ce5af`
- c5-offline-a4-png · 17012577855 · `sha256:b4c6f9f488e1ac9ed9ada5c13184f753f3f89813615941e0b074078dec2cc155`
- c4-online-a4-pdf · 17012298498 · `sha256:a3cac8efb64627046613ccd95af06e50320a554c4060820e8693301f85fdb82a`

R3 출력·초기 포커스·네이티브 복귀·정리의 독립 근거는 [R3 결과](DESK22-R3-RESULTS.md)에 있다. 동일 제품 SHA의 Win Vitest 비교는 기존 77, pending 5, 신규 0이었다. R4는 아직 실제 닫기와 출력 8/8을 새 결과로 확정하지 않았다.
