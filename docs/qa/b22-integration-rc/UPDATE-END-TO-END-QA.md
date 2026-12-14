# 업데이트 종단 검수

| 실행 층위 | 결과 |
| --- | --- |
| 고정 beta.20→beta.21 Windows NSIS, 독립 UpdateService와 수정 헬퍼 | PASS. 서명·해시, 종료 코드 0, 새 EXE 버전, 앱 자동 재실행, 후속 합성 데이터 13개 영역과 DPAPI 비교. |
| 설치 앱과 로컬 HTTPS 시험 채널 | 시험 앱 신뢰 설정과 진짜 설치 파일을 사용한다. 설치 앱 감지·동의·다운로드·종료·설치·재실행은 독립 영수증으로 판정한다. |
| 최종 배포 바이트와 운영 피드 | NOT RUN. 운영 카탈로그는 공개 승인에 따라 진행한다. |

[고정 설치본 선행 시험](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49351496221) · [설치 앱 HTTPS 선행 시험](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352629584) · [beta.22 대상 바이트](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352938618)
