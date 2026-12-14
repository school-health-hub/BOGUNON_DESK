# 업데이트 종단 검수

| 실행 층위 | 결과 |
| --- | --- |
| 고정 beta.20→beta.21 Windows NSIS, 독립 UpdateService와 수정 헬퍼 | PASS. 서명·해시, 종료 코드 0, 새 EXE 버전, 앱 자동 재실행, 후속 합성 데이터 13개 영역과 DPAPI 비교. |
| 설치 앱과 로컬 HTTPS 시험 채널 | PASS. 시험 ASAR를 사용한 실제 beta.20 앱이 HTTPS에서 beta.21을 감지하고 안내·사용자 동의·다운로드 진행을 표시했다. 기존 앱 종료, NSIS 코드 0(190초), beta.21 자동 재실행, 합성 파일 7개 해시 일치를 확인했다. 서명 오류, 전송 중단 및 변조 파일은 설치 이전에 차단했다. |
| 최종 배포 바이트와 운영 피드 | NOT RUN. 운영 카탈로그는 공개 승인에 따라 진행한다. |

[고정 설치본 선행 시험](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49351496221) · [설치 앱 HTTPS 선행 시험](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49353432100/artifacts/16792910151) · [beta.22 대상 바이트](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49354281718)
