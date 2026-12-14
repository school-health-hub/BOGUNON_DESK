# B20-AUTO-QA-02 통합 인계

- 독립 브랜치 `qa/b20-auto-qa-02`의 범위는 QA workflow·실행기·증거다.
- 제품 Source `43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7`, 기존 Release HEAD `b3719b35f573a26d0e2987a72bf13f14cd107409`, QA 개선 Source `ae1d94d839a8b59e946b5b3a622ced813216be21`, 동결 보존 HEAD `19e1f2400fe7a4b208cd5f203c327e39f7096e8c`를 유지한다.
- 기존 [암호화 Artifact 16717917152](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49212658218/artifacts/16717917152)의 NSIS를 사용한다. GitHub-hosted Windows Runner, Storage Guardian, 전용 임시 경로와 합성 프로필, 설치 앱 egress 차단 및 루프백 CDP를 사용한다. 화면 제어는 이 Runner의 대화형 Electron 창으로 한정한다.
- [기존 Windows](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49212876020)는 Portable 및 NSIS 업그레이드 자료 보존, [QA-FIX-01](https://github.com/school-health-hub/BOGUNON_DESK/blob/19e1f2400fe7a4b208cd5f203c327e39f7096e8c/docs/qa/b20-qa-fix-01/RESULTS.md)은 소스·jsdom·store 검사를 증명한다. 동일 범위를 회귀 목록에 다시 넣지 않았다.
- [확대 검수 결과](RESULTS.md)와 [검수 범위](AUTO-QA-COVERAGE.md)를 함께 인계한다. 화면 PNG는 합성 Windows 증거이며 암호화 Artifact 안에 보관한다. 복호화된 EXE는 업로드하지 않는다.
- 실제 계정, AI·운영 DB·동기화, WEB-PROD, 공개 Release·운영 업데이트는 HOLD다. 자택 PC의 화면 제어를 우회하지 않았다.
