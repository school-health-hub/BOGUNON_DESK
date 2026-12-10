# SCHOOL WORKSPACE — WEB 운영 연계

2026-12-11 KST · **PARTIAL**. 목적별 WEB 운영 화면 연결 구현·Cloud 집중 검증 완료. **DESK 내부 공동 업무 UI의 직접 Hosted API 연결 및 자동 계정 공유는 미구현**이다. 브라우저 열기를 실제 로그인·저장·동기화 PASS로 기록하지 않는다.

## 기준과 보존

- WEB: `sungandi86-max/bogunon` · `c6bbb0e529dcf8de8f90a93f62c973c261f090bf`를 연결된 GitHub에서 읽기 전용 확인했다. 운영 주소는 사용자 지정 `https://app.bogunon.com`.
- DESK 통합 ref `integration/desk15-desk16-workspace-production`의 원격 HEAD는 `46c15ae92d54fc7c32ae2d1b2b740dcd109aa125`로 유지.
- 새 브랜치: `feature/desk-workspace-web-production-link`.
- 출발점: 이전 Windows 수정 검증 제품 `2264a8d9f1c429d3fe4c8d6cce1de0f4a29427ce`. 원본 46c15ae의 타입 narrowing·집행액 표시 수정 2건을 포함하며, 기존 QA 지원 이력도 조상으로 포함한다. beta.16 출시 브랜치를 덮어쓰거나 전체 병합하지 않았다.
- **이번 검증 제품 Source: `bf86b3f1d322ea928c94d9ac4659e9526209cd1f`**. 이후 보고서 커밋은 제품 Source와 구분한다.
- 일반판 `release/beta16-general-no-google` = `76afabfd0d0b8a671cbdd27f592f27eec3d1eb40` 보존. main·Draft·latest·업데이트 피드·OAuth 심사 후보·Google Cloud·운영 WEB ref/설정·DB는 변경하지 않았다.

## 소스 비교와 재사용 판단

| 영역 | 기존 DESK | 검토한 WEB 운영 소스 | 이번 적용 |
|---|---|---|---|
| 인증 | Main H1 세션/DPAPI 및 직접 purpose RPC | 브라우저 세션 쿠키, CSRF, 서버 소유 암호화 세션 및 Supabase 사용자 검증 | 기존 기본 브라우저의 WEB 인증 그대로 사용. 토큰·쿠키를 DESK로 가져오지 않음 |
| 학교·역할·이용기간 | 기존 SchoolClientStore 및 선택 학교 context | 서버 멤버십/이용권한·강사 capability, 만료/정지·세션 검사 | WEB이 최종 판단. DESK에서 role/학교 UUID를 전달하거나 권한 추정하지 않음 |
| 공유 일정·업무·인수인계·재고 | 기존 native ProductWorkspace/bridge | 동일 계열 SDK 화면과 현행 WEB BFF | 검증된 WEB view로 목적별 이동, 새 DB/이중 저장/폴링 없음 |
| 강사 | 기존 v2 예산기간·원장 및 Native 출력 | 기존 기능에 근무계획/조건·학년도·초대/자료 이전 등 추가 서버 기능 | `view=instructor`를 재사용, 계산·보험료·예산·학년도 구현 복제 없음 |
| 학교/계정 운영 | 기존 학교 UI의 가입/역할/MFA 경로 | account 공통 layout 및 서버 기능별 게이트 | `/account`로 연결. 구성원·초대·관리자 인수인계 기능을 DESK에 중복 구현하지 않음 |
| 설치 계약 | 역사적 SCHOOL54 + Instructor 별도2 및 v2 후보 | WEB 운영 기록은 core52 + v2 6 = 58 공개 purpose RPC; 계정/학년도용 별도 서버 명령 포함 | 같은 SQL/RPC 집합이라고 가정하지 않음. 설치·GRANT·RLS·기존 함수 변경 없음 |

WEB의 운영 활성화 문서는 역사적 증거다. 이 작업에서 운영 배포 내용·현재 플래그·사용자별 기능 활성화·실제 서버 데이터를 확인했다는 의미가 아니다. `app.bogunon.com`의 실제 로그인/CSRF/리다이렉트 작동은 후속 실제 계정 검증이 필요하다.

WEB `/api/workspace`는 검토한 소스에서 쿠키/CSRF 세션 경로이며, DESK 개인 계정 토큰을 그대로 받는 Desktop 세션 교환 계약이 확인되지 않았다. 일부 학년도·초대 기능은 WEB의 서버 전용 명령이다. **기존 H1 직접 RPC를 켜서 현행 WEB 권한·이용기간 검증을 대신하거나 우회하지 않았다.**

## 구현 범위와 실제 동작

DESK의 기존 우리 보건실 메뉴는 유지하고 Soft Rose Glass·Bento 카드로 운영 연결 화면을 제공한다.

| DESK 선택 | 고정 WEB 목적지 |
|---|---|
| 우리 보건실 | `/workspace` |
| 공유 일정 | `/workspace?view=events` |
| 공동 업무 | `/workspace?view=tasks` |
| 인수인계 | `/workspace?view=notes` |
| 공동 물품관리 | `/workspace?view=inventory` |
| 보건지원강사 관리 | `/workspace?view=instructor` |
| 학교 및 계정 관리 | `/account` |

근무계획·급여·보험료·예산·새 학년도 설정은 실제 WEB 강사 화면에서 이어서 이용한다. 존재하지 않는 세부 URL이나 기능별 성공 상태를 만들지 않았다. 기존 자료 이전·신규 강사 초대·구성원·관리자 인수인계도 WEB에서 서버가 허용한 기능만 제공된다. 닫힌 기능을 DESK가 개방하지 않는다.

보안 및 상태 표시:

- Main은 목적 enum만 받고 고정 HTTPS origin/path를 구성한다. 임의 URL·school/user ID·토큰 입력 없음.
- sender + 최상위 frame + 현재 local URL 검사, 추가 인자/URL/prototype key 거부, 중복 열기·실패·dispose 이후 늦은 결과 방어.
- 브라우저 열기 요청 성공과 인증/권한/저장 성공을 분리한다. status에 connected·사용자 UUID·role·토큰을 노출하지 않는다.
- 일반 실행에서 기존 `workspace-production.json`으로 legacy 직접 RPC factory를 활성화하는 배선을 제거했다. 기존 명시적 isolated QA gate와 합성 화면은 그대로 보존했다.
- WEB을 Electron privileged window/iframe에 넣지 않는다. 브라우저에 Node·Preload·로컬 IPC 권한을 제공하지 않는다.
- DESK 계정과 기본 브라우저 계정이 다를 수 있음을 화면에 명시했다. **같은 계정 자동 로그인/SSO나 DESK 로그아웃 시 WEB 동시 로그아웃은 구현하지 않았다.** 동일한 BOGUNON 계정으로 WEB에 로그인했는지 사용자가 확인해야 한다. 학교 전환·세션 회수·WEB 로그아웃 후 데이터 처리는 기존 WEB이 담당한다.
- 개인 일정·메모·Inventory·Finance·위젯은 기존 저장소 유지. 공동 데이터 자동 업로드·로컬 복사·백업 없는 이전 없음.

**이 결과는 실제 WEB 기능을 여는 연결이다. DESK 내부에서 공동 CRUD를 수행하는 native 연동 완료로 해석하면 안 된다.** native 경로를 확장하려면 현행 WEB BFF가 지원하는 Desktop 인증/세션 계약을 먼저 확정하고 WEB의 entitlement·capability·학년도/초대 서버 검증을 보존해야 한다. 이번에 별도 인증 체계/임의 API를 만들거나 운영 서버를 수정하지 않았다.

## 변경 파일

제품:

- `electron-p0/workspace-web-protocol.ts`: 고정 목적지/결과 계약.
- `electron-p0/main/workspace-web.ts`: 목적별 브라우저 연결 IPC·호출자 검증·정리.
- `electron-p0/main/main.mts`: 등록/수명주기, legacy production 직접 RPC 배선 비활성.
- `electron-p0/preload/preload.cts`: 목적별 status/open만 노출.
- `electron-p0/renderer/WorkspaceProductHost.tsx`: 일반 실행 WEB 연결 / 명시적 QA 기존 화면 분리.
- `electron-p0/renderer/WorkspaceWebHost.tsx`, `workspace-web.css`: 기존 디자인과 호환되는 카드·개인 자료 안내·오류/재시도.

집중 검증: `electron-p0/tests/workspace-web{,-ui}.test.ts{x}`, `scripts/qa/workspace-web-contract.mjs`, `.github/workflows/desk-workspace-web-link.yml`.

[WEB 소스 검토 기록](evidence/workspace-web-link/WEB-SOURCE-CONTRACT.json)은 파일 경로·Git blob SHA·계약 사실만 담는다. **비공개 WEB 소스 본문이나 서버 비밀정보를 공개 DESK 저장소에 복제하지 않았다.** CI는 이 검토 기록 및 DESK 불변조건을 검사하며, private WEB을 다시 checkout하거나 운영 서버를 호출하지 않는다.

## Cloud 집중 검증

[Actions 48600517033 — PASS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48600517033) · Ubuntu 24.04 · Node 24.

| 범위 | 결과 |
|---|---|
| 원본 lock 의존성 설치 / diff 검사 / clean checkout | PASS |
| 목적 URL·악성 입력·sender/frame·중복·실패·dispose 테스트 | PASS |
| 카드 진입·계정 안내·실패 재시도·legacy production 제외·QA 유지 | PASS |
| 집중 테스트 합계 | **20 PASS / 0 FAIL**, 2파일, UNIT/UI-MOCK |
| Electron Main·Renderer·테스트 타입 검사 | PASS |
| Production Renderer build | PASS |
| 개인 저장소·계정 Vault·Google Calendar 심사 코드·Dock/위젯·설치 SQL·lock 불변 검사 | PASS |
| Windows 전체 Electron 실행/패키징/GUI | NOT RUN — 이번 사용자 지시에 따라 후속 로컬 Codex |
| 운영 WEB 인증·학교/역할·기한·공동 저장 | NOT RUN |
| DESK 내부 native Hosted adapter / 자동 계정 공유 | 미구현 — 서버 인증 계약 확인 필요 |

루트에는 별도 lint 스크립트가 없다. 존재하지 않는 명령을 PASS로 표시하지 않았다. 기존 전체 DB·Windows QA를 반복하지 않았다. 이전 Source의 PASS는 해당 Source의 역사적 근거로만 유지한다.

[집중 검증 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48600517033/artifacts/16431182507)
· SHA-256 `5c3277c282c5303883402f3190b1e007ca9c68082d5880b6b63b989661e930dd`
· 만료 **2027-01-10 02:04:41 KST**. 테스트 JSON·계약 검사·Renderer 경계 자료만 포함하며 실행 EXE/토큰/브라우저 프로필은 없다.
[지속 보존 결과](evidence/workspace-web-link/RESULT.json).

## 후속 로컬 Codex 작업 지시 — Windows만

사용자에게 PowerShell 명령 실행을 요구하지 않는다. 로컬 Codex가 기존 Storage Guardian과 승인된 F: worktree/cache를 사용한다.

1. 위 검증 제품 Source를 별도 worktree에서 확인하고 기존 출시 후보·QA 프로필·원격 미커밋 작업을 보존한다. 기존 Guardian으로 C:/F: 및 RAM·응답성을 확인한다. C: 10GiB/F: 30GiB 미만이면 해당 무거운 작업 HOLD, 패키징은 RAM 4GiB 이상을 목표로 한다. 기존 캐시/출시 증거 삭제 금지.
2. 기존 locked SheetJS/빌드 경로로 Windows Electron 빌드하고 격리 합성 프로필에서 우리 보건실의 각 목적 버튼을 확인한다. 1280×800·900×680에서 카드/버튼·스크롤·뒤로가기, 중복 클릭·브라우저 시작 실패, 정상 종료·잔여 프로세스를 검사한다. 기존 개인 일정/메모/Inventory/Finance/위젯은 합성 데이터로 독립성만 확인한다. 이번 단계에서 제품 Source가 바뀌면 집중 테스트를 새 Source로 수행한다.
3. 운영 계정 대신 승인된 QA 계정/학교를 사용할 수 있을 때만 사용자가 직접 브라우저 로그인한다. WEB 상단의 계정·학교가 의도한 대상인지 확인하고 역할/이용기한/권한 회수/로그아웃 동작을 실제 근거로 구분한다. 승인 없는 운영 CRUD는 하지 않는다. 계정이 없으면 로그인 화면·고정 경로 열기까지만 검증하고 실서버 기능은 NOT RUN으로 유지한다. DESK 종료/로그아웃이 브라우저 세션을 종료한다고 주장하지 않는다.

main·정식 integration·공개 배포·기존 설치본 교체·운영 SQL·일반 Gate 활성화는 수행하지 않는다. 이번 브랜치는 검토·후속 Windows QA용이며 beta.16 일반판과 별도다.
