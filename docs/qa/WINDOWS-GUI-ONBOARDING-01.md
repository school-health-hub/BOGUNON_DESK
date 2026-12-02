# WINDOWS-GUI-ONBOARDING-01

2026-12-02 KST. 판정 **CONDITIONAL**. 배포 HOLD.

- 이전 복구 보고서는 `de0ec5bcccb9b733144feac920f2dfbac7aa843b`로 원격 보존했다. 제품 Source SHA `1d2069bd7d5379e16b2c6305d06d95e5f049dae2` 유지.
- C: 21.59 GiB, F: 113.01 GiB. 가용 RAM 표본 0.586 GiB와 0.477 GiB, 최저 0.477 GiB. 이번 GUI 시작 기준 0.75 GiB 미달로 입력이나 새 캡처를 시작하지 않았다.
- 기존 F: 격리 Portable 런처 PID 25852, 제품 PID 39536 및 응답 중인 Desktop Palette HWND 3082852를 확인했다. 실행 경로는 이전 QA 실행 폴더의 임시 추출 디렉터리였다. 중복 실행과 창 닫기는 수행하지 않았다.
- 기존 실제 캡처는 F: QA 실행 폴더 `gui-005bb811-11c1-4bd5-9184-74670ca9a3f4/qa-window.png`에 보존돼 있다. 이는 이전 온보딩 1단계 화면이다.

| 항목 | 결과 |
| --- | --- |
| 온보딩 완료 및 단계별 캡처 | NOT RUN. 이전 확인값은 미완료 |
| Desktop Palette | 응답 중인 창 핸들 확인. 이번 화면 검증 NOT RUN |
| Dock 표시, 위젯 영역, 설정 진입 | NOT RUN |
| Dock 홈 / BOGUNON / Explorer / 메모 / Workspace 회귀 | 각각 NOT RUN |

이번 제한은 환경 기준 미달이다. 제품 결함은 재현되지 않았다. RAM 0.75 GiB 이상에서 기존 QA 창의 온보딩을 먼저 완료하고 Dock을 검증한다. Git 체크포인트는 `codex/windows-product-qa-01`에 문서로만 보존하며, 게시 후 로컬·원격 HEAD와 작업 트리를 확인한다.
