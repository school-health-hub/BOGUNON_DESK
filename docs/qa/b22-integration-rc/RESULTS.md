# B22-INTEGRATION-RC 최종 결과

종합 **PARTIAL**, 공개 출시 **HOLD**. beta.22 암호화 후보를 한 번 제작했고, 동일 바이트의 패키지 검증과 Windows 설치본 집중 검수를 완료했다.

| 항목 | 판정 |
| --- | --- |
| Compact 좌표 및 도구 모음, Win32 실제 위젯 편집 | PASS. 네 프리셋, 가로·세로 이동·크기 조절·충돌 거부·저장 복원 |
| SUDARI 업데이트 안내 | PASS. 상태·나중에·진행률·동의·다운로드 실패 Renderer 회귀, 실제 설치본 완료·복구 안내와 비활성 대체 창 |
| 실제 격리 자동 업데이트 | PASS. 시험 신뢰를 설정한 beta.21 설치 앱에서 원본 beta.22 NSIS 다운로드, 설치 종료 코드 0, 자동 재실행, 합성 파일 7개 해시 일치 |
| beta.21 인플레이스, 13개 영역과 DPAPI, Portable | PASS |
| Palette Only·초기 설정·Dock·일정·할 일·Workspace·수다리 미연결 입력·동기화 OFF | PASS. 격리 Windows 실행 |
| 패키지 내장 Source·해시·인증 복호화·운영 Ed25519 설정 | PASS |
| Cloud 셸 직접 다운로드 | BLOCKED. Artifact 저장소 HTTP 403. Windows Runner 복원은 PASS |
| 운영 업데이트 발행 및 실제 운영 피드 | NOT RUN. 배포 승인 게이트 |
| 설치 중 실패 후 파일 롤백, 재실행 실패 주입, 물리 듀얼모니터·고배율 | NOT RUN |
| Authenticode 게시자 서명 | 두 실행 파일 모두 NotSigned. WIN-SIGN-01 유지 |
| 실제 OAuth·AI·운영 DB·운영 동기화 | NOT RUN |

선택 위치 시나리오 자체는 사방 여백 부족 fixture를 만들지 못해 PARTIAL이다. 같은 화면 조건은 별도 deep-edge에서 검증했다. [실제 Windows 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178)

[자동 업데이트 영수증 및 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178/artifacts/16792607236) · [Compact와 수다리 추가 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49356267036) · [후보 파일](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352938618/artifacts/16789873424)
