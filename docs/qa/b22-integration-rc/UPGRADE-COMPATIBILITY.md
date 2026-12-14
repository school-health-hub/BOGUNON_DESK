# 기존 설치 및 사용자 자료 호환

고정 beta.20의 실제 Windows 설치본에서 13개 영역에 합성 자료와 설정을 만들었다. 통합 헬퍼를 통해 고정 beta.21 NSIS를 설치하고 재실행을 관측했다. 새 설치본을 격리 프로필로 다시 열어 일정·할 일·메모·Finance·위젯·화면·Dock·수다리·계정·동기화 데이터를 비교했고 DPAPI로 합성 비밀을 다시 읽었다. [실행 및 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49351496221)

beta.21→beta.22 인플레이스는 별도 NSIS 설치 후 13개 영역 및 DPAPI를 대조한다. 자동 업데이트는 같은 beta.22 설치기를 HTTPS·시험 서명을 통해 다운로드하는 별도 시나리오다. [최종 RC 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178)
