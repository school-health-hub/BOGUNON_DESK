# B20-AUTO-QA-03 통합 인계

공개 후보 판단에 사용할 판정과 증거는 [RESULTS.md](RESULTS.md)에 있다. 테스트 전용 브랜치는 [qa/b20-auto-qa-03](https://github.com/school-health-hub/BOGUNON_DESK/tree/qa/b20-auto-qa-03)이다. 후속 실행기 검토 경로는 [workflow](../../../.github/workflows/b20-auto-qa-03.yml)와 [실행기](../../../scripts/qa/b20-auto-qa-03/run.mjs)다.

- Wide의 위젯 추가 버튼 중앙 클릭이 학교 업무 시스템으로 들어가는 제품 결함이 확인됐다. 수정 승인을 받은 경우 [원인 분석](WIDGET-EDITOR-ROOT-CAUSE.md)의 최소 변경 범위를 적용하고 Compact/Wide 클릭을 재검사한다.
- 동결된 beta.20의 NSIS를 사용했다. 포인터 실측과 Renderer 증거, packaged IPC 저장 비교를 별도로 해석한다.
- GitHub 권한이 있는 계정으로 RESULTS의 해당 Actions Artifact를 내려받아 ENCRYPTED-SHA256SUMS.txt를 대조하고 기존 승인 방식으로 화면이 포함된 qa.zip.bogc를 복원한다. 키는 기존 보호 경로에서만 사용한다.
- 운영 인증·DB·동기화, 실제 AI, WEB-PROD, 운영 업데이트 및 공개 출시는 HOLD다.
