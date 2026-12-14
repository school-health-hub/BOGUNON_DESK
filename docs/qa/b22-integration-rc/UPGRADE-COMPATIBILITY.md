# 기존 설치 및 사용자 자료 호환

고정 beta.20의 실제 Windows 설치본에서 13개 영역에 합성 자료와 설정을 만들었다. 통합 헬퍼를 통해 고정 beta.21 NSIS를 설치하고 재실행을 관측했다. 새 설치본을 격리 프로필로 다시 열어 일정·할 일·메모·Finance·위젯·화면·Dock·수다리·계정·동기화 데이터를 비교했고 DPAPI로 합성 비밀을 다시 읽었다. [실행 및 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49351496221)

beta.21→beta.22 수동 인플레이스는 PASS다. 격리 합성 자료와 설정 13개 영역의 스냅샷 해시가 일치했고, 실제 beta.22 설치본에서 DPAPI 복호화와 정상 종료 후 잔여 프로세스 0개를 확인했다. 합성 스냅샷 SHA-256은 `df3dc25dd765e6e972ebc9113cf45abef2f8eb5893583284129f49193580cae9`다. [인플레이스 설치·자료·화면 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178/artifacts/16793175402)
