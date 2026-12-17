# GOOGLE-CALENDAR-LIVE-VERIFY-03

검증일: 2026-12-03 (KST). 환경: 학교 Windows PC, 기존 비공개 QA 프로필 및 동일 TEST_RUN.

- 제품 소스: `dde0e10c1b708101ecd0d5281dcef9017dde1745`
- 인계 기준: `e5b65c7799932e63476e19df8f3cefe645169d2e`
- [암호화 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47000336634/artifacts/15669298673)
- 다운로드 ZIP SHA-256: `1f91c8163fd98f19afa454f4d3dc6bf5186b9f07c1cbf81978fcaca1920c11b9`
- 실행 Portable SHA-256: `FFB49E3B2C40EE9B7CB3A1A856E05344813ABE42E9BA7B49926096C38CE6A4A3`

| 검증 | 결과 | 확인 근거 |
| --- | --- | --- |
| 이전 Portable의 동일 프로필 복원 | PASS | 정상 종료 후 다시 실행했을 때 연결 상태와 QA 캘린더 표시 확인 |
| 새 패키지 무결성 | PASS | GCM 2회, ZIP 및 두 EXE 체크섬 확인. 실행 전 Portable SHA-256 별도 대조 |
| 새 Portable에서 기존 연결 및 캘린더 조회 | PASS | 재로그인 없이 설정에 연결됨과 QA 캘린더 표시 |
| Google 일정 생성 | PASS | 추가 화면에서 Google Calendar 일정과 QA 전용 캘린더를 선택해 합성 종일 일정 한 건 생성. 앱 및 사용자 웹 확인 |
| Google 일정 제목 수정 | PASS | 같은 합성 일정의 변경 제목을 앱에서 확인했고 사용자가 웹에서 반영 확인 |
| Google 일정 시각 수정 | NOT RUN | 합성 일정은 종일 일정으로 검증 |
| Google 일정 삭제 | PASS | 동일 합성 일정만 삭제. 앱에서 완료 및 목록 제거를 확인했고 사용자가 웹에서 삭제 확인 |
| 새 Portable 재실행 후 복원 | PASS | 동일 프로필로 재실행하여 설정에서 연결됨 및 QA 캘린더 확인 |
| 기존 QA 일정의 월간·날짜별 표시 | NOT RUN | 기존 일정에 대한 독립 확인 근거 미확보 |
| QA 프로세스 정상 종료 | PASS | 앱의 완전 종료 사용. QA 앱·런처 종료, 비공개 QA 경로의 BOGUNON 실행 프로세스 0개 확인 |

새 후보 재실행 직전 가용 RAM은 3.75 GiB였다. 기존 프로필을 재사용했고 일정 변경은 이번 검증에서 생성한 합성 일정 한 건에 한정했다. 앱 증거는 Windows UI Automation으로 확인한 상태와 화면 전후 관찰이며, 웹 반영은 현장 사용자가 직접 확인했다. Git에는 개인정보를 제외한 이 기록만 보존한다. 화면 캡처 및 프로필 파일은 첨부하지 않았다.

판정은 확인한 CRUD 및 재실행 복원 범위에서 PASS다. 시각 변경과 기존 일정의 월간·날짜별 표시는 미검증이다. 공개 배포는 별도 승인 사항이다.
