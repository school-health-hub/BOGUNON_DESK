# B20-AUTO-QA-03 Windows 자동 검수

종합 판정은 **PARTIAL**이다. Wide에서 위젯 추가 버튼을 학교 업무 시스템이 가리는 결함을 실제 beta.20 설치본에서 재현했다. 제품 수정 및 신규 패키징은 수행하지 않았다.

- 제품 `43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7`, Release `b3719b35f573a26d0e2987a72bf13f14cd107409`, 기존 패키지 Artifact `16717917152`.
- 최종 QA 실행 기준 `3e9f74336b8923448cf994ac57e2b96d5340cc6b`, QA-02 분기 기준 `3931fc11a4d75847bbda754a82499178542ecf9d`, QA-FIX 보존 `19e1f2400fe7a4b208cd5f203c327e39f7096e8c`.
- GitHub-hosted Windows 2025, Guard preflight 기준 여유 메모리 4 GiB와 임시 디스크 10 GiB 통과. 검증된 기존 암호화 패키지를 Runner에서 인증 복호화하고 NSIS를 설치했다. NSIS SHA-256 `6d4261345f65171c3753d9871029f817edcfe53bfbe0c4b239d35f17ccf989a6`. 설치 EXE 아웃바운드 차단, 합성 프로필 및 disposable 파일 정리를 적용했다.

| 시나리오 | 판정 | 관측 및 증거 |
|---|---|---|
| Wide 위젯 추가 | FAIL | 실제 클릭이 학교 업무 시스템에 전달. 포커스와 Enter로 선택창 표시 확인. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49325811426/artifacts/16775825071) |
| Compact 선택창 및 추가 | PASS | 실제 Windows 커서로 열림 확인. 닫기 및 빠른 메모 추가는 설치본 Renderer에서 확인. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49325811426/artifacts/16775485210) |
| Compact 크기 조절 | FAIL | 메모가 최소 높이인 첫 시도는 부적합. 후속 높이 증가에서도 배치 높이 변화 확인 실패. 단독 제품 결함 여부 미확정. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49326516089/artifacts/16774703997) |
| Compact 이동 | FAIL | 추가한 메모의 Renderer 드래그 전후 좌표가 (211, 422)로 같았다. 별도 제품 결함 여부 미확정. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49327262866/artifacts/16775586509) |
| Compact 위젯 제거 동작 | PASS | ‘이 모니터에서 숨기기’ 선택 후 위젯이 화면에서 제거됐다. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49327262866/artifacts/16775586509) |
| 일정 등록·수정 | PASS | 합성 일정의 제목 작성 후 실제 저장 문서에 반영되는 것을 확인했다. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49327262866/artifacts/16776880408) |
| Compact 편집 완료·저장·재실행 | PASS | 메모를 다시 표시해 변경된 배치를 만든 뒤 완료했다. 정상 종료 및 동일 프로필 재실행 후 저장 배치와 메모 표시가 일치했다. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49327867865/artifacts/16775472020) |
| 일정 삭제 | PASS | 삭제 확인창에서 승인한 뒤 저장 문서가 빈 목록으로 돌아왔다. 정상 종료했다. [최종 CRUD 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49327867865/artifacts/16776735823) |
| Workspace Start | PASS | Palette Dock 설정 진입 후 기존 설정의 Workspace 열기 경로로 실제 보이는 Start 확인, 정상 종료. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49326516089/artifacts/16774239439) |
| 비정상 종료 복구 | PASS | Runner의 소유 프로세스 PID만 종료, 종료 코드 1, 동일 합성 프로필의 Wide 배치와 저장 메모 비교 일치, 다음 실행 정상 종료. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49325811426/artifacts/16774338941) |
| 단일 화면 가용 폭 전환 | PASS | Compact → Standard → Wide → Full → Compact에서 실제 창 너비와 위젯·Dock 경계 측정, 정상 종료. 실제 OS 해상도 전환은 NOT RUN. [증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49325811426/artifacts/16772804332) |
| 물리 듀얼모니터·시스템 고배율 | NOT RUN | Runner 단일 화면 100% 조건 |

실행 기록은 [초기 매트릭스](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49325811426), [집중 후속](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49326516089), [잔여 시나리오](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49327262866), [최종 삭제·복원 집중 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49327867865)에 있다. Artifact에 합성 PNG, 구조화된 판정 및 저장 비교를 보존했다. PNG는 실제 설치본의 Renderer 캡처다. GitHub Actions의 실패 표시는 해당 매트릭스의 FAIL 항목을 반영한다.
