# GOOGLE-OAUTH-PRODUCT-FINAL-01

2026-12-02 (Asia/Seoul). **파이프라인 구현 완료 / 제품 패키징 BLOCKED(비공개 입력 미공급) / 새 제품 OAuth NOT RUN.**

## 기준 및 GC-09 증거 재사용

- 시작 QA 브랜치/HEAD: codex/windows-product-qa-01 / fbc83d19377fa076b6aeec49218f09283c74f877.
- 새 독립 후보: **codex/google-oauth-product-final-01**.
- 구현/집중 검증 controller SHA: **cd766624f8e181043773967f95285c7935f3afa2**.
- 고정 제품 Source SHA: **1d2069bd7d5379e16b2c6305d06d95e5f049dae2**.
- 제품 Main/Preload/Renderer·Vault·PKCE/state/nonce·Dock·월간 위젯·소형 패널·업데이트 경로는 변경하지 않았다.

이번 사용자 인계에 따라 2026-12-01 GC-09의 실제 Google 로그인, DPAPI 저장/계정 복원, Calendar 목록 조회, 전용 테스트 Calendar 생성, 합성 일정 생성/웹 동기화, 월간 위젯 검증 완료를 **사용자 제공 과거 실연동 증거**로 재사용한다. 이를 새 패키지의 PASS로 바꾸지 않는다.
실제 일정 수정·삭제·오프라인 복귀까지 과거 PASS였다고 확대하지 않는다.

공개 Git 조사:
- codex/google-calendar-product-integration-01: efc3c983ab09e5fe565c5f49b79b5344bf9006ab.
- codex/google-calendar-integration-public: f52f1b04358f3e6c0b0d1e7f944c972240f6978c.
- 현재 [INTEGRATION-GC09-01](INTEGRATION-GC09-01.md), [GOOGLE-CALENDAR-PRODUCT-INTEGRATION](GOOGLE-CALENDAR-PRODUCT-INTEGRATION.md), 이전 공개 [HOME 인계](https://github.com/school-health-hub/BOGUNON_DESK/blob/f52f1b04358f3e6c0b0d1e7f944c972240f6978c/docs/qa/GOOGLE-CALENDAR-HOME-HANDOFF.md)를 확인했다.
- 이 공개 문서들은 과거 NOT RUN/별도 승인 상태를 기록한다. 12월1일 실제 실행의 원본 로그·SHA·스크린샷은 접근 가능한 이 공개 문서에서 찾지 못했다. 사용자 완료 기록을 부정하거나 초기 설정을 다시 요구하지 않는다. 과거 로컬 비공개 증거와 제품 패키지 검증을 구분한다.
- 실제 비공개 client JSON/Google 계정/DPAPI 파일은 Git 인계 대상이 아니었다.

## 실제 구현 파일

1. 기존 `.github/workflows/windows-product-qa-01.yml` 확장. 새 workflow는 만들지 않았다.
2. `scripts/qa/google-oauth-product-final-01.mjs`: Desktop JSON→제품 설정 변환, GC-09 client 지문 검사, 기존 제품 파서 재사용, ASAR/source 검사, 비공개 후보 암호화/복호화.
3. `scripts/qa/google-oauth-product-final-01.test.mjs`: 새 공급·암호화 경계 집중 테스트.
4. 이 보고서.

기존 codex/windows-product-qa-01 브랜치·이전 증거·main/integration은 변경하지 않았다. 새 브랜치는 기준 HEAD의 후속 QA 변경이며 제품 소스 변경이 없다.

## 제품 설정 공급과 패키징 구현

새 브랜치 push 시 기존 workflow 내 `google-oauth-contract`가 새 경계만 검사한다.
아래 세 private input이 모두 있어야 `google-oauth-package`가 실행된다.

| Actions repository secret | 내용 |
| --- | --- |
| BOGUNON_GOOGLE_GC09_DESKTOP_JSON | 기존 **BOGUNON DESK Windows** Desktop client의 Google 다운로드 JSON 원문. installed 객체 형식. 사용자 토큰/Vault 파일은 금지 |
| BOGUNON_GOOGLE_GC09_CLIENT_ID_SHA256 | GC-09에서 실제 사용한 client_id 문자열의 UTF-8 SHA-256 소문자 hex. 줄바꿈/공백 없이 계산 |
| BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE | 산출물 암호화 전용 32자 이상 암호. 암호 관리자에 별도 보관하고 Google 비밀번호/토큰/클라이언트 secret을 재사용하지 않음 |

기존 GC-09 client의 제품 재사용은 이번 명시적 지시로 허용된 범위다. 예전 문서의 “QA client와 제품 client는 반드시 별개” 방침을 이번 후보에 그대로 적용하지 않는다. client 이름/형식만으로 동일성을 추정하지 않고 별도 참조 지문과 비교한다. 이 지문은 공급 파일과 독립적으로 기존 GC-09에서 사용한 client임을 소유자가 확인해야 한다.

순서:
1. secret 존재 여부만 판단. 없으면 빌드를 SKIP하고 Summary에 BLOCKED 표시.
2. 고정 제품 SHA를 별도 product checkout. QA 도구는 qa checkout에 유지. clean 확인.
3. Google 다운로드 JSON의 installed 형식, 허용 필드, client/secret 형식, 참조 지문 검사. Web client·토큰 추가 필드·ID 불일치 거부.
4. 기존 제품 config.ts의 parseProductOAuthConfig를 호출해 정확한 네 필드(version=1, channel=product, clientId, clientSecret) 재검증.
5. runner 임시 비공개 경로 **RUNNER_TEMP/google-product-<runID>/private/google-calendar-product-oauth.json**에만 생성.
6. `BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG`에는 이 경로만 공급. 입력값은 로그/명령 인자/Git에 쓰지 않음.
7. 기존 lockfile, native CLI5개, Electron build, electron-builder NSIS+Portable --publish never를 그대로 재사용.
8. ASAR에 제품 설정1개 존재·승인 입력과 일치·QA용 google-calendar-oauth.json 없음 확인. Source SHA/dirty=false/beta.16 검사.
9. 새 NSIS/Portable 이름·바이트 수·SHA256 기록.
10. 두 EXE만 ZIP으로 묶고 AES-256-GCM으로 암호화. scrypt N32768/r8/p1, 매번 별도 salt/IV, 인증 tag 사용. 메모리 복호화 roundtrip 확인 후 업로드.
11. artifact에는 **암호화된 candidates.zip.bogc + 비식별 결과/해시만** 포함한다. 원문 JSON/평문 EXE/ZIP/프로필/토큰/Vault를 업로드하지 않는다. 작업 종료 시 ephemeral runner와 함께 임시 파일이 폐기된다.

공개 저장소 Actions artifact 접근을 비공개 파일 보관소라고 가정하지 않는다. 설정이 들어 있는 EXE의 평문을 올리지 않는 이유다.
암호는 GitHub secret 및 사용자 별도 암호 관리자에만 보관하고 artifact에 포함하지 않는다. 데이터 암호화용 일회성 파생키는 OAuth/업데이트 인증 키 생성과 무관하며 영구 새 OAuth 리소스는 만들지 않는다.

## 실제 실행 결과

[Windows Actions 46787329756](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/46787329756), Windows Server2022 x64, Node24.22.3.

| 검사 | 결과 | 경계 |
| --- | --- | --- |
| Desktop 입력→제품 schema 변환 | PASS | 합성 설정 |
| 누락/다른 client/Web client/token 필드 차단 | PASS | 합성 설정 |
| 잘못된 필드/secret 형식 거부 | PASS | 합성 설정 |
| 암호화 roundtrip·다른 암호·변조 거부 | PASS | 합성 bytes |
| private input readiness | BLOCKED | 해당 run에 세 입력 모두 빈 값 |
| 제품 native/build/NSIS/Portable | SKIPPED / NOT RUN | 입력 없으므로 실행하지 않음 |
| 실제 ASAR 제품 설정 포함 검사 | NOT RUN | 새 빌드 없음 |
| 실제 새 패키지 Google 인증/CRUD/복원/offline | NOT RUN | 새 실행본·인증 가능한 사용자 Windows 세션 없음 |

집중 테스트 **4 PASS / 0 FAIL**. workflow 실행 자체 SUCCESS는 제품 OAuth PASS가 아니다.
기존 package/cloud-gui/release-gate/release-signature job 모두 SKIPPED. 기존 빌드/GUI/서명 검사를 반복하지 않았다.
이번 run은 기존 secret 이름을 추측해 다른 자격증명을 찾지 않았다. 위 지정 공급 경로의 입력 부재만 확인했다.
Cloud 파일 실행 도구는 사용 가능한 executor가 없다고 응답했고 환경 metadata에도 secret/runtime identity 바인딩이 없다. 기존 로컬 client 파일이 전세계적으로 없다는 뜻이 아니다.

**새 후보 파일명·SHA-256: 없음(NOT BUILT).** 과거 EXE 해시를 새 후보에 재사용하지 않는다.
제품 Source는 1d2069...로 고정되지만 향후 OAuth 설정이 포함되면 패키지 바이트/해시는 새로 생성·검증해야 한다.

## 사용자에게 필요한 최소 공급 절차 (초기 설정 반복 아님)

1. 기존 GC-09에서 사용한 Desktop 다운로드 JSON을 기존 비공개 저장 위치에서 선택한다. 새 Google Cloud 프로젝트/클라이언트/계정/캘린더를 만들지 않는다. 현재 파일이 없을 때만 **같은 기존 client**의 다운로드 경로를 권한 있는 소유자가 사용한다. Google 설정을 다시 구성하지 않는다.
2. [저장소 Actions secrets](https://github.com/school-health-hub/BOGUNON_DESK/settings/secrets/actions)에 위 세 이름으로 입력한다. Client ID/JSON/암호를 Git 파일·이슈·CI 명령문·채팅에 붙이지 않는다. 지문은 기존 client의 ID만 로컬 메모리에서 SHA-256 계산해 공급한다.
3. 채팅에는 **“기존 GC-09 설정의 Actions secrets 등록 완료”**만 알려준다. 다음 실행은 이 전용 브랜치의 지원 파일에 정상 push하여 트리거할 수 있다. 기본 브랜치 미등록 workflow_dispatch가 된다고 가정하지 않는다. 기존 사용자 승인 범위에서 새 후보 패키징을 이어간다.

기존 승인된 다른 비공개 파일 전달 경로가 이미 있다면 JSON을 새로 발급할 필요 없이 그 경로의 파일을 이 입력에 공급하면 된다. 현재 도구는 Actions secret 생성/조회 권한이 없으므로 대신 등록하지 못했다.
암호화 다운로드를 원치 않는 경우 임의로 평문 artifact로 전환하지 않고 승인된 비공개 저장 목적지가 먼저 필요하다.

암호화 후보가 생긴 뒤 승인된 PC에서 `BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE`를 비노출 입력으로 설정하고 다음 CLI를 사용할 수 있다(이번에는 실행 안 함).

```text
node scripts/qa/google-oauth-product-final-01.mjs decrypt <downloaded-candidates.zip.bogc> <new-private-output.zip>
```

출력 파일은 기존 파일을 덮어쓰지 않는다. private artifact 해시 확인 후 복호화하고, ZIP 내부 EXE의 CANDIDATES/SHA256SUMS와 비교한다. 기존 설치본의 ASAR는 사후 수정하지 않는다.

## 실제 새 패키지 QA — 후속 인증 대기

기존 QA 계정/전용 Calendar만 사용한다. 사용자가 Google 공식 브라우저에서 직접 인증/MFA/동의한다. 비밀번호·토큰을 자동화에 전달하지 않는다.
격리 프로필에서 새 NSIS 또는 Portable → 기존 Calendar 조회 → 합성 일정 생성/수정/삭제 → 재실행 복원 → 오프라인 캐시 → 온라인 복귀 순서로 새 패키지 경계를 검증한다.
과거 GC-09의 성공을 이유로 해당 새 패키지 검증을 생략하거나 PASS로 표시하지 않는다. 기존 실제 사용자 Calendar는 변경하지 않는다.

## 최종 상태

파이프라인은 코드로 연결했고 Windows의 새 집중 검증을 통과했다. **제품 Google 연결 완료 판정은 아직 하지 않는다.**
남은 차단 원인은 기존 GC-09 JSON/참조 지문/비공개 산출물 암호의 공급 부재와 이후 사용자 직접 인증 가능한 Windows 환경이다.
기존 제품 로직·디자인·데이터 구조·Vault·업데이트 보안은 무변경. main/integration 병합·공개 Release·운영 설치 교체 없음.
