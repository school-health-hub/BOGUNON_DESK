# 자동 검수 적용 범위

| 계층 | 적용 |
|---|---|
| 이전 소스 검수 | 수정 Source의 301/301, 변경 영향 69/69는 [B20 제품 수정 보고](https://github.com/school-health-hub/BOGUNON_DESK/blob/227df132d5d22940ae9c8a39ad6bb711b3f37974/docs/qa/b20-product-fix-01/RESULTS.md)에서 재사용했다. beta.21의 제품 diff는 버전 한 줄이다. |
| 부가 소스 검수 | 패키징 CI의 공식 origin 계약 및 설치본 CI의 업데이트 버전·서명·해시 및 미저장 입력 보호 테스트 |
| 실제 Windows 설치본 | GitHub-hosted Windows 2025에서 동결된 암호화 후보를 재인증·복호화하고 NSIS 설치 및 Portable 실행. 테스트 fixture와 세션은 Runner 임시 디렉터리 내 합성 프로필로 제한 |
| OS 마우스와 Renderer 입력 | 실제 마우스 입력은 Win32 포인터를 소유 프로세스의 창에서 조작하고 대상 DOM 이벤트를 대조한다. 키보드, 상태 조회와 합성 배치 준비는 CDP 및 기존 IPC를 사용한다. PNG는 실행 중인 설치본의 Renderer 화면이다. |
| 운영 의존성 | 인증·DB·동기화, 실제 AI, 운영 업데이트·공개 출시는 HOLD. 실제 시스템 고배율 및 물리 듀얼모니터는 NOT RUN. |
| Storage Guardian | Cloud 작업 시작 시 가용 RAM 약 16 GiB, 디스크 약 27 GiB. GitHub-hosted Windows의 신규 작업은 가용 RAM 4 GiB·디스크 10 GiB 게이트 이후 실행. 기존 사용자 환경은 그대로 두고 승인된 패키징·검수 경로를 재사용했다. 패키징 Runner의 가용 RAM은 13.25 GiB였다. |

시나리오 간 오염을 막기 위해 Win32 레이어, geometry, Calendar, Workspace, 오프라인 UI, Portable, 업그레이드 작업을 별도 Runner로 분리했다. [워크플로](../../../.github/workflows/beta21-public-rc-native.yml)
