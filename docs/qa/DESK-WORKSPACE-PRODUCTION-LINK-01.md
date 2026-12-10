# SCHOOL WORKSPACE — Production 배포 및 DESK Gate 후보

## 판정

WEB 배포 및 Production Gate 설정: **PASS**. DESK 설정 후보 준비: **PASS**.
**실제 DESK → WEB 연계: BLOCKED**. Windows 실제 빌드·GUI·운영 계정 인증: **NOT RUN**.

운영 Supabase 설치 조건 6개 PASS는 사용자가 제공한 선행 증거이다. 이번 작업에서 운영 SQL·DB 조회·새 migration을 실행하지 않았다.

## 확정 Source와 배포

| 항목 | 값 |
| --- | --- |
| WEB Production Source | `08818a9dbdda6878d2a738278981fa0d0e7ed530` |
| 이전 Production Source | `c6bbb0e529dcf8de8f90a93f62c973c261f090bf` |
| Vercel project / team | bogunon / sungandi86-maxs-projects |
| Deployment | `dpl_2NknFRDRNbq2u2qKmiWPC5y9hHqw` |
| Deployment dashboard | https://vercel.com/sungandi86-maxs-projects/bogunon/dpl_2NknFRDRNbq2u2qKmiWPC5y9hHqw |
| Deployment state | READY / Production / aliasError=null |
| Function region | `syd1` (기존 및 새 Source vercel.json 동일) |
| Ready | 2026-12-10 18:48:50.476 UTC / 2026-12-11 03:48:50.476 KST |
| DESK 검증 기반 Source | `9dad8b388803c93f4656c6a329264e48ca598180` |
| 별도 DESK 후보 | `candidate/desk-workspace-production-link-01` |
| DESK 최종 제품 Source | `eb7d59f982afb067d12dfa7225661b76e3d5b01a` |
| 이번 Windows 실행본 | 생성하지 않음 / 해시 없음 / NOT RUN |

Production 변수 `BOGUNON_DESKTOP_WORKSPACE_ENABLE=approved-production` 한 개만 추가했다.
기존 환경변수 15개는 비복호화 메타데이터와 기존 반환 값의 동등 비교로 모두 불변을 확인했다. 비밀값은 기록하지 않는다. 이름·값·타깃·ID·수정시각을 포함한 기존 항목을 변경하지 않았다.
기존 custom domain과 bogunon.vercel.app은 같은 새 Production deployment에 연결되어 있다. 도메인의 기존 redirect 정책도 그대로 보존했다.
main merge, Production branch 변경, DB/Auth/OAuth 설정 변경은 없다.

## 실제 운영 HTTP 결과와 남은 차단 원인

2026-12-10 18:50:18 UTC, GitHub Actions Ubuntu Node24에서 credential 없는 POST, `Content-Type: application/json`, body `{}`, redirect=manual로 확인했다.
Authorization·Cookie·Origin·실제 사용자 ID를 보내지 않았다.

| 요청 주소 | session POST | command POST | 판정 |
| --- | --- | --- | --- |
| https://bogunon.vercel.app | 401 UNAUTHENTICATED | 401 UNAUTHENTICATED | Production Gate 활성, 인증 없는 호출 거부 PASS |
| https://app.bogunon.com | 307 → bogunon.vercel.app의 같은 경로 | 307 → bogunon.vercel.app의 같은 경로 | 기존 도메인 정책 확인 PASS, DESK 직접연결 BLOCKED |

canonical session 경로의 GET은 405이고, 응답에 실제 함수 region syd1이 확인됐다.
401은 실제 로그인·학교 조회·DB 권한 성공 증거가 아니다.

기존 Vercel project domain 설정에 `app.bogunon.com` 전체의 `redirect=bogunon.vercel.app`, status307이 존재한다. 이 설정의 수정시각도 이번 작업 전후 동일하다.
반면 검증된 DESK Main transport와 egress allowlist는 `https://app.bogunon.com`만 허용하며 `redirect:'error'`로 토큰의 다른 origin 전달을 차단한다. 따라서 enabled=true만으로는 연결이 성립하지 않는다.
**HTTP307은 제품의 fail-closed 경계가 정상적으로 차단하는 배포 경로 불일치이며, DB 설치 조건 실패가 아니다.** 인증을 시도하거나 redirect를 따라 토큰을 보내지 않았다.

다음 중 하나의 명시적 경로 정합성 결정이 필요하다.

1. 기존 app.bogunon.com 이름은 유지하면서 redirect 없이 해당 Production API를 직접 제공하도록 도메인 정책 변경을 승인한다. 웹 링크·Auth callback 영향을 검토한 후 적용해야 한다.
2. 기존 도메인 redirect를 유지한다면 DESK의 고정 origin·egress·계약을 실제 canonical bogunon.vercel.app으로 맞추는 별도 최소 변경을 승인한다. 자동 redirect 허용이나 동적 목적지로 우회하지 않는다.

이번 요청의 기존 도메인 보존과 검증된 Source 유지 조건에 따라 어느 변경도 임의 실행하지 않았다. 추가 운영 SQL은 필요하지 않다.

## 변경 파일과 집중 검증

제품 변경은 `config/workspace-desktop.json`의 `enabled:false → true` 한 줄뿐이다. origin·version, Main/Preload/Renderer 및 업무 코드는 동일하다.

QA 지원 파일:
- `scripts/qa/workspace-production-link.mjs`
- `.github/workflows/workspace-production-link.yml`

[Actions #48620861984](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48620861984): **SUCCESS**, 17 Gate 집중 검사 PASS.
실제 Main 소스의 config parser와 egress 함수를 추출해 Node의 TypeScript stripping 후 실행했다. 전체 Main/Renderer 실행 또는 새 Windows GUI PASS로 간주하지 않는다.
enabled=true 수용, malformed/추가 키/잘못된 origin·version·boolean의 CLOSED, disabled 유지, 정확한 POST 두 경로만 허용, HTTP/타 host/GET/query/다른 API 차단, 패키지 config 경로 및 build 복사 경로를 확인했다. 기반 Source와 제품 diff가 config 한 파일뿐임을 검사했다.
실제 운영 비인증 HTTP 4건은 위 표와 동일하며, **집중 검사 SUCCESS는 직접연결 성공을 의미하지 않는다**.

[결과 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48620861984/artifacts/16440327886):
- SHA-256 `b94946e6771a3c8e982ce51d412a3bbbb6853936cc04acce372f4f4d732502d5`
- 만료 2027-01-09 18:50:18 UTC / 2027-01-10 03:50:18 KST
- 결과 JSON은 이 저장소 evidence에도 보존한다. 자격증명·개인정보 없음.

Vercel 새 deployment의 ready 이후 관측 구간에 error/fatal Runtime 로그 집계 결과 행이 없었다. 이는 제한된 비인증 요청 관측 결과이며, 실제 로그인·DB query·업무 저장의 무오류를 보증하지 않는다.
기존 WEB107 PASS(08818a9), DESK49 PASS(9dad8b3)는 역사적 기반 증거로 재사용했다. 전체 QA·제품 재패키징을 반복하지 않았다.

## 보호 상태

원격 확인:
- beta.16 release `76afabfd0d0b8a671cbdd27f592f27eec3d1eb40`
- Google OAuth 심사 `a0e9486e8b702abf74826e42821aadf6c91c3a54`
- DESK main `b44c6c64995738af13a969352b4ccdac87af16e9`
- WEB main `de8c947a4786a42abcc59bab0c3ab1f2f7ff882f`

모두 변경하지 않았다. 기존 feature 브랜치도 그대로 보존하며 이 후보를 main/integration에 합치지 않았다.
개인 일정·메모·Inventory·Finance·Google Vault·OAuth 설정은 읽거나 변경하지 않았다. 공개 Release·latest·자동 업데이트를 변경하지 않았다.

## 로컬 Codex Windows 검증 지시 — LOCAL QA REQUIRED

사용자에게 PowerShell 실행을 요구하지 말고 로컬 Codex가 다음을 직접 수행한다.

1. 본 후보의 제품 Source `eb7d59f982afb067d12dfa7225661b76e3d5b01a`와 원격 문서 HEAD를 구분하고, 기존 release/OAuth 작업트리·QA 프로필·Vault를 보호한다. 기존 F: 격리 작업 경로와 승인된 build wrapper/cache를 재사용한다.
2. 읽기 전용으로 C:/F: 공간·가용 RAM·QA 프로세스 경로/시작시각·응답성을 확인한다. C:10GiB/F:30GiB/RAM2.5GiB 미만이면 무거운 작업 HOLD, 패키징/GUI는 RAM4GiB 이상 목표. 기존 프로세스는 정상 종료만 하며 강제 종료하지 않는다.
3. **현재 도메인 BLOCKED를 먼저 확인하고 실제 운영 로그인·업무 저장을 반복하지 않는다.** 해결 결정과 집중 검증 증거가 오기 전에는 이 후보를 연결 완료 실행본으로 배포하거나 무거운 패키징하지 않는다. 토큰 자동 redirect·브라우저 쿠키 복사·hosts 변경·보안 우회 금지.
4. 경로 정합성이 승인·해결된 후 확정된 새 Source로 기존 Windows 빌드 경로를 한 번 사용한다. Main/Preload/Renderer config 포함과 Source/실행본 SHA-256을 확인하고 별도 QA 실행본만 사용한다. 기존 beta16/운영 설치본을 덮어쓰지 않는다.
5. 사용자가 직접 기존 승인 계정의 브라우저 로그인/MFA를 수행한다. 동일 사용자·학교·역할·이용기간을 WEB과 대조하고, 미승인·기한 만료·권한 부족은 서버 거부로 표시되는지 확인한다. 실제 업무 쓰기는 별도 승인된 테스트 학교와 합성 자료 범위에서만 한다.
6. 공동 업무·일정·인수인계·재고·강사·근무계획·급여·보험·예산·학년도 화면의 직접 조회, 학교 전환·로그아웃·세션 복원·오프라인/오류 처리, 개인 데이터 독립성을 변경 영향 범위만 검증한다. 초대/구성원/관리자 인수인계는 기존 WEB 연결을 유지한다.
7. 정상 종료와 QA 잔여 프로세스를 확인하고, 비밀값·프로필 DB 없는 화면/결과만 Source와 연결해 보존한다. 실제 미실행 항목은 NOT RUN이다.

이번 Cloud 작업에서는 Windows 빌드·GUI·DPAPI 실동작·로그인·서버 업무 읽기/쓰기 모두 NOT RUN이다. 사용자 직접 조작은 승인된 로그인/MFA와 최종 육안 확인으로 제한한다.

## 남은 항목

- BLOCKED: 위 도메인/고정 API origin 정합성 결정 및 승인된 최소 조정.
- LOCAL QA REQUIRED: 경로 해결 후 최종 Windows 실행본의 위 범위 검증.
- 운영 DB 설치·SQL: 추가 실행 불필요, 이번 작업 미실행.
- 공개 Release/일반판 교체: 미승인·미실행.
