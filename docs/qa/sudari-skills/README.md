# SUDARI-SKILL-02/03 — 내장 업무 MVP-A 완료 보고서

최종 판정: **PASS — 승인된 독립 MVP-A 구현·집중 검증 범위**. 통합·출시 승인을 의미하지 않는다. 변경하지 않은 기존 selector 검사 1개는 승인 기준에서도 실패하며 아래에 별도 기록했다. Windows 제품 실행·전체 앱 QA·실계정·패키징은 NOT RUN이다.

작성일: 2026-12-13, Asia/Seoul.

## 1. 기준·브랜치·checkpoint

- 저장소: `school-health-hub/BOGUNON_DESK`
- 승인 기준: `76d0b940979430c2a4a1c8cae5f1956cf6388adb`
- 기존 beta.18 후보 제품 Source: `954eb97338592e19b6d301166fe7d3fb05a1fe5c`
- 독립 브랜치: `feature/sudari-skill-engine`
- SKILL-02 checkpoint: `152aab93b4744160f371a4005fb02e42224f71f3`
- SKILL-03 제품 변경 Source: **`07c314242e7486ee574959b812e942b37d22fa2c`**
- 이후 증거 정리 커밋은 보고서·화면·검증 JSON 및 QA reporter 출력 경로 수정이다. 제품 Source와 최종 증거 HEAD를 구분한다. 최종 로컬·원격 HEAD와 clean 상태는 전달 ZIP의 `FINAL-STATUS.json` 및 채팅 완료 메시지에 기록한다. 보고서 자체의 커밋 SHA를 자기 참조로 고정하지 않는다.

착수 시 로컬은 `work/b44c6c64995738af13a969352b4ccdac87af16e9`, 변경 없음이었다. 원격 통합 브랜치는 `bc44e8af0ca3906192b75473b8114e945d69a29d`로 승인 기준보다 이동해 있었으나 이를 개발 기준으로 채택하지 않았다. 승인 SHA를 fetch하고 후보 제품 Source의 ancestry를 확인했다. 그 사이 변경은 QA workflow/Host·검증 script·증거·문서 영역이었다. 독립 브랜치가 로컬·원격에 없음을 확인한 뒤 승인 SHA에서 생성했다. 기존 checkout의 미보존 작업은 없었다. reset/force push/merge/rebase/cherry-pick을 사용하지 않았다.

## 2. SKILL-02 구현

고정 내장 Registry, typed Manifest, Main Permission Gate, Execution Manager, Built-in Adapter, Result Validator, 최소 실행 기록과 제한된 IPC를 구현했다.

- 외부 manifest·코드·플러그인을 받는 경로가 없다. 임의 명령·shell·프로그램 실행 경로가 없다.
- 활성화는 실행 허가와 별개다. Main이 매 요청 sender/mainFrame/URL·인자 개수·스킬 ID·입력·활성 상태·앱 가용 상태를 검사한다.
- prepare grant는 owner에 묶이고 60초 만료·일회 소비한다. 다른 owner·재사용·중복 실행을 거부한다.
- 등록 초안은 Main의 기존 Rose 확인창 승인을 거친다. review 포트가 없으면 거부한다. 승인 지연도 60초 제한을 다시 검사한다.
- 읽기는 호출별 5초 제한. 취소/비활성화/owner 파괴·이동·renderer 종료 시 결과를 폐기한다. 신규 상주 타이머나 polling은 없다.
- 등록창 handoff는 10분 제한, 저장 전 Main check로 유효성을 재확인한다. 저장·취소·실패 결과를 구분하며 저장 성공은 기존 저장소의 새 task ID 존재로 확인한다.
- 저장 실패는 기존 등록창의 같은 task ID로 재시도할 수 있다. history에는 실패 시도와 최종 성공/취소가 별도 남을 수 있다.
- 종료/업데이트 준비 중 신규 실행을 거부하고 기존 quit의 stop/flush에 연결한다.

실행 기록은 설정 영역 `poc-settings/sudari-skills/skills.json` 하나에 enabled 상태와 최근 50개 최소 기록만 저장한다. 기록 필드는 skillId, startedAt, status, durationMs, 안전한 code다. 업무 제목·학생정보·원문·전체 파일 경로·자격증명·grant·raw error는 저장하지 않는다. 이 파일은 업무 DB나 일정·완료 상태 저장소가 아니다.

## 3. SKILL-03 구현 Registry

| ID / 버전 | 상태 | 권한·동작 |
|---|---|---|
| `sudari.today` / 1.0.0 | 내장·사용 가능·개별 비활성화 가능 | `workspace.read`; 기존 LocalTaskStore/LocalEventStore를 읽어 기존 projection으로 표시 |
| `sudari.task-draft` / 1.0.0 | 내장·사용 가능·개별 비활성화 가능 | `task-draft.open`; Main 확인 후 제목/날짜를 기존 LocalTaskComposer에 전달 |
| `sudari.ieumoffice` / 1.0.0 | 외부 도구·검증 대기·비활성 고정 | `none`; 설치/다운로드/실행/활성 버튼 없음, Main에서도 거부 |

모든 스킬은 AI 필요 여부 false다. 이음오피스는 외부 도구가 필요한 미래 후보지만 이번에는 어떤 외부 도구도 실행하지 않는다.

조회는 `localTaskWorkspace`, `withLocalEvents`, 기존 today/D-Day/notification adapter를 재사용한다. 한국 날짜는 SUDARI의 `koreaTime`을 사용해 기존 device-date projection의 기준 날짜로 전달한다. 완료 업무를 제외하고 task ID로 중복 제거하며 task-derived Calendar 복사본을 독립 일정으로 다시 세지 않는다. 오늘 수행·명시 마감·긴급·기한 초과 지표는 서로 겹칠 수 있지만 목록의 각 업무는 한 번만 표시한다.

**조회 범위:** 이 PC의 Task·Calendar. Google/BOGUNON 실서버 조회는 추가하지 않았다. 화면에서 연결된 온라인 일정은 기존 통합 캘린더로 안내한다. 외부 전송 0을 유지하면서 원격 데이터 전체를 조회했다고 주장하지 않는다.

등록은 `LocalTaskComposer → LocalWorkspaceProvider.commit → 기존 Task IPC → LocalTaskStore.save`다. 기존 업무 저장·revision·완료·Calendar 데이터 계약은 바꾸지 않았다. Composer에 선택형 beforeSave/onSaveError와 저장 task ID callback만 추가했다. 일반 호출자는 beforeSave가 없으므로 종전 실행 순서를 유지한다. 스킬은 직접 업무를 쓰거나 별도 업무 사본을 저장하지 않는다. 기존 저장 IPC가 시작된 뒤에는 기존 엔진의 revision/원자적 저장 규칙을 따른다.

## 4. UI와 기존 디자인

기존 SurfaceSettings의 ‘수다리 스킬’ 카테고리로 연결했다. 목록에는 아이콘·설명·내장/외부·활성화·검증 대기·AI 여부·권한·최근 실행 결과를 표시한다. 기존 Rose dialog·버튼·입력·확인창 스타일과 scoped skill 카드 CSS를 사용했다. 전역 CSS를 변경하지 않았다.

수다리 클릭 메뉴에 ‘오늘의 업무 조회’, ‘업무 등록 도움’을 추가했으며 기존 메뉴를 유지했다. 기존 PNG 9종·크기·위치·이동·숨김·알림 중지·규칙 기반 알림은 변경하지 않았다. 스킬의 업무 제목은 사용자가 연 조회/등록 화면에만 표시하고 바탕화면 알림 말풍선에는 전달하지 않는다.

초기 Host에서 확인한 비동기 토글의 순간 복귀 현상은 낙관적 표시·저장 중 잠금·실패 시 되돌리기로 수정했다. 900×680 및 1280×800에서 가로 넘침 0을 자동 확인하고 대표 화면을 직접 열어 읽기·버튼 겹침·모달 크기·메뉴 경계를 검토했다. 긴 목록과 수다리 메뉴는 기존 세로 스크롤을 사용한다.

[실제 화면 갤러리](gallery.html): 20장. 설정 목록·비활성화·이음 검증 대기·오늘 업무·기존 등록창·등록 성공·저장 실패·실행 오류·기존 목록·수다리 메뉴를 각각 두 크기로 제공한다. 실제 Electron page screenshot이며 목업/생성 이미지가 아니다.

## 5. 검증 결과

| 검증 | 결과 | 범위 |
|---|---|---|
| SKILL-02/03 집중 및 기존 회귀 | **47/47 PASS** | 새 엔진·today + 기존 SUDARI/배치·Task store·Calendar·Composer·Palette preload/lifecycle |
| Main 타입 검사 | **PASS** | `tsc -p electron-p0/tsconfig.json` |
| Renderer 타입 검사 | **PASS** | `tsc -p electron-p0/tsconfig.renderer.json --noEmit` |
| 테스트 타입 검사 | **PASS** | `tsc -p electron-p0/tsconfig.tests.json --noEmit` |
| 실제 Electron Host | **3/3 PASS** | SKILL-02 권한 검사 1개, SKILL-03 전체 흐름 2개 viewport |
| 기존 selector 검사 | **기준에서도 1 FAIL / 2 PASS** | 아래 baseline 결함. 신규 구현 PASS에 합산하지 않음 |
| 실제 Windows 제품 실행·OS DPI·전체 Dock/Tray | **NOT RUN** | 이번 Cloud Host 검수와 구분 |
| 실계정·실서버·AI 실제 호출 | **NOT RUN** | 승인 범위 밖 |
| Windows 패키징·Release·운영 업데이트 | **NOT RUN** | 금지 범위 |

SKILL-02 검사: Registry 고정/immutable, 입력 및 저장 schema, unknown/disabled/unavailable 스킬 거부, 무권한 sender, owner-bound grant·60초 만료·재사용·동시 prepare 거부, 취소 후 지연 결과 폐기, 종료 차단, 민감정보 없는 history, Main 승인 누락/만료 거부.

SKILL-03 검사: 기존 Task/Calendar 조회, 한국 자정 전후, 완료 제외, task/event 중복 제거, 기존 Composer 초안, 승인 전/취소 후 저장소 무변경, 실제 저장과 목록 반영, double submit 중복 방지, 저장 실패 보존·동일 양식 재시도, 실제 revision 충돌과 기존 데이터 보존, 이음 검증 대기, 설정 상태·수다리 메뉴 유지.

### 실제 Electron Host의 의미와 한계

Electron 45.2.1의 실제 BrowserWindow·Main factory·sandboxed/context-isolated production preload를 사용했다. SUDARI 바인딩은 승인 QA Host의 방식대로 실제 Palette preload에서 정확히 추출해 조합했다. Renderer IPC mock나 Chromium-only 화면을 Electron 통합 PASS로 취급하지 않았다.

새 Host는 기존 Windows 전용 Host의 격리·실제 factory 재사용 패턴을 Cloud Linux에 맞춘 최소 진입점이다. 운영 Main 엔트리는 실행하지 않는다. Task/Event의 실제 파일 저장 factory와 기존 React provider/Composer를 사용한다. Main 승인 응답과 I/O 실패는 **합성 fixture**로 주입했다. **제품 Main의 실제 native Rose 승인창 UI 자체는 NOT RUN**이다. 전체 운영 앱·실계정·업데이트 성공을 증명하지 않는다.

CUA 도구 초기화는 sandbox 오류로 사용하지 못했다. 정책 우회나 sandbox 비활성화 없이, 승인된 프로젝트 Playwright Electron runner로 검수했다. Electron의 sandbox/contextIsolation은 true, nodeIntegration은 false였다. 화면은 실제 실행 캡처를 별도 이미지로 열어 검토했다.

### 기존 baseline 결함

`electron-p0/tests/local-tasks-selectors.test.ts` 첫 검사는 완료 업무의 weekSchedule 제목에 `완료 · ` 접두사를 기대하지만 현재 기존 projection은 접두사 없는 제목을 반환한다. 승인 SHA의 해당 테스트·selector·workspace adapter·dateSource만 별도 경로에 `git archive`로 복원하여 **동일한 1 FAIL / 2 PASS**를 재현했다. 해당 제품 엔진과 테스트는 이번에 수정하지 않았다. 신규 Today 검사에서는 제목 장식이 아니라 완료 제외·한국 날짜·중복·집계 의미를 검증했다. 통합 설계방에서 별도 기준 정합성 수정을 권고한다.

## 6. 0 조건의 근거

- **AI 호출 0:** 신규 엔진/adapter에 AI provider·인증·fetch 포트가 없다. actual Host의 global fetch 및 Electron request 차단 계수는 0이다. 기존 Provider/Vault 소스는 승인 기준과 동일하다.
- **외부 도구 실행 0:** 신규 모듈에 spawn/exec/shell 포트가 없고 Ieum은 Main에서 unavailable이다. Host가 child_process spawn/exec/fork 계열을 차단·집계했으며 호출 0이다. 검수용 Electron·Vite·TypeScript 실행은 제품 스킬의 외부 도구 실행과 구분한다.
- **신규 업무 DB/일정 엔진 0:** 기존 Task/Event store와 providers/projections를 사용한다. 신규 영속 파일은 설정·최소 실행 기록뿐이다. task ID는 저장 결과 확인에만 사용하며 history에는 남기지 않는다.
- **별도 상주 프로세스 0:** 스킬은 앱 내부 객체다. 별도 서비스/worker·외부 프로세스를 만들지 않는다. Host의 Browser/GPU/Utility/Tab은 Electron 자체 프로세스이며 스킬용 프로세스가 아니다.
- **추가 polling 0:** 신규 모듈에 interval·주기 네트워크 작업이 없다. 읽기 timeout용 실행 시점의 일회성 timer만 생성 후 정리한다. 기존 WidgetSession timer를 복제하지 않는다.
- **인증/외부 전송 변경 0:** AI/Google/BOGUNON 인증 설정·workflow·업데이트 키/피드·패키징/버전 파일은 변경하지 않았다.

Host 계수는 애플리케이션 경로의 관찰값이다. OS 전체 패킷 캡처·모든 가능한 네트워크 API의 OS 강제 격리 검증까지 수행했다는 뜻은 아니다. 신규 코드의 정적 경계와 실제 해당 흐름의 0 계수를 함께 근거로 한다.

## 7. 자원·개발 환경

Cloud `/workspace/BOGUNON_DESK`에서 구현했다. AGENTS.md·Guardian V3를 읽었고 Windows 로컬 개발로 전환하지 않았다. 시작 가용 RAM 약16GiB, 디스크 약30GiB; 도구 준비 후 가용 RAM 약15GiB, 디스크 약29GiB였다. full build/전체 패키징/Rust native 빌드를 수행하지 않았다.

루트 npm 설치는 기존 SheetJS URL 403으로 중단됐다. package/lockfile을 변경하거나 비공식 SheetJS로 대체하지 않았다. 필요한 개발 의존성을 `/workspace/skill-tools`에 별도 준비하고 기존 `node_modules`에 누락 의존성만 연결했다. Electron 런타임은 공식 GitHub 배포본 SHA256 `616efc1ae4784af1a4f3f0e8774e73e7030e7bd1708da9d09bcf543dfa499beb`를 npm 패키지의 공식 checksum 목록과 대조한 뒤 사용했다. 이는 QA 도구 준비이며 이음오피스 설치가 아니다.

생성물: QA runtime/renderer 약17MiB, 별도 개발 도구·의존성 약839MiB, 실제 이미지/증거 약1.4MiB 수준(최종 파일 크기는 ZIP/manifest 참조). 기존 cache·소스·QA 증거·설치본을 삭제하지 않았다. 이번에 생성된 Host report만 최종 증거 디렉터리로 이동 보존했다.

Host `app.getAppMetrics()`의 CPU·workingSet·peakWorkingSet snapshot을 각 HOST JSON에 보존했다. 이것은 전체 synthetic Host와 기존 UI를 포함한 수치다. 스킬 미사용/사용 사이 순수 증분·제품 최저 사양·Windows peak 수치로 해석하지 않는다. 장시간 성능 benchmark·OS 네트워크 bytes·Windows 디스크 영향은 NOT RUN이다. 테스트 Host들은 검수 후 종료했다.

## 8. 변경 파일·공통 영향

[전체 변경 파일 목록](CHANGED-FILES.txt), [소스 hash 목록](SOURCE-MANIFEST.json), [보호 경로 확인](PROTECTED.json)을 제공한다.

공통 변경은 Main 등록/stop/flush(약12줄 추가), 두 preload의 고정 typed methods(각12줄), bridge 선언, 설정 카테고리, 수다리 메뉴 2개와 dialog 진입점, Composer의 선택형 callbacks/beforeSave다. 공통 CSS 전면 수정이나 업무 엔진 변경은 없다.

충돌 가능성이 높은 파일은 `main/main.mts`, `preload/preload.cts`, `preload/palette-preload.cts`, `renderer/SurfaceSettings.tsx`, `renderer/palette/sudari/Sudari.tsx`, `renderer/local-tasks/LocalTaskComposer.tsx`, `renderer/bridge.d.ts`다. 후속 통합 시 해당 등록/종료/메뉴/선택형 callback 구간만 의미 단위로 대조해야 한다.

## 9. 기존 beta.18 보호

통합 브랜치·main을 checkout/commit/push 대상으로 사용하지 않았다. 다음 경로는 승인 기준과 동일함을 diff로 확인했다: Task/Event store, LocalWorkspaceProvider, 기존 selector/rules, SUDARI PNG 자산, workspace-data, 소식지 엔진/승인 자산, AI Provider/Vault/ChatGPT 서비스, 버전/패키징 설정, Calendar release flag, 기존 workflow. 상세 범위는 PROTECTED.json에 있다.

보호 판정은 소스 동일성·관련 집중 회귀의 범위다. Windows의 실제 Dock/Tray·Desktop Surface·네이티브 종료/업데이트·실제 Google/BOGUNON 계정 회귀가 새로 PASS됐다고 주장하지 않는다.

## 10. 후속 통합 제안과 남은 범위

- 독립 브랜치는 beta.19 이후 통합 후보로만 보존한다. 버전은 전체 통합 설계방에서 확정한다.
- 통합 시 최신 beta.18/main과 승인 기준 차이를 다시 대조하고 공통 파일 소유권을 조정한다. 승인 없이 merge하지 않는다.
- Windows 실제 Main/native 확인창, 닫기/업데이트 준비, 운영 계정 없는 설치형 환경의 IPC/surface를 후속 QA로 확인한다. 패키징은 별도 승인 후 수행한다.
- 기존 selector 제목 접두사 검사 불일치는 별도 결함으로 정리한다. 이번 기능 때문에 기존 엔진을 변경하지 않는다.
- 이음오피스/CLI/HWPX/PDF/MCP/AI 대화/메일/사이니지/외부 스크립트/마켓은 HOLD를 유지한다.
- 외부 도구가 생기는 후속 단계에서는 이 엔진의 in-process 취소를 OS 프로세스 격리로 오인하지 말고 별도 검증된 실행 관리자를 설계한다.

## 재현 명령과 증거

```sh
# 프로젝트 의존성이 준비된 Cloud 환경에서, repository root 기준
node scripts/qa/sudari-skills/build.mjs
npx tsc -p electron-p0/tsconfig.renderer.json --noEmit
npx tsc -p electron-p0/tsconfig.tests.json --noEmit
# 사용 가능한 Cloud DISPLAY/XAUTHORITY를 정상 상속. sandbox 우회 옵션 사용 금지.
npx playwright test -c scripts/qa/sudari-skills/playwright.config.mjs
```

Host는 `/workspace/scratch/sudari-skills-qa/<고유ID>` 아래 합성 사용자 데이터만 허용하며 운영 계정을 사용하지 않는다. 테스트는 production Main 엔트리나 native CLI를 실행하지 않는다. `build.mjs`는 Main TypeScript emit과 한정된 Host bundle/Renderer build만 수행하고 Windows 패키징은 수행하지 않는다.

- [검증 요약](TEST-SUMMARY.json)
- [실제 Host Playwright 결과](HOST-RESULTS.json)
- [SKILL-02 Host 권한·자원 증거](SKILL-02-HOST.json)
- [SKILL-03 900×680 증거](SKILL-03-HOST-900x680.json)
- [SKILL-03 1280×800 증거](SKILL-03-HOST-1280x800.json)
- [47개 집중 검사 결과 요약](UNIT-SUMMARY.json)
- [승인 기준 결함 재현](BASELINE-DEFECT.json)
- [실제 화면 갤러리](gallery.html)
