# OAUTH-RELEASE-PREP-01

작성일: 2026-12-02 (Asia/Seoul)

**준비 문서 완료 / 실제 설정 연결은 BLOCKED, Google 인증은 NOT RUN.**
beta.16 기존 자동·GUI·Portable·NSIS PASS를 재실행하지 않았다. 제품 재빌드·로그인·외부 Calendar 요청·새 리소스/키 생성·main/integration 병합·공개 Release를 수행하지 않았다.

## 1. 확인 기준과 기존 승인 설정 존재 여부

- 저장소: school-health-hub/BOGUNON_DESK.
- 문서 작업 브랜치: `codex/windows-product-qa-01`.
- 조사 HEAD: `1534d9b6c65827cd1c381fcfd1a7736ef486bcd9`.
- 제품 Source: `1d2069bd7d5379e16b2c6305d06d95e5f049dae2`.
- 기존 [RELEASE-GATE-01](RELEASE-GATE-01.md)의 동일 제품 패키지 검사 재사용: 제품 OAuth 파일 없음. 이 사실은 Google Cloud에 기존 client가 없다는 뜻이 아니다.
- 현재 Cloud 환경 상태의 값 비노출 메타데이터 확인: `secrets=[]`, `runtime_variables=[]`, `outbound_identities=[]`. Google Cloud 관리용 연결 도구도 제공되지 않았다.
- 환경은 starting으로 보고되었으며 로컬 파일 시스템의 비공개 설정 존재 여부는 확인하지 않았다. 다른 PC·사용자 프로필·Drive·자격증명 저장소를 검색하지 않았다.
- GitHub Actions secrets의 존재/값은 현재 도구로 확인할 수 없다. 없다고 결론내리지 않았고, 존재를 시험하려고 workflow를 실행하지 않았다.
- 추적된 저장소 트리에는 실제 Google OAuth 설정 파일이 없고 두 설정 파일명은 .gitignore에 포함된다. 실제 client ID·secret·토큰 값은 조회/출력/기록하지 않았다.

| 항목 | 확인 결과 |
| --- | --- |
| 제품 설정 공급 계약 | 소스 정적 확인 완료 |
| beta.16 기존 패키지의 제품 설정 | 없음 — 기존 실제 ASAR 검사 근거 재사용 |
| 기존 제품용 Desktop client 존재·소유자 승인 | NOT VERIFIED — Google Cloud 소유자 확인 필요 |
| 기존 QA용 Desktop client 및 제품 ID와의 차이 | NOT VERIFIED — 값 미취득 |
| Google Cloud 게시·scope·검증 상태 | NOT VERIFIED |
| 승인된 QA Google 계정·전용 Calendar | NOT VERIFIED |
| 새 리소스·설정·토큰 생성 | 수행하지 않음 |
| 실제 OAuth 및 Calendar CRUD | NOT RUN |

## 2. 실제 코드의 제품/QA 공급 계약

근거: [Main](../../electron-p0/main/main.mts), [설정 파서](../../electron-p0/main/google-calendar/config.ts), [빌드](../../scripts/electron-p0/build.mjs), [builder](../../electron-p0/builder.json), [기존 인계](GOOGLE-CALENDAR-PRODUCT-INTEGRATION.md).

| 구분 | 제품 Portable/NSIS | 개발용 격리 QA |
| --- | --- | --- |
| Main 조건 | app.isPackaged | !app.isPackaged AND QA 프로필 |
| client 출처 | ASAR 루트 google-calendar-product-oauth.json | app 경로 google-calendar-oauth.json |
| 설정 필드 | 정확히 version=1, channel=product, clientId, clientSecret | 정확히 version=1, clientId |
| secret 공급 | 제품 파일의 matching Desktop clientSecret | 선택적 ELECTRON_P0_GOOGLE_QA_CLIENT_FILE 경로의 Google 다운로드 JSON: installed.client_id/client_secret |
| ID 일치 | 제품 설정과 저장 세션 clientId 일치 필요 | QA secret 파일의 installed.client_id가 QA config.clientId와 일치해야 함 |
| 설정 누락/유효하지 않음 | Google 연결 unavailable/config; 다른 DESK 기능 유지 | 조건 미충족이면 안전하게 비활성 |

제품 빌드 입력은 `BOGUNON_GOOGLE_PRODUCT_OAUTH_CONFIG` 환경변수에 넣는 **비공개 파일 경로**다. 값 자체를 환경변수·명령 인자로 전달하는 계약이 아니다.
파서는 일반 파일·비심볼릭 링크·최대2048bytes와 필드/ID/secret 형식을 검사한다. Google 다운로드 원본의 installed 객체를 제품 파일로 그대로 넣을 수 없다. 승인된 관리자가 기존 Desktop 설정에서 필요한 네 필드만 비공개 위치에 구성해야 한다.
빌드는 승인된 네 필드를 출력 루트에 복사하고 builder가 ASAR에 포함한다. 기존 파일이 다르면 덮어쓰지 않는다.

**현재 완성된 beta.16에는 설정이 없으므로 런타임 환경변수만 설정해 제품 연결을 켤 수 없다.**
QA 환경변수는 packaged 제품의 우회 경로가 아니다. 기존 설치본/ASAR를 편집해서 설정을 삽입하지 않는다.
제품 후보 패키징은 이후 별도 승인 단계이며 이번에는 실행하지 않았다.

제품 ID와 QA ID는 기존 인계상 별도 client여야 한다. 실제 두 ID는 권한 있는 보관처에서 소유자가 비공개 비교한다. 접미사 모양이나 client 이름만으로 동일 프로젝트·승인 여부를 판단하지 않는다. 서로 다른 client라도 같은 프로젝트에 있으면 Audience/동의 화면 설정은 프로젝트 차원에서 공유될 수 있다.

Google Desktop client는 public client이므로 배포된 client 설정은 추출 가능하다. 이 파일을 서버 비밀키 보호 수단으로 간주하지 않는다. 그래도 이번 작업의 비노출 정책에 따라 실제 설정을 GitHub/CI 로그/채팅에 올리지 않는다. 사용자 access/refresh token·인증 코드·PKCE verifier는 별도이며 빌드 설정에 포함하지 않는다.
공식 근거: [Google Desktop OAuth](https://developers.google.com/identity/protocols/oauth2/native-app).

## 3. 기존 Google Cloud 콘솔에서 사용자가 확인할 항목

권한 있는 Google 계정으로 [Google Cloud Console](https://console.cloud.google.com/)에 **직접 로그인**하고 기존 승인 프로젝트를 선택한다. 새 프로젝트/클라이언트를 만들거나 설정을 변경하라는 지시가 아니다. 접근 불가이면 프로젝트 관리자에게 읽기 확인을 요청한다.

| 위치 | 읽기 확인 항목 | 민감값 없이 전달 가능한 결과 |
| --- | --- | --- |
| 프로젝트 선택 | 기존 승인 프로젝트가 맞는지, OAuth 설정 담당자 | 승인 프로젝트 일치/불일치, 담당자 확인 여부 |
| Google Auth Platform → Branding | 앱 표시명, 지원/개발자 연락처, 홈페이지·개인정보처리방침 등 배포에 필요한 브랜드 정보 상태 | 필수 항목 충족 여부 |
| Audience | External/Internal/Personal 여부; External이면 Testing/In production | 유형·게시 상태만 |
| Clients (구 UI APIs & Services → Credentials) | 기존 제품용/QA용 OAuth 2.0 client가 각각 Desktop app인지; 삭제/차단 여부 | 두 client 존재 여부·Desktop 여부·ID 서로 다름 여부 |
| APIs & Services → Enabled APIs | 해당 프로젝트에서 Google Calendar API 활성 여부 | 활성/비활성 |
| Data Access | 아래 네 scope 등록·검증 필요 표시 및 승인 상태 | scope별 등록·검증 상태 |
| Audience → Test users | External Testing이면 승인된 QA 계정이 등록되어 있는지 | 등록 여부만; 이메일 원문 불필요 |
| Verification Center 또는 검증 안내 | 공개 배포에서 요구되는 brand/sensitive-scope 검증 완료 여부 | 완료/요청 필요/심사 중 |
| Workspace 관리자 정책(해당 시) | 조직 계정의 외부 OAuth/Calendar 사용 제한 | 허용 여부; 우회하지 않음 |
| Google Calendar 설정 | 기존 QA 전용 Calendar에 합성 일정만 있는지, QA 계정의 읽기·쓰기 권한 | 전용성·승인·권한 확인 여부 |

현재 코드가 요청하는 scope:

- `openid`: 사용자 신원 검증.
- `email`: 계정 표시.
- `https://www.googleapis.com/auth/calendar.calendarlist.readonly`: 접근 가능한 Calendar 목록.
- `https://www.googleapis.com/auth/calendar.events`: 일정 읽기·생성·수정·삭제.

이는 현재 코드 계약이며 scope 확대/축소는 하지 않는다. Calendar events 권한은 QA Calendar 하나로 OAuth 차원에서 한정되지 않는다. 그러므로 실제 개인 Calendar가 없는 승인 QA 계정과 지정된 합성 Calendar로 대상을 제한해야 한다. 기존 승인된 Calendar가 없으면 임의 생성하지 않고 그 항목을 남긴다.
공식 scope 의미: [Calendar API scopes](https://developers.google.com/workspace/calendar/api/auth).

External Testing은 통상 등록 테스트 사용자 최대100명, Calendar scope를 요청하는 offline refresh token은 동의 후7일 만료 제한이 있다. 이를 앱의 일반 세션 복원 결함과 혼동하지 않는다.
Internal은 조직 구성원 제한이 있고 개인 외부 계정이 거절될 수 있다. Personal은 만든 단일 계정 전용이며 공개 배포용으로 간주하지 않는다. 현재 공식 문서는 기존 External/Internal 앱을 Personal로 전환할 수 없다고 안내한다. 기존 승인 리소스를 재사용한다는 이유로 Audience를 임의 변경하지 않는다.
In production 표시만으로 필요한 scope/브랜드 검증까지 완료된 것은 아니다. 실제 콘솔 상태로 최종 판단한다.
공식 근거: [Manage App Audience](https://support.google.com/cloud/answer/15549945?hl=en).

## 4. callback과 실제 사용자 입력 방법

근거: [loopback](../../electron-p0/main/google-calendar/loopback.ts), [OAuth](../../electron-p0/main/google-calendar/oauth.ts), [서비스](../../electron-p0/main/google-calendar/service.ts).

직접 Google Desktop OAuth:
Electron Main → 시스템 기본 브라우저 → Google 사용자 동의 → **http://127.0.0.1:<동적 포트>/** → Main PKCE code exchange.

- Supabase의 Google callback이나 과거 BOGUNON 계정의 /auth/callback 경로가 아니다.
- Desktop app client를 사용하며 Web client의 Authorized redirect URIs에 임의 wildcard를 추가하지 않는다.
- 127.0.0.1 bind, GET/Host/경로/state 검사, PKCE S256, nonce, ID token 검증 사용.
- 리스너180초 timeout; 취소/완료 시 리스너 종료. 실제 방화벽/브라우저 callback은 이번에 NOT RUN.
- Google은 Desktop 앱의 loopback flow를 지원한다. [공식 loopback 안내](https://developers.google.com/identity/protocols/oauth2/resources/loopback-migration).

사용자 입력은 두 단계다.

1. **설정 확인/공급:** 기존 승인 파일은 기존 비공개 보관처에 둔다. 파일 내용·client ID·secret을 채팅에 붙이거나 업로드하지 않는다. 이 채팅에는 존재 여부, 제품/QA 구분, 형식 일치 여부와 승인된 실행환경에서 접근 가능한 안전한 전달 경로만 알려준다. 현재 Cloud에 접근 가능한 비공개 전달 경로가 없으므로 실제 설정 후보는 만들지 않았다.
2. **실제 앱 로그인(후속 단계):** 설정 공급·후속 실행 승인이 끝난 격리 앱에서 Google Calendar 연결을 누르고, 열린 **Google 공식 브라우저 화면**에 사용자가 직접 QA 계정·MFA·동의를 입력한다. 비밀번호·일회용 코드·토큰을 Codex에 전달하지 않는다. 기존 config 없는 beta.16에서는 이 단계로 진행할 수 없다.

연동 후보의 준비 상태: **계약/확인표 준비 완료, 실제 client 값이 들어간 후보 파일 및 실행본 없음**.
이후 검증은 지정 QA Calendar에 합성 일정 한정 로그인/재실행 복원/조회/추가/수정/삭제/오프라인 복귀를 수행한다. 계정 비밀번호를 자동화에 저장하거나 기본 Calendar/실제 사용자 일정을 수정하지 않는다. 이번에는 수행하지 않았다.

## 5. 업데이트 서명 준비 — 두 체계 구분

| 항목 | Windows Authenticode | Ed25519 업데이트 manifest |
| --- | --- | --- |
| 보호 대상 | PE/EXE 서명과 Windows publisher 신뢰 | version/channel/URL/size/SHA256/유효기간 등 manifest 내용 |
| 기존 근거 | RELEASE-GATE-01 실제 NSIS NotSigned | 제품 update-config에 Ed25519 공개키, schema2 검증 경로 존재 |
| 재사용 경계 | 기존 승인 인증서/서명 서비스·담당자 확인 필요; 가용성 NOT VERIFIED | 기존 키 소유자가 해당 공개키와 일치하는 private key를 보유하는지 비공개 확인 필요 |
| 현재 수행 | 신규 인증서·서명·비용 발생 없음 | 키 생성·복호화·manifest 서명·피드 수정 없음 |

기존 도구:

- [sign-update-manifest.mjs](../../scripts/electron-p0/sign-update-manifest.mjs): NSIS 파일명/버전/크기/해시·허용 HTTPS 경로 확인, 공개키 일치 확인 후 schema2 manifest 서명. 기존 private key가 일치하지 않으면 중단한다.
- [update-key-store.mjs](../../scripts/electron-p0/update-key-store.mjs): 기본 Windows CurrentUser DPAPI 저장 경로는 `%LOCALAPPDATA%/BOGUNON-DESK-UPDATE-SIGNING/ed25519.dpapi`. **계약만 확인했고 실제 파일 존재·내용은 조회하지 않았다.**
- DPAPI 키는 원래 Windows 사용자 컨텍스트가 필요하다. 임시 GitHub runner에서 다른 사용자 키가 곧바로 열릴 것이라고 가정하지 않는다. 기존 승인 암호화 복구본이 있다면 소유자의 별도 승인 절차를 따른다.
- `BOGUNON_UPDATE_SIGN_KEY`라는 기존 입력도 있으나 이번에 설정/조회하지 않는다. private PEM·DPAPI blob·복구 암호를 GitHub/CI/채팅에 게시하지 않는다.
- [update-contract.ts](../../electron-p0/main/update-contract.ts), [update-service.ts](../../electron-p0/main/update-service.ts), [update-signature.ts](../../electron-p0/main/update-signature.ts) 재사용. 기존 schema2는 publisherSubject가 없으면 Authenticode를 필수로 요구하지 않는 계약이다. 이번 문서로 이를 바꾸지 않는다.
- Authenticode가 없다는 이유로 Ed25519 검증을 생략하지 않고, Ed25519가 있다는 이유로 Windows 서명/SmartScreen 검증 PASS라고 표시하지 않는다.
- 현재 beta.16의 승인된 signed manifest/설치·취소·미저장 작업 보호 E2E는 NOT RUN 유지. 기존 배포 키와 인프라의 실제 가용성은 담당자 확인 필요다.

## 6. 완료·보류 구분

완료: 소스 기반 공급 계약, 제품/QA 구분, 비노출 환경 메타데이터 확인, 공식 문서 대조, 콘솔 체크리스트, 사용자 입력 경로, 기존 두 서명 체계 재사용 준비 정리.

사용자 인증/승인 없이는 남는 항목:

1. 기존 Google Cloud 소유자가 콘솔에서 승인 프로젝트·두 Desktop client·Audience/검증/scopes 상태를 확인하고 기존 설정의 비공개 공급 경로를 지정.
2. 기존 QA 계정/전용 Calendar와 쓰기·삭제 테스트 승인 범위를 확정. 비밀번호·MFA는 사용자가 Google 브라우저에 직접 입력.
3. 업데이트는 기존 키/인증서 담당자가 가용성과 일치 여부만 확인. 실제 서명·패키징·Release는 별도 실행 승인 이후.

제품 코드·workflow·OAuth 설정·토큰·기존 PASS 증거는 무변경. 이 문서만 보존한다. 문서의 구체 계약 확인을 실제 OAuth/배포 준비 PASS로 승격하지 않는다.
