# AUTO-QA-01 검수 결과

Windows 전체 수락 **PARTIAL**, 공개 출시 **HOLD**. QA 전용 브랜치 `qa/auto-qa-01`에서 기존 설치본·테스트·합성 자료를 사용했다. 아래 신규 검사는 설치본, 네이티브 모듈, React 테스트, Electron Host를 구분한다.

## Source와 실행본

| 기준 | 고정값 |
|---|---|
| 동결 제품 | 3bdc5cf39193b5ea5f2d33f925ed4942fe7c8152 |
| 통합 원격 | ffbe1addd2c64b4c5d580d03404727e88602a415 |
| 패키징 | 7fd3ddc6b2f87a73712c63d7e87dedc4e63c1356 |
| RC 원격 | fa48787c59628cdc9383c8002dbe614e435b3523 |
| RC02 원격 및 QA 시작점 | 8a1d8bb79284c20c062c38675acca9e11b7f9171 |
| Artifact | 16707075877 |
| NSIS SHA-256 | 7B448EA94342F02E2727EE1FA2A6F59F58DC4EF4E7FBE600919D57FFFBA6D2E3 |
| Portable SHA-256 | 59F8990458F4811D06E540CE40A6956369305AE0568C8EF0519402CD4ACE39FD |

Cloud Windows 작업마다 복호화한 두 EXE를 고정된 해시와 대조하고 격리 프로필에 NSIS를 설치했다. 운영 사용자 자료 및 계정을 사용하지 않았다. 로컬 경량 작업 시 가용 RAM 2.33 GiB, 커밋 여유 10.82 GiB, C 여유 55.23 GiB, F 여유 99.36 GiB였다. 로컬 Portable은 자동화 대상에서 제외했다. School Security Guardian 전용 엔진 실행은 NOT RUN이다. [동결 실행본](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49186383963/artifacts/16707075877)

## 기능과 업무 흐름

| 대상 | 판정 | 확인된 범위 |
|---|---|---|
| 위젯·시계·달력·오늘의 보건실·오늘의 보건업무 | PASS | 합성 session 날짜·시간 표시, 오늘 일정·업무와 D-Day, 빈 목록·오류 상태와 날짜 이동의 Renderer 테스트 |
| 빠른 메모·Dock·Launcher·사용자 설정 | PASS | 메모 surface·IPC, Dock 도구창·Launcher 및 위젯 표시와 저장 설정의 지정 테스트 |
| Purchase·Finder·Inventory·Finance | PASS | Purchase 저장 보존·출력 UI, Finder 검색 및 호환, Inventory 작업공간·store, Finance UI·IPC. 각 도구 전체의 Windows 업무 완료는 PARTIAL |
| 공문작업실 | PASS | 동결 화면이 표시하는 로컬 편집·AI 별도 확인 문구로 검사 기대값을 정정. 파일 UI·privacy 검사 15건 통과 |
| 업데이트 안내·종료 보호 | PASS | 동결된 자동 설치 제한 안내와 실제 설치 버튼명을 검사에 반영. 다운로드 동의 및 종료 guard 검사 5건 통과. 운영 업데이트는 HOLD |
| 생활기록부 도우미 | PARTIAL | 기존 Linux 모음에는 준비되지 않은 native fixture와 현재 HOLD인 외부 AI 성공 기대가 있어 FAIL. 별도로 실제 Windows 설치본의 내장 helper에서 정상 PDF 본문 추출·손상 PDF 오류 분류 및 두 입력의 원본 바이트 보존 PASS. 파일 선택창 종단과 나머지 형식은 이 결과에 포함하지 않음 |
| 일정·할 일·계정 | 기존 PASS | 통합 집중 검사와 RC02의 합성 프로필 재시작·호환 및 DPAPI 범위. 실계정 토큰 이전은 NOT RUN |
| 수다리·C01 | 기존 PASS | 컴팩트 UX, 스킬, 로컬 업무, 다중 창 종료 거부 및 입력 보존. 아래에 신규 Windows 측정 범위를 기록 |
| 소식지 프로젝트 | PASS | 신규 Windows GUI에서 일치하는 원본 PNG를 합성 템플릿에 연결. 완성 이미지 등록·복원·승인 전후 카드 한 장의 Scene SHA와 디코딩 RGBA 일치. 953×954, Scene c5cd7e60d9bd971c2fef5cbe99bb62646257154663c0078f1d492d3f482061d8, RGBA 668dd549bfce7925720df85da5a939ab17a50b97dc098cd12ef08820e01edb13 |

첫 업무 검사에서 13개 업무군 중 10개가 통과했다. 재검수는 구버전 문구를 참조한 공문·업데이트에 한정했다. 생활기록부의 기존 전체 검사 실패 기록은 보존한다. 합성 Provider나 권한 계약을 바꾸지 않았다. 동일 시나리오의 재실행은 별도 성공 수로 더하지 않았다. [첫 업무 검사](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49197366061) · [두 업무군 재검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49197703178) · [Windows 생활기록부 모듈 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49197814712/artifacts/16711570982) · [Windows Scene 화면·원본 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49197214995/artifacts/16711241066)

## 실제 화면과 사용성

동결 제품 Linux Electron Host의 900×680 캡처에서 홈의 네 버튼과 하단 메뉴가 보이고 제목·버튼 한글이 읽힌다. 홈을 열고 ‘할 일 등록’을 눌러도 입력창에 바로 도달하지 않는다. ‘등록창 열기’까지 세 번 눌러야 입력할 수 있고, 입력 중 두 창의 닫기 버튼이 동시에 보인다. 등록 바로가기를 입력창에 직접 연결할지 후속 수다리 UX에서 검토할 수 있다. 해당 화면 검사는 취소 흐름이며 실제 저장은 별도 Host 시나리오에서 검증됐다. [동결 홈 화면](beta19/3bdc5cf3/900x680-compact-01-home.png) · [두 창이 겹친 화면](beta19/3bdc5cf3/900x680-compact-13-task-composer.png) · [별도 사용자 저장 시나리오 화면](beta19/3bdc5cf3/1280x800-15b-user-saved-task.png)

실제 Windows 100%에서는 LOW 창의 ‘주제와 요청’ 라벨에 Malgun Gothic 6개 글리프가 쓰였고 합성 입력 화면을 암호화 보존했다. 이 결과는 글꼴 매핑 관측이다. 모든 본문 및 모든 배율의 한글 시각 판정은 NOT RUN이다. CSS 확대는 OS 배율 실적으로 집계하지 않았다. [LOW 화면 및 글리프 기록](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49197619302/artifacts/16711565491)

## 재사용과 후속 범위

기존 369/369, C01 4/4, 수다리 Host 7/7, Linux production 빌드와 Windows 정상 종료·Portable 재시작·구버전 자료 호환은 각각 기존 범위에서만 유효하다. DESK17 disposable 계약 16 PASS / 1 BLOCKED, 실제 모바일 종단 NOT RUN, 모바일 활성화 HOLD를 유지한다. 실제 AI·운영 계정·업데이트 실패 주입·운영 업데이트는 실행하지 않았다. 신규 SUDARI-UX-02 검사는 해당 제품이 통합되는 시점에 실시한다. [기존 회귀 결과](../../BETA19-REGRESSION-RESULTS.md) · [RC02 Windows 검수](B19-RC-02-WINDOWS.md) · [차기 통합 실행 절차](AUTO-QA-01.md)

## 실제 Windows 저장과 남은 장치 검수

| 항목 | 판정 | 관측 |
|---|---|---|
| PNG GUI 저장 | **신규 PASS** | 승인된 A4 이미지에서 출력 버튼, 앱 소유 Windows 저장창, 실제 파일명 입력·저장 후 파일을 읽었다. 승인된 원본과 SHA-256 일치. bbffa9a30a3de9b3cd275a25040970341d04b8210b6923d579636cab1de3878b |
| PDF GUI 저장 | **신규 PASS** | 독립 runner의 같은 실제 경로로 파일을 저장하고 PDF 파서로 다시 열어 1페이지 확인. 3d7f76e621b6f252cf1aa13d5f7aa7265cc14be05a241818b9dcc1735fd3bf94 |
| 기본 배치·네 모서리 | **PARTIAL / BLOCKED** | 100% 작업 영역 1024×720, Palette 768×720. 관측 위치에서 패널 360×456이 안쪽에 있었다. Renderer 드래그 4회의 최종 좌표가 모두 같았고, OS 입력 재시도에서는 시작 좌표 아래 창이 앱 소유라는 확인에 실패하여 클릭하지 않았다. 실제 네 모서리 이동은 미검증 |
| 실제 고배율·복수 모니터 | **NOT RUN** | 해당 디스플레이 조합이 없는 hosted Windows. 배율이나 모니터를 모의하지 않았다 |

첫 두 저장 시도에서는 저장 경로에서 파일을 확인하지 못했다. 최종 실행에서는 앱이 연 대화상자와 화면 좌표의 창 소유권, 파일명 포커스 및 입력 경로를 확인한 뒤 저장 버튼을 실제로 눌렀다. 두 파일과 승인 화면은 각 암호화 Artifact에 있다. 파일을 여는 검사는 바이트 읽기·형식 파싱이며 외부 PDF 뷰어의 인쇄 미리보기는 NOT RUN이다. [PNG 결과물](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49198014847/artifacts/16710823690) · [PDF 결과물](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49198014847/artifacts/16711611492) · [Windows 배치·LOW 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49198014847/artifacts/16710924503)

해당 실행의 display 작업은 프로세스 정상 종료를 포함해 성공했지만 내부 edgeStatus는 BLOCKED였다. 최종 보고기는 이 조합을 PARTIAL로 반환하도록 수정했다. 새로운 제품 차단 결함은 재현되지 않았다. 사용자가 확인할 항목은 평소 모니터·배율에서의 수다리 모서리 이동, Dock·작업표시줄 가림과 한글 읽기 편의, 실제 업무 사용감 및 출시 결정이다. 소식지 등록·승인·출력 반복은 사용자에게 요청하지 않는다.
