# 자동 검수 범위

| 구분 | 범위 | 결과 |
| --- | --- | --- |
| Windows 소스 | 기존 301개 및 Compact 영향 69개. 중복 검사를 합산하지 않음. | PASS |
| Windows 컴파일 | Main·Renderer·Tests TypeScript, diff 및 변경 실행기 검사 | PASS |
| Windows Chromium | 실제 빌드한 Renderer와 합성 Preload. Compact 편집 이동·레이어·역직렬화 | PASS |
| Windows 업데이트 계약 | 서명·다운로드·미저장 입력 보호, Windows 헬퍼, SUDARI 렌더러 | 43 PASS |
| 실제 고정 Windows 바이너리 | beta.20→beta.21 헬퍼 설치·자동 재실행, 후속 프로필 읽기 | PASS |
| Linux HTTPS | 기본 신뢰 거부, 시험 CA 신뢰시 전송, 서명 및 바이트 변조 검증 | PASS |
| 실제 RC Windows | 설치·Portable·Win32·격리 업데이트. RC 실행 영수증에 판정 기록 | [실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352938618) |
| 운영 및 물리 환경 | 실제 계정, 실 AI, 운영 동기화, 운영 업데이트, 물리 듀얼모니터·고배율 | NOT RUN |

[Compact 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352095481) · [업데이트 선행 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49351496221)
