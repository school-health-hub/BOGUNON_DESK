# 업데이트 종단 검수

| 실행 층위 | 결과 |
| --- | --- |
| 고정 beta.20→beta.21 Windows NSIS, 독립 UpdateService와 수정 헬퍼 | PASS. 서명·해시, 종료 코드 0, 새 EXE 버전, 앱 자동 재실행, 후속 합성 데이터 13개 영역과 DPAPI 비교. |
| 설치 앱과 로컬 HTTPS 시험 채널 | PASS. 시험 ASAR를 사용한 실제 beta.20 앱이 HTTPS에서 beta.21을 감지하고 안내·사용자 동의·다운로드 진행을 표시했다. 기존 앱 종료, NSIS 코드 0(190초), beta.21 자동 재실행, 합성 파일 7개 해시 일치를 확인했다. 서명 오류, 전송 중단 및 변조 파일은 설치 이전에 차단했다. |
| beta.21 설치 앱 → 정확한 beta.22 배포 설치기 | PASS. 이전 앱에만 시험 신뢰와 통합 헬퍼를 적용했다. 원본 beta.22 NSIS는 게시 전 암호화 후보와 SHA-256이 일치했다. |
| 운영 피드를 통한 자동 업데이트 | NOT RUN. 운영 카탈로그는 공개 승인에 따라 진행한다. |

[고정 설치본 선행 시험](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49351496221) · [설치 앱 HTTPS 선행 시험](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49353432100/artifacts/16792910151) · [beta.22 대상 바이트](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49354281718)

beta.22 단계에서 안내, 사용자 동의, 다운로드 진행, 서명·해시 검증, 이전 앱 종료, 설치 종료 코드 0(138초), 실제 beta.22 프로세스 자동 재실행, 합성 프로필의 일정·할 일·메모·위젯·Dock/설정·수다리 설정·DPAPI blob 해시 7개 일치를 확인했다. 합성 DPAPI 복호화 및 13개 영역의 읽기는 별도 인플레이스 시나리오에서 확인했다. [단계별 영수증과 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178/artifacts/16792607236)

원본 beta.22 실행본에 합성 설치 영수증을 주입해 수다리 완료와 설치 실패 안내, 수다리를 비활성화했을 때의 기존 안내창을 확인했다. [Windows 수다리 화면 및 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49356267036/artifacts/16792732162)
