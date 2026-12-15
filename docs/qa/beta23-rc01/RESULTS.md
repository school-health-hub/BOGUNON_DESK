# beta.23 RC-01 Windows 자동 수락 검수

승인 제품 Source `bb1a9cc373c1ed1be5f80d8396653d15173f0586`. 패키징 워크플로 Source `d7479f912340c3a4981f614cf4075b579a99195a`. Windows x64 beta.23. 검수와 설치 인계는 [LOCAL-HANDOFF.md](./LOCAL-HANDOFF.md)에 기록했다.

| 결과 | 범위 |
| --- | --- |
| PASS | 실제 NSIS와 Portable의 버전, Source, SHA-256 및 BOGC 암호화·복원. 양쪽 Authenticode NotSigned |
| PASS | 두 패키지의 동일한 앱 ASAR `70e29a2740e1c3b453fa5ddefe0a7f04ac673b0b5f60ba38c90796c2a87c1727`, AI-04 addon SHA-256 `f64edff46c75306ba40c9b66211fc25f1824eee8b4037bad49875d442d407073`, Sniglet 및 OFL, Pacifico·합성 transport·LIVE-01 전용 기능 제외 |
| PASS | 실제 NSIS 최초 실행, Windows 프로세스의 네이티브 모듈 로딩, 수다리 Windows 화면의 Sniglet 27px 및 자간 1.1px, ChatGPT Provider 선택, 미연결 차단, 일반 알림과 업데이트 결과 안내, 정상 종료 |
| PASS | 패키지의 Provider 코드에서 합성 상태로 실행 가능, 인증 만료, 권한 부족 및 모듈 누락 판정 |
| PASS | 실제 beta.22 → beta.23 NSIS 인플레이스 설치 후 버전 확인. 합성 프로필 13개 영역 및 DPAPI 복호화 보존 |
| PASS | 실제 Portable 실행·종료, DESK17 기본 OFF, 업데이트 서명·해시·버전 및 종료 보호 집중 회귀 |
| NOT RUN | beta.23 실제 ChatGPT 재호출 및 운영 업데이트 피드. 기존 LIVE-01 실계정 증거 재사용 |

## Windows 근거

- [최초 설치, 수다리 화면 및 네이티브 로딩](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49470348060/artifacts/16846593547)
- [인플레이스 설치, 합성 프로필 및 DPAPI](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49470348060/artifacts/16847307921)
- [Portable 및 업데이트 모듈 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49470348060/artifacts/16846728343)
- [초기 격리 자동 업데이트 시도](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49470348060/artifacts/16847592530)

## 격리 자동 업데이트 PASS

beta.22 설치 경로에만 시험 HTTPS 피드와 시험 신뢰 루트를 적용했다. 실제 beta.23 NSIS 바이트를 서명된 매니페스트로 제공했다. 수다리가 꺼진 경우의 기존 업데이트 카드에서 감지, 다운로드 진행, 설치 동의와 종료를 검수했다. 잘못된 서명, 전송 중단 및 변조된 설치기는 차단됐다. NSIS 종료 코드 0을 확인했고 설치에 215초가 걸렸다. 자동 재실행된 EXE는 beta.23이었으며 합성 파일 7개의 SHA-256이 모두 유지됐다. 수다리 활성 상태의 업데이트 알림은 최초 설치 시나리오에서 별도로 통과했다. 운영 피드 검수는 NOT RUN이다.

초기 시도는 유효 매니페스트 확인 단계에서 실패했고, 진단 추가 시도의 Renderer 인자는 검수기에서 수정했다. 최종 검수에 동일한 암호화 Artifact를 재사용했다.

- [최종 격리 자동 업데이트 영수증 및 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49472869378/artifacts/16848585583)
