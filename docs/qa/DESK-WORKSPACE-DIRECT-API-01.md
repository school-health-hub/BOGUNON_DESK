# WEB ↔ DESK 내부 직접 API 연계 최종 보고

2026-12-11 KST · **CONDITIONAL**. 브라우저 바로가기가 아닌 WEB 서버 API 및 DESK Main/내부 화면 구현·Cloud 집중 검증을 완료했다. **운영 배포·실제 Hosted 연결·Windows 실실행·양쪽 Gate 활성화는 NOT RUN**이다.

## 고정 Source / 브랜치

| 구분 | 브랜치 | 검증 Source |
|---|---|---|
| WEB 서버 | `feature/desktop-workspace-api-01` | `08818a9dbdda6878d2a738278981fa0d0e7ed530` |
| DESK Main·내부 UI | `feature/desk-workspace-direct-api-01` | `9dad8b388803c93f4656c6a329264e48ca598180` |

WEB은 사용자 지정 운영 Source `c6bbb0e529dcf8de8f90a93f62c973c261f090bf`, DESK는 기존 연결 Source `bf86b3f1d322ea928c94d9ac4659e9526209cd1f`에서 별도 작업했다. 이후 문서 커밋은 제품 Source와 구분한다. WEB main `de8c947a4786a42abcc59bab0c3ab1f2f7ff882f`은 해당 운영 Source보다 107커밋 뒤이며 변경하지 않았다. 오래된 main을 운영 코드 위에 덮어쓰지 않았다.

기존 beta.16 일반판 `76afabfd0d0b8a671cbdd27f592f27eec3d1eb40`, OAuth 심사 후보 `a0e9486e8b702abf74826e42821aadf6c91c3a54`, DESK main `b44c6c64995738af13a969352b4ccdac87af16e9` 보존. Google Cloud·기존 배포 파일·Draft·latest·업데이트 피드·운영 설정·DB·실제 계정·업무 자료는 변경하지 않았다.

## 실제 구현

- WEB: `/api/desktop/workspace/session`, `/api/desktop/workspace` 두 POST 경로, strict purpose schema·공식 Auth getUser 검증·같은 Auth UUID/session_id grant·10분 lease/12시간 hard limit·갱신·폐기·generation.
- DESK: 기존 주 계정 PKCE/DPAPI/`AccountService.withCalendarSession` 재사용. JWT는 Main에만 두고 제한된 전용 egress session으로 통신한다. Google Calendar OAuth와 별개다.
- 각 요청에서 기존 WEB private status의 실제 세션/회수 검증, 최신 학교·역할·이용기간·강사 capability 및 원래 RPC/RLS를 재사용한다. user_metadata로 권한을 만들지 않는다.
- 공동 일정·업무·인수인계·재고 및 강사 등록/교체·근무기록·정산/급여·보험료·예산은 기존 내부 화면/bridge/controller를 재사용한다. 이제 이 업무 버튼은 브라우저를 열지 않는다.
- 예정 근무 등록·계획/예산 계산·월별 기관 보험료·새 학년도 설정 패널을 내부에 연결했다. 계획 계산은 WEB의 기존 함수가 서버에서 수행하며 새 계산 엔진을 만들지 않았다.
- 자료 이전·강사 초대·구성원·관리자 인수인계·이용권한 연장은 기존 WEB 계정 관리로 연결한다. 가입/역할/MFA/임의 RPC/SQL을 Desktop 공통 요청으로 열지 않았다.
- 선택된 학교·budgetPeriodId·instructorId를 서버 조회 및 Main 파일 출력 재조회에 유지한다. 기존 출력·확정 당시 급여·도장 분리·세 위치 날인·지급명세서 무날인 계약은 유지한다. 새 Source의 실제 Windows 출력 PASS를 주장하지 않는다.
- Soft Rose Glass·Bento Workspace Shell, Dock/위젯 geometry 및 개인 저장소는 보존했다. 공동 자료를 로컬 DB/Finance/개인 일정으로 복제·자동 업로드하지 않는다.

## 보안과 실패 처리

쿠키 복사·관리자 키·브라우저 token 공유·새 공동 DB·이중 저장 없음. 기존 암호화 BFF records에는 auth identity/lease 및 쓰기 request ID/fingerprint만 저장한다. access/refresh token이나 공동 payload/결과 캐시를 추가 저장하지 않는다. refresh token은 기존 Main DPAPI 소유다.

학교/계정 전환·만료·거부·회수 시 모든 공동 화면과 늦은 응답을 무효화한다. RPC 도중 membership/capability가 바뀌어도 이전 payload를 성공 응답으로 내보내지 않는다. 쓰기 전에 durable receipt를 먼저 commit하여 다른 worker/grant에서의 중복 실행도 차단한다. 조회마다 receipt를 쌓지 않는다.

기존 컨트롤러가 내부에서 post-write 재조회 실패를 잡아 `phase:error`를 반환하는 경우도 mutation 성공으로 취급하지 않는다. OUTCOME_UNKNOWN은 DB rollback 주장이나 자동 재전송 대신 최신 조회를 요구한다. Main은 같은 불확실 payload의 새 UUID 재전송도 잠시 차단한다. 로컬/다른 저장소로 대체 저장하지 않는다.

Main lease 갱신은 기존 grant를 먼저 갱신하여 학교 context를 임의 새 grant로 바꾸지 않는다. 실제로 만료된 grant는 거부하며 기존 계정으로 새 연결 상태를 확인한다. 앱 재실행 시 DPAPI 계정 복원 후 새 grant를 받으며 grant 자체는 파일에 보관하지 않는다.

## Cloud 검증 및 정확한 범위

| 항목 | 결과 |
|---|---|
| WEB 집중 검증 | **107 PASS / 0 FAIL** |
| WEB 집중 lint·root typecheck·Next Production compile | PASS, 타입 검사 완화/삭제 없음 |
| DESK 집중 검증 | **49 PASS / 0 FAIL** |
| DESK Main/Preload/Renderer/tests 타입 검사·Production Renderer build | PASS |
| 실제 두 저장소 교차 | 고정 DESK Source의 Main 모듈을 가져와 WEB 엔진과 **실제 localhost HTTP**로 검증 |
| 서명·만료·issuer/audience/session binding·metadata 권한 위조 | 합성 서명 Auth 서버/fixture에서 PASS |
| 학교/역할/기간/capability·변경 경쟁·중복·불확실 결과 | 실제 adapter 코드 + 합성 business/권한 저장 fixture에서 PASS |
| 기존 개인 저장소·Vault·Google Calendar·Dock/위젯·lock | DESK 변경 불변 검사 PASS |
| Desktop ASAR 필수 파일·config 기본 false | STATIC PASS — 실제 ASAR/EXE 생성 아님 |
| Hosted Auth·실DB 권한·실사용 CRUD | NOT RUN |
| Windows 실행·DPAPI 복원·화면·출력·NSIS/Portable | NOT RUN — 후속 로컬 Codex |

실제 HTTP와 JWT 서명 테스트는 **진짜 Google 로그인/실제 Supabase Auth·PostgREST·SQL PASS가 아니다**. Auth와 업무 데이터는 합성 fixture이며 운영 계정·학교·자료를 만들거나 읽지 않았다. 새 SQL 기능을 만든 것이 아니므로 기존 전체 DB/Windows QA는 반복하지 않았다.

- [WEB Actions 48612329863 — PASS](https://github.com/sungandi86-max/bogunon/actions/runs/48612329863)
- [DESK Actions 48611971101 — PASS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48611971101)
- [WEB 검증 Artifact](https://github.com/sungandi86-max/bogunon/actions/runs/48612329863/artifacts/16436758170): SHA-256 `ead73556b888c1320d26b8392a0448c750a94bdf2bf2410363d4063b4d871529`, 만료 **2027-01-10 03:09:00 KST**.
- [DESK 검증 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48611971101/artifacts/16436217026): SHA-256 `4718eaff66cdb7c59758cb0557baf6074adc575f51c334ef2f176e957ee582b7`, 만료 **2027-01-10 03:06:14 KST**.

Artifact에는 합성 테스트/타입/빌드 근거만 보존했다. 실제 사용자 token·DPAPI Vault·개인정보·평문 설치 파일은 없다.

## 발견하여 수정한 문제

- WEB root strict 검사가 vendor 원본까지 들어오는 연결 문제: 기존 compiled SDK 경계를 사용하고 BFF의 기존 타입 호환성을 보존했다. root 검사 설정은 바꾸지 않았다.
- Main 기존 계정 구독 cleanup 반환 타입: 테스트 fixture만 실제 시그니처로 정정했다.
- RPC 성공 후 재조회/권한 변경·내부 컨트롤러 실패를 성공으로 오인할 가능성: 늦은 payload 차단과 OUTCOME_UNKNOWN/중복 억제를 추가했다.
- 단순 조회의 불필요한 receipt 누적: 쓰기만 durable receipt를 사용하도록 검증했다.
- Main 캐시의 lease 시간이 지나며 학교 context를 새 grant로 바꿀 가능성: 기존 grant renew 우선과 회귀 테스트를 추가했다.
- planning/academic 권한 거부 시 전체 공동 화면 정리 및 이미 연결된 주 계정의 불필요한 재로그인 안내를 정리했다.
- 패키징 filelist에 새 protocol/config를 명시했다. 실제 패키징은 미수행이다.

## 파일과 운영 인계

서버: `lib/workspace/desktop/*`, 두 Next route, proxy의 정확한 두 예외 경로, 공통 capability helper, business router의 좁은 verified-context 타입. 기존 웹 화면의 capability 판단은 동일 helper로 추출했으며 동작을 바꾸지 않았다.

DESK: `workspace-desktop-protocol`, Main client/runtime/IPC, Main 등록·한정 egress, Preload, 두 내부 화면, 기존 Instructor 확장 slot/안전한 계획 DTO, builder/build config 및 집중 tests. 개인 저장·업무 계산/출력·OAuth 보안 구현은 교체하지 않았다.

**신규 운영 SQL은 필요하지 않다.** 기존 BFF 저장소/권한과 기존 학교·학년도·보험료 함수를 그대로 사용한다. 누락이 있다면 기존 설치 계약과 READ-ONLY 메타데이터를 대조해 ChatGPT에 인계하며 임의 GRANT/RLS/설치를 하지 않는다.

운영 연결 전에 필요한 별도 단계:
1. WEB 후보의 Production 배포 승인 및 기존 설정 확인. **BOGUNON_DESKTOP_WORKSPACE_ENABLE**은 현재 미변경/기본 CLOSED다.
2. WEB 준비 후 DESK `config/workspace-desktop.json`을 승인된 후속 후보에서 활성화. 현재 source의 **enabled=false** 유지.
3. 로컬 Codex가 기존 Guardian/F: cache·격리 프로필로 Windows 빌드·GUI를 수행. C: 10GiB/F: 30GiB 미만은 해당 무거운 작업 HOLD, 패키징 RAM 4GiB 목표. 사용자는 필요한 실제 로그인/MFA·최종 육안 확인만 수행하며 PowerShell 명령을 대신 실행하지 않는다.

운영 DB/실제 학교 자료 수정, main 병합, 기존 beta.16/Draft 교체, Google OAuth 심사 변경, 공개 Release/업데이트 송출은 수행하지 않았다. **현재는 코드·클라우드 검증 완료 후보이며 일반 사용자 기능이 활성화된 상태가 아니다.**


## Cloud B 및 로컬 Codex 인계

[고정 WEB API 계약·인증 흐름·요청/응답·오류·운영 승인 경계](https://github.com/sungandi86-max/bogunon/blob/38590c5150010b4d64afe5266fa722954147e998/docs/integration/DESKTOP-WORKSPACE-API-V1.md)

이 DESK 브랜치는 기존 beta.16 출시 브랜치에 통합하지 않는다. 로컬 Codex는 검증 제품 Source `9dad8b388803c93f4656c6a329264e48ca598180`를 격리 worktree에서 사용한다. 현재 config는 false이므로 실제 API 사용 전 WEB 배포/게이트 및 DESK 후보 활성화 승인이 필요하다. 이후 Windows 실행·학교 선택·공동 CRUD·근무계획/보험료/학년도·선택된 기간/강사 출력 재조회·학교/계정 전환·종료를 영향 범위에서 확인한다. 실제 로그인/MFA만 사용자가 직접 수행한다. 운영 자료 대신 승인된 QA 학교/계정을 사용하며, 없으면 실제 Hosted 쓰기는 NOT RUN으로 유지한다.

[검증 메타데이터](evidence/workspace-direct-api/RESULT.json)
