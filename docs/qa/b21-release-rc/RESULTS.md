# B21-RELEASE-RC 검수 결과

종합 **PARTIAL**. 암호화된 beta.21 후보와 실제 Windows 주요 사용자 흐름 검수는 완료했다. 선택 중 합성 배치 IPC 갱신 시 Compact 메뉴가 이전 위치에 남는 조건은 FAIL로 보존했다. 정상 Win32 세로 이동에서는 재현되지 않았다.

| 검수 | 판정 | 결과 |
|---|---|---|
| Windows x64 NSIS·Portable 제작 | PASS | 동일 고정 Source에서 한 번 제작. 패키징 당시 검사기 Source 고정 오류는 동일 암호화 Artifact 재검증으로 해결. [패키지 검증](PACKAGE-VERIFICATION.md) |
| Wide·Compact·Standard·Full 위젯 추가 | PASS | 실제 Win32 중앙·양쪽 가장자리 좌표, 선택창·키보드·학교 런처 복원 및 사용자 저장 위치. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16781217423) |
| Compact 위젯 geometry | PASS | 실제 Win32 드래그, 설정 확인창, 크기 증가·한계·충돌 거부, 숨김과 복원·정상 종료·재실행. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16781477489) |
| Compact 세로 Win32 이동·사방 경계 | PASS | 선택한 위젯을 실제 OS 포인터로 위로 이동하고 핸들 노출과 위치 저장 확인. 메뉴를 놓을 명확한 방향이 없는 달력 배치에서도 viewport와 핸들 검정 통과. [대조 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49337681171/artifacts/16780774343) |
| Compact에서 선택 중 IPC로 좌표 갱신 | FAIL | y 7→3에서 이전 메뉴 좌표가 700ms 이후에도 남아 핸들을 가림. 재선택 뒤 노출 확인. 정상 Win32 이동과 분리해 기록. [재현 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49337253783/artifacts/16781243413) |
| 최초 실행·Palette Only·기본 위젯·Dock | PASS | 실제 설치본 격리 프로필. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16781127166) |
| Calendar GUI CRUD | PASS | 등록·수정·삭제 후 설치본 저장 문서 대조. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16782506851) |
| 할 일 GUI CRUD | PASS | 최초 실행 직후의 진입 대기와 대화상자 탐색을 보완해 생성·수정·삭제 및 저장 자료 대조. [집중 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49336597415/artifacts/16780188180) |
| Workspace Start | PASS | Dock 설정을 거쳐 Workspace Start가 Win32에서 표시됨을 확인. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16779463842) |
| 수다리 및 동기화 OFF | PASS | AI 미연결 입력 readOnly, 동기화 비활성 상태 및 기본 위젯 확인. 실제 AI·계정 연결은 HOLD. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16781127166) |
| beta.20 → beta.21 NSIS | PASS | 실제 인플레이스 설치, 동일 합성 프로필 13개 영역 및 DPAPI 일치, 잔여 프로세스 0. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16779318943) |
| Portable | PASS | 제품 내장 Source·버전·격리 프로필, Palette Only와 Dashboard 숨김, 동기화 OFF, 정상 종료 후 잔여 프로세스 0. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16782082565) |
| 업데이트 계약·모듈 | PASS | beta.20 → beta.21, 동일 버전에서 다운로드 없음, 변조 서명·해시 및 하위 버전 거부, 손상 파일 제거 및 오류 중 기존 버전을 유지하는 모듈 동작. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49336597415/artifacts/16781003195) |
| 전체 자동 업데이트 설치·실패 롤백 | NOT RUN | 기존 모듈 검사 및 수동 인플레이스 설치와 별도. 운영 카탈로그는 수정하지 않았다. |
| 물리 다중 모니터·실제 고배율 | NOT RUN | 단일 Windows Runner 화면 1024×768, 작업 영역 1024×720, 100%. |

검사기 자체의 Source 고정값 오류, 할 일 관리 진입 대기 오류, 동일 버전 manifest 인증 조건 오류는 원래 패키지로 각각 재검사했다. 제품 Source와 패키지의 실행 파일 바이트는 검수 중 바꾸지 않았다.
