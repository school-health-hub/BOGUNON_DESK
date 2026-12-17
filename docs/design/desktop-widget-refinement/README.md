# Desktop Widget Design Refinement — A/B 디자인 선택

**디자인 시안 완성 · 사용자 선택 대기 · 제품 코드 적용/패키징 안 함**

제품 기준: `479f086ee08df64c43bc7d116e8c577bff214a61` / `codex/school-address-autofill-20261212`.
작업 브랜치: `codex/desktop-widget-design-refinement`. 렌더링 기준 커밋: `3d9a6917a142f5ed935ac7a5b7e5f2cf6cc138b2`.
기존 Cloud 인계 문서와 이력을 보존하고 그 뒤에 디자인 파일만 추가했다.

## 먼저 볼 이미지

- **[모바일용 A/B 세부 비교 PNG](images/MOBILE-DETAILS.png)** — 네 위젯을 나란히 확대. 열 너비에 맞춘 확대이며 실크기 비교가 아니다.
- **[등록 상태 A/B 전체 비교 PNG](images/COMPARE-populated-1440x1800.png)** — 위쪽 A / 아래쪽 B, 각 1440×900 원본.
- **[빈 상태 A/B 전체 비교 PNG](images/COMPARE-empty-1440x1800.png)**.
- **[전체 PNG 9장·검사 결과·SHA-256 ZIP](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48828109780/artifacts/16545647414)**. Artifact 만료: 2027. 03. 12. 01:43 KST. 아래 개별 PNG는 Git 브랜치에도 보존했다.

| 상태 | A · Compact Rose | B · Modern Rose Bento |
|---|---|---|
| 일정·할 일 등록 / 1440×900 | [PNG](images/A-populated-1440x900.png) | [PNG](images/B-populated-1440x900.png) |
| 빈 일정·할 일 / 1440×900 | [PNG](images/A-empty-1440x900.png) | [PNG](images/B-empty-1440x900.png) |
| 작은 화면 / 1024×720 | [PNG](images/A-populated-1024x720.png) | [PNG](images/B-populated-1024x720.png) |

## A/B 차이

| 항목 | A · Compact Rose | B · Modern Rose Bento |
|---|---|---|
| 방향 | 낮은 카드와 촘촘한 업무 목록 | 더 큰 시간 숫자와 비대칭 정보 구성 |
| 시계 | 280×142, 시간 54px, 날짜·브랜드 보조 | 248×152, 시간 60px, 시간 중심의 독립 카드 |
| 오늘의 보건실 | 442×142, 일정·남은 업무·D-Day 3열 | 474×152, 두 핵심 숫자와 별도 D-Day 띠 |
| 달력 | 왼쪽 442×454, 구분선과 색상 막대 | 오른쪽 474×430, 넓은 날짜 셀과 옅은 일정 칩 |
| 할 일 | 오른쪽 280×354, 라운드 사각 체크 | 왼쪽 248×344, 원형 체크와 간결한 행 |
| 모서리 | 공통 18px 중심 | 역할별 22–26px |
| 빈 할 일 예시 | 190px 높이 | 208px 높이 |

위 수치는 1440×900 디자인 시안의 CSS px이다. 빈 상태의 낮은 할 일 카드는 **사용자가 수동으로 작게 조절한 예시**이며 상태 변경 시 저장 높이를 자동 변경한다는 제안이 아니다. 기존 사용자의 배치·크기·설정은 수정하지 않았다. 픽셀 시안과 실제 제품의 grid 단위는 동일한 계약이 아니므로, 선택 후 기존 min/max와 workArea 투영 규칙에 맞춰 검증해야 한다.

## 공통 디자인 규칙

- 기존 DESIGN.md와 위젯 소스의 Pretendard·Soft Rose/크림·Rose-700·네이비 잉크를 재사용했다. 본문 13px, 보조 12px, 제목 14px, 달력 날짜 A14/B15px, 시계에만 큰 숫자를 사용한다.
- 카드 사이 기본 간격 16px. 한 겹의 밝은 rim, 낮은 접촉 그림자와 로즈/모브 ambient shadow로 개별 객체를 구분한다. 전체 바탕화면을 감싸는 패널은 없다.
- 오늘 날짜는 숫자·채움으로, 일정 종류는 색상과 범례로 구분한다. 14일 일정 3건은 한 제목과 **+2**로 표시한다. 긴 제목의 전체 문자열은 title에 남겼다. 실제 선택일 목록/편집은 추후 기존 컴포넌트를 재사용하며 이 시안에 새 API는 없다.
- 완료 업무 2건을 취소선·체크로 유지하고 6개 중 2개 완료 / 33%를 표시한다. 목록이 없어도 추가 진입점을 표시한다. 실제 저장·완료 처리 코드는 재개발하지 않았다.
- Dock과 196×40 Compact Launcher는 양쪽에 동일한 **현행 구성 참조**로 표시했다. 기존 기본 아이템 순서·이름을 참고한 단순 HTML 표현이며, 실제 컴포넌트의 픽셀 일치 검증이나 신규 디자인 승인이 아니다. 두 제품 컴포넌트는 수정하지 않았다.
- 배경은 두 안에 동일한 독자 제작 중립색 합성 배경을 사용했다. 다른 앱의 코드·스크린샷·자산을 복제하지 않았다.

## 합성 데이터와 검증 경계

모든 이미지에 **Cloud 브라우저 시안 / 실제 Windows 실행 아님**을 표시했다.

- 날짜·시간 고정: 2026-12-14 09:41:26. 실제 촬영일/운영 자료로 오인하지 않도록 표기했다.
- 등록 상태: 월간 일정 13건, 오늘 일정 3건, 업무 6건(완료 2/남은 4), 12월 18일 제출 D-4.
- 빈 상태: 일정·업무 0, 마감 없음. 연결됨 표시는 합성 연결 상태이며 실제 Google 인증 결과가 아니다.
- Ubuntu GitHub Actions의 실제 Chrome/Playwright 렌더링. 1440×900 A/B 등록·빈 상태 4개 + 1024×720 A/B 등록 상태 2개 = **6개 브라우저 시안 상태 검사 PASS**.
- 기존 Pretendard 로드, 4개 독립 카드, 35개 날짜 셀/오늘 한 칸, 실제 합성 업무·완료 수, 카드 경계·카드 간 겹침·Dock/Launcher 충돌·내용 잘림·외곽 가로 넘침을 검사했다. 캡처 후 눈으로도 확인했고 A안 +2 문구 줄바꿈과 B안 여백을 수정했다.
- DPR 1, 브라우저 배율 100%. **Windows OS DPI, 실제 모니터 workArea, Electron 투명 합성·클릭 투과, 이동/리사이즈·배치 저장, Google/BOGUNON 실연동은 NOT RUN**. 시안 검사 PASS를 제품 기능 QA PASS로 승계하지 않는다.

[브라우저 렌더링 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48828109780) · [상세 결과](DESIGN-RESULT.json) · [개별 이미지 SHA-256](SHA256SUMS.txt).

## 제품 보호

CI에서 기준 Source 대비 `src/`, `electron-p0/`, `DESIGN.md`, `package.json`, `package-lock.json`의 diff가 없음을 확인했다. 새 의존성은 일회성 CI 임시 폴더의 브라우저 도구뿐이며 제품 lockfile을 변경하거나 제품 npm install/build를 실행하지 않았다. 별도 HTML은 제품에서 import하지 않는다.

학교 주소 자동 설정, Google OAuth 프로젝트/Scope·Calendar 기능, BOGUNON 연결·학교 초기 설정, Compact Launcher·Dock, 우리 보건실 9개 메뉴, 기존 업무 도구와 개인 데이터는 기준 제품 그대로다. 프로필·토큰·실제 업무 자료에 접근하지 않았다. SIGNAGE는 이 작업과 별도다.

**사용자가 안을 선택하기 전 제품 반영·Windows 패키징·main 병합·공개 Release는 진행하지 않는다.** 선택 후에도 기존 사용자 geometry를 덮어쓰지 않고 신규/명시적 기본 배치에만 승인된 투영을 검토한다. 최종 구현이 완료되면 학교 주소 자동 설정과 함께 한 번의 통합 패키징으로 이어간다.

## 생성 파일 및 무결성

PNG 9장, DESIGN-RESULT.json, SHA256SUMS.txt. 원본 시안은 index.html, 재생성 도구는 capture.mjs이다.
Artifact ZIP: 6176602 bytes / SHA-256 `a21962479deacce73a3c743e24f441fb08fdd028d134a82d0921e4006f6af62b`.

| PNG | 크기(bytes) | SHA-256 |
|---|---:|---|
| [A-populated-1440x900.png](images/A-populated-1440x900.png) | 637746 | `861193df8469840068663b3c5028c3cf2edc083991ab0ff60f505d7c99476806` |
| [A-empty-1440x900.png](images/A-empty-1440x900.png) | 618895 | `6b6ffef79b2c9abe89c4bacf699ed370e355b7184eb3a2d8ffc4c4d04488896c` |
| [B-populated-1440x900.png](images/B-populated-1440x900.png) | 619797 | `4e155dc73b7f4e90db0316f3e509f50a7afe7ed4b6c876e3dc100f43fe538f82` |
| [B-empty-1440x900.png](images/B-empty-1440x900.png) | 608157 | `644b262a352d6a0b9bd5e88b32c948b2642c938985dff7ca5370aedd81f14d9d` |
| [A-populated-1024x720.png](images/A-populated-1024x720.png) | 412842 | `f545c67f2b845a94852ed0df72b65eea17216d8388e0a1a7882a7a3ec2621330` |
| [B-populated-1024x720.png](images/B-populated-1024x720.png) | 379507 | `e134e716607169ade414f9a4a0e3a84e1f687d22340e83f090fb57846ffaa146` |
| [COMPARE-populated-1440x1800.png](images/COMPARE-populated-1440x1800.png) | 1256314 | `c1871c1922c1ae273a1575bd9953e06cc92e4ad82fb9e360cb6b8ffd75445e89` |
| [COMPARE-empty-1440x1800.png](images/COMPARE-empty-1440x1800.png) | 1226009 | `0625c046caafe487b19357fe860506f41fc8ac9b6af4aa1b5af89663bda5a606` |
| [MOBILE-DETAILS.png](images/MOBILE-DETAILS.png) | 429210 | `1e644eb63b186c38d3e3166fe81f1c574131b84358cc1fe83e0a38caa2a9606b` |
