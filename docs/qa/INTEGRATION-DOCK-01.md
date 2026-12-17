# INTEGRATION-DOCK-01

판정 **CONDITIONAL**. 소스 경로 및 정적 회귀 검사 확인. Windows GUI와 TypeScript 전체 검사 NOT RUN.

기준 `8f7d92ed42539590f84abcf8d1a92ca0c935b446`. GC-09 제품 원본 `efc3c983ab09e5fe565c5f49b79b5344bf9006ab`. 작업 브랜치 `codex/integration-dock-01`. 게시된 브랜치의 HEAD를 업데이트 카드 작업 기준으로 사용한다.

| 동작 | 복원 범위 및 근거 |
| --- | --- |
| 홈 | beta.16의 일반 Workspace fallback을 Palette 내부 홈으로 변경. 달력 원고 이탈 가드를 통과한 경우 달력·도구·메모 패널을 닫는다. 배치와 위젯 소유권 저장을 호출하지 않는다. |
| BOGUNON | Main에서 기존 Tauri 소스의 공식 BOGUNON 웹 origin을 기본 브라우저로 요청한다. Tauri는 별도 설정 URL을 지원하므로 실제 기존 사용자 목적지와의 일치는 Windows 확인 대상이다. |
| 업무 폴더 | 기존 업무 폴더 저장소의 첫 등록 항목을 사용한다. 여러 항목인 경우 저장된 정렬 순서가 우선순위다. 기존 로컬 폴더 검증을 재사용한 뒤 sender를 재확인하고 Explorer에 전달한다. 등록 없음과 열기 실패는 구분해 안내한다. |
| 빠른 메모 | 기존 QuickMemoSurface와 MemoWidget을 같은 Palette 메모 provider 안에서 열어 초안과 기존 저장 계약을 공유한다. 패널 열기 자체는 Workspace를 호출하지 않는다. |
| 업무 도구 / 설정 / 전체 일정 | 기존 도구 패널, 설정 handoff, 도구 패널의 전체 일정 진입과 GC-09 날짜별 소형 패널 유지. |
| AI 도구 | 이 기준의 Dock 등록 목록에 독립 AI 액션 ID가 없다. 설정의 기존 AI 연결과 작업실별 AI 도구는 유지했다. 독립 Dock 진입은 미구현이다. |
| 미등록 액션 | Palette 안내를 표시한다. 명시적인 Workspace 진입과 기존 비-Dock 연결은 보존한다. |

변경은 Palette renderer, Palette IPC protocol/preload, sender를 검사하는 Main controller, Main의 브라우저 및 Explorer 어댑터, 정적 회귀 검사에 한정했다. GC-09 Google 엔진과 위젯, Dock 레지스트리와 설정, updater, Windows 수명주기 코드 범위는 변경하지 않았다.

정적 회귀 검사 `node --test scripts/electron-p0/palette-dock.test.mjs`는 기존 소스에서 홈 분기 부재로 실패하고 변경 후 통과했다. 이 검사는 버튼의 실제 실행을 증명하지 않는다. Guardian 사전 점검은 RAM 0.14 GiB, C: 11.70 GiB, F: 115.10 GiB로 UnitTest HOLD를 기록했다. 가벼운 소스 검사 결과만 사용했다. TypeScript, 격리 Windows GUI, 폴더 실제 열기, 메모 입력·저장, 포커스 복귀, 달력 패널과 Dock 동시 조작은 NOT RUN이다. 기존 보호 빌드 경로에 변경을 추가하지 않았다.

다음 작업은 이 브랜치에서 업데이트 카드 변경을 독립적으로 진행한다. 최종 Windows 후보에서 위 표의 실행 동작과 포커스, 여러 폴더의 순서·누락, GC-09 위젯을 확인한다. 배포는 HOLD다.
