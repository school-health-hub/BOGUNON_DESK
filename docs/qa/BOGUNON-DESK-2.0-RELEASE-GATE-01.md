# BOGUNON DESK 2.0 RELEASE GATE 01

2026-12-03 KST 점검. 목표 출시일 2026-12-18. 판정 **BLOCKED**.

현장 검증 후보 Source는 `81898e9a86c792e7e98cc0899ffc3bd3b23a2bf9`다. 바이너리 내 제품 버전은 2.0.0-beta.16이며 정식 배포 파일의 Source와 해시는 아직 확정하지 않았다. [현장 QA](BOGUNON-CALENDAR-LIVE-FINAL-02.md) · [패키징 근거](BOGUNON-CALENDAR-INTEGRATION-FINAL-01.md) · [이전 설치/업데이트 검증](RELEASE-GATE-01.md).

| 게이트 | 상태 | 근거 및 완료 조건 |
| --- | --- | --- |
| BOGUNON 단일 일정 양방향 연동 | PASS | 실제 웹과 DESK에서 생성·수정·삭제 흐름 확인 |
| 공문 → 일정 및 Windows 화면 | CONDITIONAL | 공문 사전입력, BOGUNON 온라인 등록의 웹 반영 및 삭제 후 DESK 재조회 확인. Google 공문 진입점, 취소 및 화면 크기 검증 잔여 |
| Windows NSIS 및 Portable 후보 생성·해시 | PASS | Actions 47022062707 성공, 두 EXE 승인 해시 일치. 실제 현장 실행은 Portable |
| Windows Authenticode | BLOCKED | 학교 PC Get-AuthenticodeSignature 결과 두 EXE 모두 NotSigned. 최종 후보에 승인 게시자 서명 적용, Valid 및 게시자 대조 필요 |
| 실제 자동 업데이트 및 배포 메타데이터 | BLOCKED | 기존 서명 검증 계약 및 승인되지 않은 게시자 거부 근거 존재. 정식 후보용 서명 매니페스트와 패키지, 경로·버전·크기·SHA-256 검증, 기존 설치본에서 설치 동의 및 안전한 업데이트의 실제 검증 필요 |
| 사용자 데이터 보존·복구 | CONDITIONAL | QA Portable에서 기존 격리 프로필과 Google 연결 복원. 정식 업데이트·제거·재설치 후 저장 자료·설정 보존, 백업 복원과 실패 시 복구는 격리 Windows 환경에서 검증 필요 |
| 최종 설치·제거·재설치 | NOT RUN | 기존 QA의 설치 증거는 이전 후보에 귀속. 서명된 최종 NSIS로 격리 검증 필요 |
| 공개 다운로드·버전 표시·설치 안내 | CONDITIONAL | beta.16 표기 확인. 정식 버전, 공개 다운로드 경로, 무결성 정보 및 Windows 설치·업데이트·복구 안내 확정 필요. [기존 릴리스 문서](../RELEASE.md)의 Tauri 출판 절차와 Electron 절차를 구분할 것 |
| 공개 OAuth 및 운영 승인 | CONDITIONAL | 현장 QA 계정 연결 증거만 존재. 실제 공개 구성을 검토하고 필요한 검증과 사용자 승인 확보 |

우선 공문 및 화면 현장 QA를 마무리한다. 이후 정식 버전 및 승인 게시자 서명을 확정하고, 기존 설치본에서의 업데이트·데이터 보존·복구를 격리 환경에서 검증한다. 마지막으로 최종 Source와 두 파일 해시, 다운로드 메타데이터 및 사용자 안내를 대조한 뒤 별도 출시 승인을 받는다.
