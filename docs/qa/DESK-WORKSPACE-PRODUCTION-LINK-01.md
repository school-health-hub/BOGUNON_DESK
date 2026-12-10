# SCHOOL WORKSPACE — Production 연결 후보 / canonical API origin 수정

## 현재 판정

**Cloud 도메인/API 경로 수정과 집중 검증 PASS. Windows 최종 검증은 LOCAL QA REQUIRED / NOT RUN.**
기존 HTTP307 때문에 발생한 DESK 고정 목적지 불일치를 제거했다. 실제 운영 계정·학교·DB 업무 실행까지 PASS한 것은 아니다.

- WEB 운영 Source: `08818a9dbdda6878d2a738278981fa0d0e7ed530`
- WEB deployment: `dpl_2NknFRDRNbq2u2qKmiWPC5y9hHqw`, Production READY, `syd1`
- DESK 후보 브랜치: `candidate/desk-workspace-production-link-01`
- 최종 제품 Source: `330087589eabf020bb702a660353cc54ef61c9ce`
- 수정 전 후보 HEAD: `10f6281418c395a533a4cc11185190f31db48c05`
- Windows 실행본 / SHA-256: 이번 Cloud 작업에서 생성하지 않음, NOT RUN
- 이 문서와 evidence만 추가한 후속 HEAD는 제품 Source와 구분한다.

[직전 배포·차단 증거](https://github.com/school-health-hub/BOGUNON_DESK/blob/10f6281418c395a533a4cc11185190f31db48c05/docs/qa/DESK-WORKSPACE-PRODUCTION-LINK-01.md)는 역사적 증거로 보존한다. 그 문서의 당시 BLOCKED 및 경로 결정 대기는 이번 승인·수정으로 해소됐다.

## 공식 도메인 직접 제공 검토와 결정

Vercel의 `app.bogunon.com` 설정은 verified이며 `bogunon.vercel.app`으로 전체307 redirect다. Production 두 alias는 동일 프로젝트·동일 deployment다.

WEB 검증 Source의 실제 근거:
- `lib/workspace/config.ts`: `WORKSPACE_ORIGIN=https://bogunon.vercel.app`
- `app/auth/start/route.ts`: POST Origin이 위 상수와 다르면403
- `lib/workspace/http.ts`: 인증 응답/상대 location을 위 origin으로 생성
- `lib/workspace/auth-origin.test.ts`: 기존 official SDK PKCE callback은 `https://bogunon.vercel.app/auth/callback`에 고정
- 기존 브라우저 세션 cookie는 host 경계를 가지며, 직접 app origin으로 바꾸면 기존 세션을 자동 공유할 수 없다.

따라서 app.bogunon.com 직접 제공은 단순 redirect 해제로 끝나지 않고 로그인 Origin, PKCE callback, host별 세션, WEB 링크/초대 진입의 영향 검토가 필요하다. 모든 초대 링크가 실패한다고 단정하지는 않으며 실제 계정·초대를 사용한 확인은 하지 않았다.
사용자가 승인한 대안에 따라 **기존 WEB 도메인·Google 로그인·세션 정책을 유지하고 DESK 고정 API origin만 기존 canonical 주소에 맞췄다.**
WEB 소스·배포·환경변수·도메인·OAuth/Google Auth Platform·운영 DB는 이번 수정에서 변경하지 않았다.

## 최소 변경 범위

제품 파일:
1. `config/workspace-desktop.json`: enabled=true 유지, origin만 `https://bogunon.vercel.app`
2. `electron-p0/main/workspace-desktop-client.ts`: ORIGIN 상수만 동일 canonical로 변경
3. `electron-p0/main/workspace-desktop.ts`: config literal type·검증/실패 시 기본값·egress 고정 origin만 일치시킴

테스트:
- `electron-p0/tests/workspace-desktop.test.ts`: 기존 fixture와 URL 기대값을 새 고정 origin으로 조정
- `scripts/qa/workspace-production-link.mjs`: 실제 Main transport의 목적지/redirect 차단 및 public HTTP 경로 검사 보완
- 기존 `.github/workflows/workspace-production-link.yml` 재사용. 새 workflow를 만들지 않았다.

Main의 `redirect:'error'`, `credentials:'omit'`, 정확한 HTTPS host 및 POST 두 경로 allowlist, sender/IPC 검사, 토큰 Main 전용 경계, school/role/membership/server 검증, lease 갱신·회수·중복 방어는 그대로다.
다른 host 또는 임의 API URL을 설정으로 공급할 수 없다. 기존 app host도 이제 native API 목적지로는 거부한다. 브라우저 WEB 바로가기 정책은 변경하지 않았다.

## 변경 영향 집중 검증

[Actions #48659711099](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48659711099): SUCCESS, **26 PASS**.
검증 Source `330087589eabf020bb702a660353cc54ef61c9ce`.
Ubuntu24 / Node24, 의존성 설치·전체 빌드·전체 QA 반복 없음. `git diff --check` PASS.

분류:
- STATIC: 변경 파일이 config·Main 목적지 두 파일·관련 테스트/QA 지원에 한정됨, 기존 패키지 파일 및 config 복사 경로 유지
- RUNTIME / 합성 wire: 실제 Main TypeScript config parser·egress 함수 실행, 실제 client 모듈 변환 후 exchange/command/logout 수행
- RUNTIME / 합성 wire: 모든 요청이 고정 canonical HTTPS 목적지와 redirect:error/credentials:omit 사용, cookie 없음. redirect된 응답과 fetch redirect 거부 오류 모두 재시도·전달 없이 차단
- RUNTIME / 합성 wire: malformed config·예전 host·다른 host·HTTP·GET·query·credential URL·fragment 차단
- PUBLIC HTTP: 아래 실제 운영 비인증 POST4건
- 실제 Auth/학교 RPC/업무 DB/Windows GUI: NOT RUN
- 전체 Electron typecheck/build 및 조정한 Vitest 전체 파일 실행: 이번 범위에서 반복하지 않음. Main client의 TS transform/import·실행 및 추출한 parser/egress 실행 성공을 타입 검사 PASS로 과장하지 않는다.

실제 운영 HTTP 측정: 2026-12-10 22:11:49 UTC / 2026-12-11 07:11:49 KST.
Authorization·Cookie·Origin·실사용자 정보 없이 POST `{}`, redirect=manual:

| 주소 | /api/desktop/workspace/session | /api/desktop/workspace |
| --- | --- | --- |
| 기존 app.bogunon.com | 307, 기존 canonical로 이동 | 307, 기존 canonical로 이동 |
| 새 고정 API bogunon.vercel.app | 401 UNAUTHENTICATED, Location 없음 | 401 UNAUTHENTICATED, Location 없음 |

이는 직접 endpoint 도달과 비인증 차단의 PASS이지 실제 로그인 성공이 아니다. 합성 token은 in-memory wire에만 사용했으며 운영 서버에 전송하지 않았다.
새 Source의 운영 HTTP 확인 후 기존 deployment 최근10분 error/fatal Runtime 로그 집계에 행이 없었다. 실제 인증/업무 경로 전체의 무오류 보증은 아니다.

[Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48659711099/artifacts/16462213442):
- SHA-256 `188adca6745a26161488af5e24bbdc9fcca34b51dc86193ce54786889d7161aa`
- 합성 검사 및 비인증 HTTP 결과 JSON만 포함. 토큰·OAuth 설정·개인 DB 없음.
- 만료는 Actions metadata 및 저장소 evidence 참조. 결과 JSON을 Git에도 보존한다.

기존 WEB107 / DESK49 및 이전17 Gate PASS는 각 Source의 역사적 근거로 보존하고 재실행하지 않았다.

## 로컬 Codex Windows 검증 지시 — LOCAL QA REQUIRED

사용자에게 PowerShell 명령을 나열하지 말고 로컬 Codex가 직접 수행한다.

1. 후보 브랜치와 제품 Source `330087589eabf020bb702a660353cc54ef61c9ce`를 확인한다. 문서 후속 HEAD와 제품 Source를 구분한다. beta16 출시 후보·기존 OAuth 심사·운영 설치본·F: QA 프로필과 DPAPI Vault를 보호한다.
2. `AGENTS.md`와 `scripts/BUILD-STORAGE.md`의 현재 Guardian V3를 읽고 기존 승인된 F: build root/wrapper/cache를 재사용한다. C:10GiB 미만 또는 F:30GiB 미만이면 guarded 작업 HOLD. 새 desktop/가벼운 type검사 최소0.75GiB, 단일 Vite/Next build1GiB, full Electron packaging4GiB 등 작업별 기준 적용. 이미 실행 중인 앱의 수동 검증은 별도 새 workload 기준으로 강제 종료하지 않는다. 지속 RAM0.5GiB 미만·commit 고갈·심각한 응답성 저하 시 해당 작업만 안전하게 중단한다.
3. 경로 차단은 Cloud에서 해소됐으므로 더 이상 도메인 변경 승인을 기다리지 않는다. 기존 Windows 빌드/검증 경로로 이 Source를 별도 후보에 한 번 반영한다. Guardian wrapper의 해당 Electron 경로가 지원되지 않으면 우회하지 말고 해당 작업만 HOLD한다. 기존 cache·증거·파일은 삭제하지 않는다.
4. 패키지의 workspace-desktop.json enabled=true 및 canonical origin, Main 고정목적지/egress 일치, Source SHA·파일 SHA-256을 기록한다. main·release 브랜치·공개 Release·자동 업데이트·기존 설치본을 변경하지 않는다.
5. 격리 QA 실행본에서 기존 승인 BOGUNON 계정을 사용한다. 브라우저 로그인/MFA는 사용자 직접 수행. 브라우저 cookie 복사·token 추출/로그/공유·Google Calendar 심사 설정 변경 금지. 동일 WEB 사용자/학교/역할/이용기간으로 보이는지 확인한다.
6. 학교 선택·공동 업무·일정·인수인계·재고·강사·근무계획/급여/보험/예산/학년도 화면의 기존 직접 API 경로를 변경 영향 범위에서 확인한다. 권한 없음·기한 만료·학교 전환·로그아웃·재실행·네트워크 오류 시 실패를 성공으로 표시하지 않는지 확인한다. 운영 자료 쓰기는 별도 승인된 테스트 학교·합성 자료 범위만 사용하며 이 지시가 실제 운영 자료 생성·변경 승인을 추가하지 않는다.
7. 계정 관리·초대·구성원/관리자 인수인계는 기존 WEB 이동을 유지한다. 개인 일정·메모·Finance·Inventory가 공동 DB로 이전되지 않는지 확인한다. 토큰/계정 원문 없는 화면 증거와 정상 종료·QA 잔여 프로세스를 기록한다.
8. Windows 실제 빌드·GUI·기존 계정 복원·인가된 실제 server read/write를 실행하지 않았다면 NOT RUN이다. 전체 QA/Google Calendar CRUD를 반복하지 않는다.

## 보호 및 최종 범위

원격 보호 ref 확인:
- beta16 `76afabfd0d0b8a671cbdd27f592f27eec3d1eb40`
- OAuth 심사 `a0e9486e8b702abf74826e42821aadf6c91c3a54`
- DESK main `b44c6c64995738af13a969352b4ccdac87af16e9`
- WEB main `de8c947a4786a42abcc59bab0c3ab1f2f7ff882f`

모두 불변. 이번 변경은 별도 DESK 후보에만 정상 push했다. 운영 SQL·DB 접근·Auth/OAuth 설정 변경·WEB 재배포·공개 Release는 실행하지 않았다.
현재 남은 일은 최종 Windows 실행본과 승인 계정의 로컬 확인이다. Cloud의 경로 검사 PASS를 실사용 승인이나 실제 인증 PASS로 승격하지 않는다.
