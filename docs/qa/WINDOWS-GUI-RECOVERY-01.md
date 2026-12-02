# WINDOWS-GUI-RECOVERY-01

**CONDITIONAL**. Portable 시작과 실제 온보딩 화면 확인, 기능별 GUI NOT RUN, 배포 HOLD.

- 제품 SHA `1d2069bd7d5379e16b2c6305d06d95e5f049dae2`, 기존 검증 Portable SHA-256 `8348A3162D764397165ED45C1AA3D985BF87D02336C21D1B4CCF71EBA0494C92`.
- 기존 F: Portable 세션만 사용. 런처 PID 25852, 제품 PID 39536, HWND 265524의 경로 및 응답 상태를 확인했다.
- 시작 표본 C: 21.70 GiB, F: 113.01 GiB, RAM 0.51 GiB. 기존 앱 수동 검증으로 진행했고 이후 RAM 0.427/0.431 GiB 연속 관측에서 중단했다.
- 전체 창 열거 없이 해당 HWND의 UI Automation 트리를 직접 읽었다. 온보딩의 건너뛰기 요청은 화면 전환을 확인하지 못했고, 다음 버튼을 포커스한 뒤 호출해 1단계에서 2단계로 진입한 것을 확인했다. Palette 선택 컨트롤에서 InvokePattern 미지원으로 전환을 확인하지 못했다. 이 관측의 범위는 자동화 인터페이스이며 제품 결함으로 판정할 근거는 없다.
- 해당 HWND만 대상으로 PrintWindow 실제 화면 캡처를 확보했다. F: QA 실행 폴더 `gui-005bb811-11c1-4bd5-9184-74670ca9a3f4/qa-window.png`, SHA-256 `1007A5076F79A7297BCADDFD9482055C4400DDAEAD44F8ACA0C53A31B4227302`. 캡처는 온보딩 1단계다. 2단계 근거는 UI Automation 트리이며 별도 캡처는 없다. 기존 실행에는 확인된 Playwright/Electron 연결 포트가 없다.

| 범위 | 결과 |
| --- | --- |
| 온보딩 표시 및 다음 단계 진입 | PASS |
| Dock 홈·승인 주소·Explorer·메모·Workspace | NOT RUN |
| Google Calendar 위젯·소형 패널·합성 및 API | NOT RUN. 제품 OAuth 설정 없음 |
| 업데이트 카드 fixture | NOT RUN. 기존 Portable 자동 업데이트 비활성 |

정상 닫기 메시지는 QA 제품 HWND에만 전달했다. 확인 시 런처와 자식 프로세스가 남아 있었으며 강제 종료하지 않았다. 이후 RAM 0.85–1.15 GiB가 관측돼 대상 PID를 재조회했다. 같은 제품 PID의 새 HWND 3082852에서 Desktop Palette가 열렸으나 접근성 트리에는 빈 모니터 안내와 위젯 선택·편집만 표시되었다. 격리 프로필의 온보딩 완료값은 false였다. 이 상태에서 Dock 버튼을 조작하거나 제품 동작 결함을 단정할 수 없다. 다음 검증은 명시적으로 온보딩을 완료하고 Dock이 보이는 모니터에서 진행한다. 생산 프로필과 실사용 데이터는 변경하지 않았다.

제품 기준 원격 브랜치는 `codex/windows-product-qa-01`이며 감사 시작 시 로컬·원격 HEAD `655e7fb1a9aef57d2e07d5d7778f8cb41ab61eb0` 일치. 증거 원본은 F:에 보존한다.
