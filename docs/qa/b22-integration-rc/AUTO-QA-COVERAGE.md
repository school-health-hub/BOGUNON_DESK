# 자동 검수 범위

| 구분 | 범위 | 결과 |
| --- | --- | --- |
| Windows 소스 | 기존 301개 및 Compact 영향 69개. 중복 검사를 합산하지 않음. | PASS |
| Windows 컴파일 | Main·Renderer·Tests TypeScript, diff 및 변경 실행기 검사 | PASS |
| Windows Chromium | 실제 빌드한 Renderer와 합성 Preload. Compact 편집 이동·레이어·역직렬화 | PASS |
| Windows 업데이트 계약 | 서명·다운로드·미저장 입력 보호, Windows 헬퍼, SUDARI 렌더러 | 43 PASS |
| 실제 고정 Windows 바이너리 | beta.20→beta.21 헬퍼 설치·자동 재실행, 후속 프로필 읽기 | PASS |
| Linux HTTPS | 기본 신뢰 거부, 시험 CA 신뢰시 전송, 서명 및 바이트 변조 검증 | PASS |
| 실제 RC Windows | 설치·Portable·Win32·격리 업데이트. 일부 경계 fixture 한계는 별도 시나리오에서 보완 | PASS [실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178) |
| 실제 RC 후속 확인 | Compact 배치 정리 후 OS 포인터 핸들 접근 및 합성 영수증 기반 수다리 완료·복구·대체 창 | PASS |
| 운영 및 물리 환경 | 실제 계정, 실 AI, 운영 동기화, 운영 업데이트, 물리 듀얼모니터·고배율 | NOT RUN |

[Compact 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352095481) · [업데이트 선행 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49351496221)

저장소의 npm lint 스크립트는 정의되어 있지 않다. 해당 항목은 NOT RUN이다. 변경 파일의 `git diff --check`, QA 실행기 구문, Main·Renderer·Tests TypeScript를 적용했다. GitHub-hosted Windows 검수는 4GiB RAM 및 10GiB Runner 작업 볼륨 기준을 통과한 뒤 수행했다. Cloud Linux의 소스 검수 시점에는 약 15GiB 가용 RAM과 26GiB 작업 볼륨 여유가 있었다. 학교 PC 작업은 사용하지 않았다.
