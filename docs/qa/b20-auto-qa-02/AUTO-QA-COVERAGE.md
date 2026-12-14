# B20-AUTO-QA-02 검수 범위

| 영역 | 소스·jsdom 증거 | 고정 NSIS Windows 증거 | 남은 범위 |
|---|---|---|---|
| 최초 실행·Workspace Start | B20-QA-FIX-01의 bootstrap·onboarding 검수 | 새 프로필 최초 안내의 네 단계 PASS | 일반 Dashboard의 Workspace Start 화면은 Palette Only 경계 안에서 별도 표시를 강제하지 않았으므로 NOT RUN |
| Starter Preset·Palette Only | 기존 레이아웃 fixture | Modern Rose 기본 카드 4종 및 Dock 표시, Palette 모드 PASS | 별도 프리셋 전환 전체 조합 NOT RUN |
| 일정·달력 | store 및 jsdom fixture | 합성 일정 CRUD는 패키지 IPC PASS. Compact/Wide 일정 제목 표시는 Windows GUI PASS | 달력 편집기의 일정 입력 CRUD는 NOT RUN |
| 할 일·모바일 UI | 기존 mock·store | 할 일 CRUD는 패키지 IPC 및 Windows GUI 둘 다 PASS. 모바일 OFF bridge 및 온라인 영역 미표시 PASS | 실제 운영 인증·동기화 HOLD |
| Workspace·Dock·저장 | 기존 source·jsdom | 기본 Dock 표시, Wide·Dock 프로필·배치 저장 후 재실행 PASS | 일반 Workspace Start 및 물리 Dock·작업표시줄 겹침 NOT RUN |
| 런타임·사용자 자료 | 기존 자동 검수 및 기존 beta.20 인플레이스 비교 재사용 | 1차 검정 정상 종료 코드 0, 재실행, Renderer pageerror 미관측 | 강제 종료, 복구, 장시간·실사용 프로필 검사는 NOT RUN |
| 화면 증거 | 이전 mock·합성 fixture와 별도 | 실제 Windows 설치본의 Electron 창 PNG. OS 전체 데스크톱 합성과 물리 화면 검사는 별도 | 물리 모니터·고배율 NOT RUN |

위젯 편집 상태 진입은 관측했으나 선택창 표시 검사는 FAIL, 항목 조작 전체는 NOT RUN이다. 수다리 토글·캐릭터·비서 미연결 화면과 입력 보호는 Windows GUI PASS다. [후속 판정](RESULTS.md) 합성 화면은 운영 사용자 자료나 실제 계정을 포함하지 않는다.
