# INTEGRATION HANDOFF

**수정 Source 확정:** `ae1d94d839a8b59e946b5b3a622ced813216be21` · base `43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7` · branch `codex/b20-qa-fix-01`. 최종 remote delivery HEAD는 이 Source 위에 보고서/증거만 추가한 commit이다. 최종 응답의 원격 HEAD와 대조한다.

구현/검증: 기존9FAIL 원인 분류 및 테스트·QA 실행기 수정 완료,297/297 전체·65/65 영향 회귀 PASS. Main/Renderer/Tests TypeScript PASS. 기존 strict/noUnused/noFallthrough + Node문법/Git공백 lint PASS. 별도 ESLint 설정/도구 없음은 NOT RUN으로 분리. 원본 증거는 E:/BOGUNON_DEV/qa-output/B20-QA-FIX-01-20261214 및 이전 B20 폴더에 보존. 이 저장소의 evidence는 SANITIZED_COPY이며 PROVENANCE의 원본/사본 SHA로 구분한다.

## 다음 최소 단계

통합 설계방에서 이 후보의 테스트 계약 수정을 검토한다. 제품 Source/package의 재생성·Release 승격·main 병합·운영 재실행은 승인되지 않았다. 실제 native binary 검수는 정책상 허용된 환경에서 별도 검토해야 하며, 현재 차단된 앱을 다른 도구로 조작하지 않는다. 사용자 반복 수동검수로 대체하지 않는다.

## 재현

Node22.23.3, Vitest5.0.1, TypeScript6.0.3 및 원래 package-lock 의존성. 현재 PC는 기존 E dependency store를 재사용했고 신규 설치0. 받는 PC의 도구·DPI·GUI를 검사했다고 주장하지 않는다. 원격 전체 소스의 school-workspace 의존성을 포함해야 한다. 직접 electron:p0:test wrapper는 Cargo prepare/build를 포함하므로 이번 범위에서 사용 금지.

승인 E 출력 부모를 준비한 뒤 각 명령마다 **새 출력 경로**를 사용한다:

```powershell
node scripts/qa/b20-qa-fix-01.mjs focused --out=E:/BOGUNON_DEV/qa-output/<new-task>/evidence/focused
node scripts/qa/b20-qa-fix-01.mjs baseline --out=E:/BOGUNON_DEV/qa-output/<new-task>/evidence/baseline
node scripts/qa/b20-qa-fix-01.mjs affected --out=E:/BOGUNON_DEV/qa-output/<new-task>/evidence/affected
node scripts/qa/b20-qa-fix-01.mjs types --out=E:/BOGUNON_DEV/qa-output/<new-task>/evidence/types
node scripts/qa/b20-qa-fix-01.mjs lint --out=E:/BOGUNON_DEV/qa-output/<new-task>/evidence/lint
```

출력 부모는 미리 존재해야 하며 evidence 마지막 폴더는 실행기가 독점 생성한다. RAM0.75GiB 이상/응답성·저장 공간을 확인하며 대용량 산출·temp/cache는 E에만 둔다. 원본 Portable은 이전 E 프로필로 보존, 강제 종료/프로필 삭제0. Node 소스 검증과 충돌하지 않아 앱 종료를 요구하지 않았다. 테스트 subprocess는 모두 종료했다. 합성 temp/cache 및 guard junction은 로컬에 보존, 전달 패키지에서 제외했다.

## 안전·원격 보존

저장소는 public이다. 비밀값·실제 자료·원본 백업·복호화된 실행본·프로필·DPAPI·screen 내용을 올리지 않는다. source8파일과 완전한 의도된 보고/합성 증거 패키지를 검사한다. gitleaks/trufflehog 미설치이므로 패턴+출처/범위 수동 검토이며 잔여 위험을 SECURITY-REVIEW.json에 명시한다. SHA inventory는 Git blob/LF 공개 사본 기준이며 Windows 자동 CRLF checkout의 파일 byte hash와 혼동하지 않는다.

최종 보고 commit의 `[skip ci]`는 새 push/PR workflow를 생략하기 위한 공식 GitHub 지시이며 새 CI PASS를 의미하지 않는다. [GitHub 공식 설명](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs). workflow_dispatch·새 build·packaging은 실행하지 않았다. remote SHA/0대0와 Release/main 불변을 push 후 확인한다. 원격 Git 보존과 다른 PC의 전체 GUI 준비 완료는 별개다.

운영 인증·DB·동기화·AI·업데이트·공개 출시·WEB-PROD-01A/02 **HOLD 유지**.
