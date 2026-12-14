# 격리 업데이트 시험 채널

시험 서버는 disposable Runner의 `127.0.0.1:443`에만 바인딩한다. 매 실행마다 생성한 CA와 IP SAN이 있는 서버 인증서로 HTTPS를 제공한다. 사전에 신뢰하지 않은 연결이 거부되는 것을 확인했다. 시험 프로세스가 신뢰한 CA만으로 HTTPS를 연결하고, 메모리에서 생성한 시험용 Ed25519 키로 신선한 schema 2 manifest를 서명한다.

기존 설치본을 설치한 Runner 내부에서만 이전 앱 ASAR 복사본의 피드와 CA를 시험 데이터로 대체하고 통합 헬퍼를 넣는다. 배포 대상 NSIS는 인증된 암호화 Artifact에서 복원하고 SHA-256이 영수증과 일치하는 원본 바이트를 제공한다. 시험 앱과 원본 운영 앱의 검수 범위를 영수증에 기록한다. 운영 인터넷으로의 앱 egress를 Windows Firewall로 차단한다.

패키징 전 검문은 고정 운영 피드 설정 해시와 스테이징 설정을 확인하고, Main에서 시험 신뢰 설정이 검출되면 빌드를 중단한다. 패키징 후에는 NSIS·Portable에서 추출한 ASAR의 스테이징 일치와 시험 파일 및 신뢰 설정 부재를 검사한다. 시험 개인키와 개조한 앱은 Artifact에 포함하지 않는다.

- Linux HTTPS 계약 PASS. 미신뢰 CA 거부, 시험 CA 추가 후 인증, 실제 응답 바이트, 서명 오류, 변조 응답을 확인했다.
- Windows 선행 시험 PASS. 실제 설치된 이전 앱에서 HTTPS·Ed25519와 사용자 동의를 거쳐 원본 beta.21 설치기를 설치하고 새 버전을 실행했다. [영수증 및 합성 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49353432100/artifacts/16792910151)
- [시험 코드](https://github.com/school-health-hub/BOGUNON_DESK/tree/release/beta22-public-rc/scripts/qa/b22)
