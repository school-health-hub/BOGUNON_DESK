# beta.19 회귀 검수 결과

최종 제품 `3bdc5cf39193b5ea5f2d33f925ed4942fe7c8152`에서 production build, 집중 검사 33파일 369/369, C01, 수다리 컴팩트 Electron Host 7/7, production desktop·Dock·Launcher·공문작업실, DESK17 fixture 및 cleanup이 성공했다. [최종 제품 검사 로그](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49184929003)

최초 통합 제품 `423fee1d`과 workflow가 추가된 `e73a88f6`은 첫 검사에서 타입 fixture 오류와 CRUD 기대 제목 불일치를 드러냈다. 온라인 편집 종료 보호와 회귀를 수정한 제품 `a52505f427adf0449ba4753152c5c468f7b1f810`에서 재검수했다. [첫 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49182462492) · [수정 후 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49182921266)

기존 모바일 최종 G 보고서의 52/52는 모바일 제품 `e84ec44d`와 당시 DESK 제품 `0e54c20e` 조합의 결과다. beta.19와 실제 모바일 제품 조합은 NOT RUN이다. 기능은 기본 비활성이다.

검수 커밋 `a942ee7831364ba3065be7e8c4f95179c0cc77f6`은 통합 검수 workflow, 공문 AI 회귀 테스트와 DESK17 Host 실행기만 수정했다. 동일 제품에서 집중 검사 33개 파일 366/366, C01 coordinator, disposable DESK17 통합 Host가 성공했다. 수다리 Host는 빌드 도구 esbuild 실행 파일 누락으로 실패했고, Desktop Host에서 창 크기 변경 기대값 980×700과 관측값 980×1024가 달랐다. [세 번째 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49183545955)

| 검수 항목 | 현재 beta.19 판정 | 증거 요건 |
| --- | --- | --- |
| 통합 build 명령 | 신규 PASS | 수정 후 production Main, preloads, Renderer 빌드 성공. 첫 실행은 테스트 fixture TS2345/TS2493/TS2769로 실패 |
| C01 coordinator | 신규 PASS | 종료 중복·timeout·취소, 새 창 예약 무효화, owner/frame·stale 응답·transport 실패, production 종료와 updater 공통 wiring |
| D01·D02·C01 실행 범위 | 신규 PASS / 부분 NOT RUN | 컴팩트 Host의 LOW writer 입력 거절 후 보존·종료 중 신규 실행 차단, 취소·만료. 후속 Host에서 두 participant 준비, 취소·닫기 응답 후 두 창 입력 유지, coordinator idle 복귀와 창 활성화까지 확인. 모든 production 업무창을 동시에 띄운 native quit 및 실제 updater 인계 실패 복원은 Windows 후속 검수 |
| 수다리·Common AI Safety | 신규 PASS | 360×456, 스크롤 0, 빠른 업무 4개, 로컬 라우팅, 7개 스킬·HOLD 2개, actual operation bridge 및 LOW context 검수 |
| DESK17 disposable 계약 Host | 신규 PASS 16 / BLOCKED 1 | 격리 Auth·RPC 및 합성 모바일 크기 계약 브라우저. [최종 결과 원본](docs/qa/beta19/3bdc5cf3/results.json) · [DESK 화면](docs/qa/beta19/3bdc5cf3/electron-task-panel.png) · [계약 브라우저 화면](docs/qa/beta19/3bdc5cf3/mobile-contract-browser.png) |
| 실제 모바일 제품과 beta.19의 종단 검증 | NOT RUN | 승인된 disposable 환경과 양쪽 제품 핀 |
| 실제 Windows 설치본 및 운영 AI·모바일 | HOLD | 후속 별도 승인 |
| production desktop·Dock·Launcher·공문작업실 | 신규 PASS | 격리 profile, 학교 설정 보류, 오늘 일정·할 일, Dock viewport 경계, 전체 업무 도구에서 공문작업실 진입 |
| 기타 업무도구 및 소식지 PNG/PDF | 통합 Host NOT RUN | 개별 Finance·Inventory·Purchase·Finder·생활기록부·소식지 저장/복원/출력은 후속 RC에서 확인 |
| local-tasks 회귀 3건 및 통합 CRUD | 수정 후 집중 검사 PASS | 첫 실행의 편집 대상 제목 불일치를 수정. 두 번째 실행의 집중 검사 전체는 33파일 365/366, 유일한 실패는 official-ai-workflow 테스트의 오류 문구 기대값 |

추가 Host 검수 `69dafee95a6560e0e6aae3be2809f41a561c9a46`에서 다중 창 입력 보호를 확장한 7개 시나리오가 성공했다. 전체 실행과 같은 시나리오의 기존 성공을 중복 합산하지 않는다. [다중 창 검수 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49185499054)

두 번째 실행에서 수다리 Host는 Electron sandbox 실행 파일 누락, Desktop Host는 Electron 설치 오류로 실패했다. DESK17 disposable stack 준비는 성공했으며 통합 Host 시나리오는 실패했다. 검수 단계를 건너뛰거나 실행 전 실패한 항목에서 실제 화면 PASS를 생성하지 않았다.

기존 PASS는 각 독립 제품의 해당 소스·환경·입력에 적용한다. 원본 화면 재사용은 해당 모듈과 공통 Main·preload·Renderer·Host의 실행 경로까지 동일함이 확인될 때 기록한다. 통합으로 달라진 경로는 신규 검수 대상이다. 실제 캡처마다 실행 SHA, Host 종류, fixture, viewport, 증거 해시를 연결한다.

Windows RC 화면 대조를 위한 Base 원본은 [기존 업무 모듈 캡처](docs/qa/beta18-stabilization-02/9d5a1c2c17908bc70f8cc072db11c5fa26c03d77/)의 Finance·Inventory·Newsletter·Official·Purchase PNG다. Finance와 Inventory의 Renderer 디렉터리는 Base부터 수정 후 Source까지 동일하며 공통 앱 경로는 달라졌다. Newsletter·공문·Purchase의 AI 경로는 통합 변경 대상이다.

Host 수정 중 `4ac080a9` 실행에서 컴팩트 시나리오 4/7과 실제 화면을 확보했다. 기본 위치·작업 영역 화면 54장과 production desktop 2장이며 58개 manifest 항목을 검증했다. Desktop 화면에는 최초 학교 설정 창이 중앙을 가린다. 이 캡처로 전체 위젯 또는 Launcher 조작 성공을 판정하지 않는다. Linux LOW 작성창에서 한글 글리프 누락이 관찰되어 Windows RC에서 글꼴과 입력 표시를 확인한다. [Host 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49184521113) · [실제 화면과 무결성 기록](docs/qa/beta19/4ac080a9/)
