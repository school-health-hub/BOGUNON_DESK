# C안 — Modern Rose Workspace

**추가 디자인 시안 완료 / 사용자 승인 대기 / 제품 코드 적용·패키징 없음**

제품 기준: `479f086ee08df64c43bc7d116e8c577bff214a61`.
작업 브랜치: `codex/desktop-widget-design-refinement`.
C안 렌더링 커밋: `ebcc52c4f1dbf444448b3f4349bcefccddb09873`. 기존 A/B 확정 시안 자료 기준: `bf33350724892f7b476b4bc9a03ccbdc0669de65`.

## 바로 보기

- **[모바일용 위젯 확대·등록/빈 상태 비교 PNG](images-c/C-MOBILE-DETAILS.png)**
- **[전체 Desktop Surface — 등록 상태 PNG](images-c/C-populated-1440x900.png)**
- **[전체 Desktop Surface — 빈 상태 PNG](images-c/C-empty-1440x900.png)**
- **[등록/빈 상태 전체 비교 PNG](images-c/C-COMPARE-1440x1800.png)** — 위: 등록 / 아래: 빈 상태.
- **1024×720:** [등록 상태](images-c/C-populated-1024x720.png) / [빈 상태](images-c/C-empty-1024x720.png)
- **[전체 PNG 6장·결과 JSON·해시 ZIP](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48829927215/artifacts/16545982911)**, 만료 2027. 03. 12. 01:52 KST.
- [기존 A/B 시안](README.md) — 기존 HTML·캡처 도구·PNG·문서는 수정하지 않았다.

## 조합 및 디자인 기준

| 대상 | C안 적용 |
|---|---|
| 디지털 시계 | B안: 큰 시간 숫자, 초·날짜·브랜드는 보조 정보 |
| 오늘의 보건실 | B안: 오늘 일정·남은 업무 핵심 숫자와 D-Day 띠 |
| 월간 달력 | A안: 주별 가로 구분선·일정별 색상 막대. 공통 라운딩·타이포그래피는 B안 |
| 오늘의 보건업무 | B안: 원형 체크·완료 취소선·진행률. 목록 폭을 280px로 확보하고 밀도 개선 |
| Compact Launcher·Dock | A/B와 같은 기존 확정 구성 참조, 디자인 변경 없음 |

공통 Pretendard, 크림 화이트/Soft Rose, B안의 22–26px 모서리, 명확한 숫자 위계와 16px 카드 간격을 사용한다. 별도의 대시보드 배경 패널 없이 네 위젯이 독립 객체로 놓인다.

1440×900에서 시계 248×152, 요약 474×152, 달력 442×454, 업무 280×344 CSS px이다. 빈 업무는 190px 높이의 컴팩트 수동 크기 예시다. 기존 사용자 geometry를 상태에 따라 자동 변경한다는 의미가 아니다. 1024×720에서는 시계·요약 높이와 세로 간격을 조정해 달력·Dock 경계를 확보했다.

업무 목록은 6개를 표시하고 완료 2개를 유지한다. 더 많으면 목록만 스크롤하고 제목·추가·진행률 영역은 유지한다. 빈 상태에도 업무 추가 진입점을 남긴다. 이 동작은 디자인 시안 안에서만 표현했으며 실제 저장 API를 구현하거나 변경하지 않았다.

독립 이동·크기 조절·배치 저장은 기존 제품 계약을 유지해야 한다. 시안 HTML 자체는 정적 배치이며 실제 제품의 이동/리사이즈·저장 검증을 한 것이 아니다. 선택 후 기존 min/max·workArea 투영과 geometry 보존을 검증하며, 기존 사용자의 좌표를 덮어쓰지 않는다.

## 동일 조건과 검증 결과

배경과 합성 데이터는 기존 A/B와 동일하다. 원본 PNG는 1440×900 및 1024×720 CSS viewport, DPR 1, 브라우저 100% 배율이다. 모바일 이미지는 카드 확대·재배치 자료이며 실크기 비교용이 아니다.

- 고정 합성 시각: 2026-12-14 09:41:26.
- 월간 일정 13건, 오늘 3건, 업무 6건 중 완료 2/남은 4, 제출 D-4. 빈 상태는 일정·업무 0/마감 없음.
- [C안만 렌더링한 Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48829927215) **PASS**. 기존 A/B 및 제품 빌드·기존 기능 QA는 재실행하지 않았다.
- 등록·빈 상태 × 두 viewport = **4개 시안 상태 PASS**. 카드 경계, 내용 잘림, 위젯 간·Dock·Launcher 겹침, 가로 넘침, Pretendard 로드와 합성 건수를 검사했다.
- 두 viewport에서 업무 행을 12개로 늘리는 별도 스크롤 스트레스 검사 **2개 PASS**: 마지막 항목 접근과 제목 위치 유지. 이 검사는 DOM 행 복제에 의한 접근성 스트레스이며 실제 업무 건수·업무 저장 검증이 아니다. 기본 PNG는 동일한 6개 업무를 사용한다.
- 캡처를 직접 확인해 주별 구분선, 일정 색상, +2, 완료 표시, 작은 화면과 빈 상태를 검토했다.

모든 이미지에 **Cloud 브라우저 시안 / 실제 Windows 실행 화면 아님**을 표시했다. Windows OS DPI·Electron 합성·실제 이동/크기 조절/저장·Google/BOGUNON 실연동은 **NOT RUN**이다. 브라우저 시안 검사를 실제 Windows 또는 운영 기능 PASS로 간주하지 않는다.

## 보호 범위

CI에서 제품 기준 대비 `src/`, `electron-p0/`, `DESIGN.md`, `package.json`, `package-lock.json`이 동일함을 확인했다. 변경은 C안 독립 문서/HTML/브라우저 캡처 도구/이미지와 읽기 전용 렌더링 workflow에 한정한다. C안 HTML은 제품에서 import하지 않는다.

학교 주소 자동 설정, Google OAuth 프로젝트/Scope/Calendar 양방향 연동, BOGUNON 연결·학교 설정, Compact Launcher, Dock, 우리 보건실 9개 메뉴, 기존 업무 도구와 사용자 데이터는 수정하지 않았다. 실제 프로필·자격증명·캘린더 데이터에 접근하지 않았다. 기존 A/B 모든 파일은 보존했다. main·공개 Release·SIGNAGE는 변경하지 않았다.

사용자 승인 전 실제 제품 코드 반영과 Windows 패키징은 진행하지 않는다.

## 파일·해시

[상세 결과](C-DESIGN-RESULT.json) · [개별 PNG SHA-256](C-SHA256SUMS.txt).
독립 원본: `c.html`, 재생성 도구: `capture-c.mjs`.
ZIP 3506647 bytes / SHA-256 `cd45cdc09b8bbf0abadf58e8464eed09264fa89454ec74192c894d9ab446f0a6`.

| PNG | bytes | SHA-256 |
|---|---:|---|
| [C-populated-1440x900.png](images-c/C-populated-1440x900.png) | 610047 | `c81a72572beed90eebf3cab01170d760ff43100236e39c31c1a2e952879948df` |
| [C-empty-1440x900.png](images-c/C-empty-1440x900.png) | 593302 | `f86994ac3c3f87e04880c532010152453e23406374c2aa3343f339a7ae50b098` |
| [C-populated-1024x720.png](images-c/C-populated-1024x720.png) | 383964 | `50a59b0f4547561b326894d1859ebe2f20e06f5bb0b92b1f286384a6d06d9261` |
| [C-empty-1024x720.png](images-c/C-empty-1024x720.png) | 376896 | `a2afb37c3e8609284cc118749de72a37fb3055619de1570694008861dbe8cc6d` |
| [C-COMPARE-1440x1800.png](images-c/C-COMPARE-1440x1800.png) | 1203325 | `55bb3f7179767a513e17f2fdca4324eb9a60955e05e6447048765d8452c67937` |
| [C-MOBILE-DETAILS.png](images-c/C-MOBILE-DETAILS.png) | 344852 | `6d72881820d8114f2c7e0e342b6e17ed14b476d66dbfeb3de0a8fac8eba10ef7` |
