# Google Calendar 개발 인계

다음 작업은 **GOOGLE-CALENDAR-HOME-01**이다. 원본은 `codex/google-calendar-03`의 `75756c1ef78b6ef758b5b179cb1d0bb68cd821f8`이다. 공개 후보는 이미 공개된 `3e8905e52be22b4197074e389b6fd4b47cec4fc0` 위에 제품과 테스트를 옮긴다. 경로가 포함된 이전 로컬 QA 문서는 이 인계 문서로 대체한다.

| 범위 | 원본 체크포인트 |
|---|---|
| GC-02A | `246b50daacd5dd8d37403a9e58d9af39a23294d8` |
| GC-03 | `24c9c91aee79226351dd3dac82812a2b7913be89` |
| GC-04 | `fa6b8f4a021e5a368edc2c0c1c23eab92964de8d` |
| GC-05 | `6ae38cee52ba67b3b65ecbc40a6a98994c1ef677` |
| GC-06 | `75756c1ef78b6ef758b5b179cb1d0bb68cd821f8` |
| Guardian | `4ebe2681c84391a8c714a6bf5fa4d1f4f59ff156` |

## 구현 및 검증

- Desktop OAuth 엔진에 PKCE, state, nonce, JWKS 검증, 암호화 토큰 보관이 있다. 운영 Main에는 Desktop 클라이언트 설정이 아직 연결되지 않았다.
- Google 캘린더 목록과 표시·숨김, DESK 일정 통합, 조회와 생성·수정·삭제·이동, 반복 회차 선택, 읽기 전용 및 참석자 제한을 구현했다.
- 자동 갱신과 오류 처리, 계정별 암호화 캐시, 오프라인 읽기 전용 표시, Dashboard에서 기존 일정 상세 열기를 구현했다.
- GC-02A의 타입 검사와 focused tests 16건 PASS는 `ca8c41f73704fa91a23ff8674adf04e94ca9038f` 계열의 별도 기록이다. 02A ASAR는 HOLD다.
- 통합 `9dc9f0a07bc119114c05e353f593e66411cc5f94`에서 Main·Preload·Renderer 타입 검사 및 5개 파일 13건 PASS.
- `75756c1e`의 변경에서는 Renderer 검사와 Dashboard 라우팅·합성 프로필 보호 각 1건 PASS. 합성 Google 조회·CRUD·캐시 동작 전후 BOGUNON vault, DESK 일정·백업·업무·배치·Dock의 바이트 일치. `git diff --check` PASS. 각 SHA의 결과는 합산하지 않는다.
- NOT RUN: 실제 운영 번들·제한 ASAR와 Mock 제외, 실제 DPAPI, Google OAuth와 Calendar API, 실제 CRUD, 좁은 창 GUI, 전체 OAuth 연결·전환·해제 흐름의 통합 보호 검사.

## 집 PC 첫 작업

1. 승인된 원격 후보 또는 전달받은 bundle을 복원하고 체크포인트 및 제품 파일 동일성 확인 결과를 대조한다.
2. 집 PC 저장소와 승인된 비시스템 출력·캐시 드라이브를 확인한다. 관측한 개발 환경은 Node `v22.23.3`, npm `10.9.9`이며 의존성은 저장소 lockfile을 사용한다.
3. 저장공간과 RAM 게이트를 충족하면 독립 worktree에서 필요한 의존성을 설치한다. 정식 Electron Main·Preload·Renderer 런타임을 준비하고 `ELECTRON_P0_RUNTIME_ROOT`로 실제 앱 런타임 디렉터리를 지정한다. `node --test scripts/electron-p0/runtime-package.test.mjs`로 제한된 ASAR 계약과 Google Mock·합성 키 제외를 확인한다.
4. GC-02B에서 Main 전용 고정 `google-calendar-oauth.json` 로더를 구현한다. 버전 1과 승인된 Desktop Client ID를 검증하고, 누락·오류 시 연결을 막는다. 엔드포인트·Mock 활성화와 사용자 토큰은 이 파일의 입력에서 제외한다.
5. Calendar API가 활성화된 Google Cloud 프로젝트, Desktop OAuth Client, 동의 화면, 전용 테스트 사용자·캘린더와 격리 Windows QA 프로필을 준비한다. 실제 OAuth는 별도 승인 후 진행한다.
6. GC-02B 실제 인증·DPAPI, GC-07 전용 캘린더 실사용 QA, GC-08 통합·배포 준비 순서로 진행한다.

## 자원 및 이관 범위

RAM GiB 기준은 소스·Git 제한 없음, 설치·타입·lint·경량 테스트 1.0, Vite·Next.js·단일 브라우저 1.5, Firebase Emulator 2.0, Rust 2.5, 다중 브라우저 3.0, 패키징 4.0이다. 집 PC 드라이브를 별도로 확인한다. 학교 환경의 저장공간 기준은 시스템 드라이브 10 GiB, 빌드 드라이브 30 GiB다.

재개에 필요한 소스, lockfile, 설정 예시 및 계약 테스트는 Git에 있다. 설치된 의존성, 캐시, 운영 프로필, 자격 증명과 머신별 Guardian 작업 등록은 전송 범위에서 제외한다. 실제 OAuth·DPAPI 재현은 집 PC 격리 프로필과 사용자 승인이 필요하다.
