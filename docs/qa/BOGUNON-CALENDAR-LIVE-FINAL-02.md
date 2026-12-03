# BOGUNON-CALENDAR-LIVE-FINAL-02

2026-12-03 KST 학교 PC 현장 QA. 제품 Source `81898e9a86c792e7e98cc0899ffc3bd3b23a2bf9`, 출발 보고서 HEAD `e03647e3464a502478f7254a0539d61d1c9936d2`. [기준 보고서](BOGUNON-CALENDAR-INTEGRATION-FINAL-01.md) · [Issue #33](https://github.com/school-health-hub/BOGUNON_DESK/issues/33) · [Windows Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47022062707).

- Artifact ZIP SHA-256 `372336a5f4d7a0305305363e83e4c3e533606f06813614f21c369f7b2f93a3e8`. 암호문 체크섬, GCM 2패스, 두 EXE 해시 PASS.
- 실행 Portable SHA-256 `C94065E7D2F8A5CFAD3823BEEB71DD8FEAE33710D29310FE8EE2B225132B1197`. 기존 QA 프로필, Windows 사용자 및 TEST_RUN 재사용.

| 검증 | 결과 | 근거 |
| --- | --- | --- |
| BOGUNON 계정 연결 | PASS | 사용자가 승인된 계정으로 인증, DESK의 연결됨 확인 |
| DESK → 웹 일정 생성 | PASS | BOGUNON 온라인 선택, DESK 표시와 사용자 웹 확인 |
| DESK → 웹 제목 수정 | PASS | DESK 온라인 저장 및 변경 제목 재조회, 사용자 웹 확인 |
| 웹 → DESK 제목 수정 | PASS | 사용자 웹 수정, DESK 목록의 WEB EDIT 제목 확인 |
| 웹 → DESK 삭제 | PASS | 사용자 웹 삭제, DESK에서 다시 조회 후 고유 제목 일치 0건, 연결됨 확인 |
| Google 계정 및 QA 캘린더 복원 | PASS | 새 Portable의 연결 설정과 QA 캘린더 확인. 이 Source에서 Google CRUD 재실행은 NOT RUN |
| 일정 추가 및 온라인 일정 상세·편집 | PASS | 출처 선택 후 합성 일정 생성, 상세에서 같은 일정 제목 수정 |
| 월간·날짜별 일정 화면 표시 | PASS | Windows UI Automation에서 월간 날짜 버튼과 날짜별 일정 목록 확인. 시각 잘림 판정은 별도 |
| 공문 핵심정리 → 할 일로 등록 | PASS | 합성 원문을 선택 문서 로컬 핵심정리로 분석. 외부 AI 호출 없이 등록 화면 열림 |
| 공문 제목·기한·설명 사전입력, 세 대상 선택 | PASS | 합성 제목, 날짜 및 제출 방법을 입력값에서 대조. BOGUNON / Google / DESK 로컬 선택 확인 |
| 공문 초안 취소 | CONDITIONAL | 취소 조작 확인. 세 저장소에서 미등록을 각각 독립 조회하는 검증은 NOT RUN |
| 공문 기한·설명 수정 | NOT RUN | 입력 컨트롤 확인. 수정 및 유지 여부 확인 예정 |
| 공문 → BOGUNON 온라인 등록·정리 | PASS | 합성 ABC73 일정의 앱 등록 완료. 사용자가 웹에서 같은 일정 표시와 삭제 확인. DESK 12월 3일 패널의 BOGUNON 다시 조회 후 연결됨 및 ABC73 일치 0건 확인 |
| 공문 → QA Google 실제 저장·조회·삭제 | NOT RUN | 기존 Google CRUD PASS는 과거 검증 Source에 귀속 |
| 공문 대상 외 저장소 미등록 | NOT RUN | 선택한 일정 시스템 등록 완료 메시지 확인. 교차 저장소 독립 검증 대기 |
| 900×680 / 1280×800 / 최대화 시각 검증 | NOT RUN | 화면 잘림·겹침에 대한 증거 미확보 |
| 단일 QA Portable 정상 종료 및 잔여 프로세스 | NOT RUN | 공문 및 화면 검증을 위해 동일 실행본 유지 중 |

현장 증거는 앱의 실제 UI Automation 상태와 사용자의 웹 관찰이다. 이 문서에는 합성 QA 결과와 제품 해시만 포함한다. 스크린샷, 실제 일정, 계정 식별자, 비공개 로컬 파일을 게시하지 않는다. 출시 판정은 [출시 게이트](BOGUNON-DESK-2.0-RELEASE-GATE-01.md) 참조.
