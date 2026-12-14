# B20-AUTO-QA-02 검수 결과

2026-12-15 KST · 기존 beta.20 NSIS · Windows 2025 GitHub-hosted Runner

| 입력 | 고정값 |
|---|---|
| Release HEAD | `b3719b35f573a26d0e2987a72bf13f14cd107409` |
| 내장 제품 Source | `43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7` |
| 암호화 후보 | Artifact `16717917152` |
| NSIS SHA-256 | `6D4261345F65171C3753D9871029F817EDCFE53BFBE0C4B239D35F17CCF989A6` |
| QA 개선 증거 | Source `ae1d94d839a8b59e946b5b3a622ced813216be21`, 보존 `19e1f2400fe7a4b208cd5f203c327e39f7096e8c` |

기존 297/297 및 영향 65/65는 소스·jsdom·store 결과다. 이번 검수의 Windows GUI 및 패키지 IPC 결과와 합산하지 않았다. 기존 beta.20 Windows Portable·인플레이스 업그레이드 검수도 원래 범위로 재사용했다.

## 1차 검정

Storage Guardian, 봉투 다운로드·인증 복호화·두 EXE 해시 대조, 실제 NSIS 설치가 통과했다. 설치 앱 외부 통신을 방화벽으로 차단하고 운영 사용자 환경과 분리된 새 합성 프로필로 실행했다.

| 검사 | 판정 | 관측 |
|---|---|---|
| 최초 안내 | PASS | 새 프로필에서 로컬 사용을 선택하고 네 단계 안내를 완료했다. |
| 기본 배치와 Dock | PASS | Palette Only, Modern Rose 시계·오늘의 요약·월간 달력·오늘 할 일과 Dock 홈을 확인했다. |
| 달력 폭별 일정 | PASS | 동일 합성 제목을 Compact와 Wide 화면에서 표시했다. 뷰포트 410→768 px, 달력 너비 140→290 px. |
| 일정·할 일 CRUD | PASS · 패키지 IPC | 설치본의 기존 bridge로 합성 항목 생성·조회·수정·삭제 및 삭제 확인을 수행했다. |
| 설정·재실행 | PASS | Wide, Dock 프로필, 레이아웃을 대조했고 종료 코드 0과 연결 해제를 관측했다. |
| 모바일 OFF | PASS · 패키지 IPC | 모바일 동기화 bridge가 비활성으로 응답했다. |
| 수다리 | FAIL · 1차 실행 | bridge를 통해 설정 저장 후 현재 화면에서 캐릭터 버튼을 찾는 대기가 만료됐다. 제품 결함으로 확정하지 않았다. |
| 관측 오류 | PASS | 연결 이후 수집된 Renderer pageerror 0, 정상 종료 확인. 강제 크래시 주입은 하지 않았다. |

[1차 Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49322164009) · [합성 화면·원본 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49322164009/artifacts/16772676770)

## 2차 검정

1차 수다리 검사를 제품 화면의 설정 토글로 변경하고, 위젯 편집 진입과 할 일 실제 GUI 조작을 확대했다. 통과한 CRUD IPC·달력 폭·재실행 단계는 재실행하지 않았다. 새 사용자 세션 진입에 필요한 최초 안내는 공통 준비 단계다. [2차 Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49322904143)

할 일 GUI에서 로컬 항목의 등록·목록 조회·수정·삭제를 확인했다. 동기화 OFF 상태에서 온라인 동기화 패널이 표시되지 않는 것도 확인했다. 위젯 추가 메뉴와 수다리 설정 버튼 CDP 클릭은 타임아웃했고, 이 실행에서 정상 종료 확인도 타임아웃했다. 정상 종료 후 복원은 1차 검정에서 PASS다. 2차의 실패 영수증도 보존한다. [2차 합성 화면·영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49322904143/artifacts/16772467204)

## Windows 포인터 후속 검정

3차는 허용된 Runner 안에서 CDP가 찾은 버튼 좌표를 Windows 커서로 이동한 후 해당 위치의 창이 검수 중인 Electron 프로세스 소유인지 확인했다. 편집 상태의 위젯 추가 버튼에는 도달했으나 위젯 선택 대화상자 가시성 확인은 실패했다. 이 실행에서는 편집이 끝나지 않은 상태에서 수다리 설정 표시와 종료까지 실패했으므로 수다리만 새 프로필의 독립 경로로 분리했다. 실패를 제품 결함으로 단정하거나 PASS로 바꾸지 않았다. [포인터 Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49323551352) · [원본 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49323551352/artifacts/16772053179)

## 최종 판정 — PARTIAL

4차 격리 실행에서는 실제 Windows 커서로 수다리 환경설정 토글을 켜고 비서 창을 열었다. AI 미연결 표시와 요청 입력 차단, 정상 종료 코드 0을 확인했다. 연결 이후 Renderer pageerror는 관측되지 않았다. [수다리 검수 PASS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49324176898) · [실제 창 캡처·영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49324176898/artifacts/16774377882)

위젯 선택창 가시성 검사는 FAIL로 유지한다. 위젯 추가·제거·드래그·크기 조절의 전체 흐름은 NOT RUN이다. 이 결과만으로 원인을 제품 결함으로 확정할 수 없다. 물리 화면·시스템 배율·다중 모니터 및 실제 AI·운영 인증·운영 동기화는 검수하지 않았다. 제품 코드·패키지·Release/main 변경 없이 검수 코드와 증거만 보존했다.
