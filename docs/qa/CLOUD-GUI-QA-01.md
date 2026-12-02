# CLOUD-GUI-QA-01

2026-12-02 KST. 제품 Source `1d2069bd7d5379e16b2c6305d06d95e5f049dae2` 고정. 기준 controller `c408742f56c510e113bb1dbe34ad9d9746e28b06`.

기존 run46771509403의 Portable artifact15554375057을 다운로드·해시 대조 후 사용한다. 제품 빌드/테스트/패키징 반복 없음. 기존 windows-product-qa-01.yml에 QA-only job을 추가했고 [cloud-gui-only] 커밋은 package job을 건너뛴다. 실제 Renderer/Preload와 격리 Main 합성 fixture를 구분한다. 일반 계정 로그인/외부 Google API/실제 업데이트 설치는 NOT RUN.

학교 PC 직접 연결이 없어 PID39536 재식별·정상 종료 요청은 NOT RUN. 과거 기록으로 PID를 신뢰해 종료하거나 강제 종료하지 않았다. 학교 PC 추가 실행/빌드/RAM 반복 측정 없음.

Windows 결과는 Actions 실행 후 확정한다. 실행 전 온보딩/Dock/Calendar/업데이트 카드 모두 NOT RUN. artifact에는 PNG와 sanitized RESULT/SHA256SUMS만, QA profile/인증정보/원본 사용자 자료는 포함하지 않는다. 공개 Release/main 병합 없음.
