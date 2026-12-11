# 우리 보건실 Rose UI/UX 최종 개선

기준: c773b028f7d86f3209c8148f97921460853cdec0. 제품 Source: 015b03077d08e1a7260b45a718cdaaa0c71333fe. 브랜치: feature/workspace-rose-final-ui.

## 구현

- 기존 DESK Soft Rose 토큰을 재사용해 연결 전·후, 9개 메뉴, 하위 업무 폼·카드·표·선택 상태·포커스를 통일했다. 계정 연결 성공·정상 상태의 Mint 표시는 유지했다.
- 연결 전에는 중앙 안내, 주/보조 버튼, 8개 비동작 업무 미리보기, 개인 자료 비공유 및 WEB 관리 안내를 제공한다. 실제 계정/학교 연결 상태에 따라 연결 중·만료·오류·연결 재확인 필요를 구분한다. 기존 로그인 호출과 상태 조회만 사용한다.
- 연결 후 학교 자동/마지막 선택과 기존 9개 메뉴를 유지하고 상단 영역을 줄였다. 강사 화면의 제목·월 선택을 한 행으로 정리하고 월별·주별 진행률을 인건비 요약보다 먼저 배치해 작은 창의 초기 본문 공간을 확보했다. 본문 단일 세로 스크롤을 유지하며 긴 계획 표의 중첩 세로 스크롤을 제거했다.
- 강사 관리: 월별/주별 근무시간 진행률, 최근 근무기록 표, 선택 월 인건비·보험료, 예산 Bento 카드, 부족액 강조 및 5개 하위 탭의 시각적 위계를 정리했다.
- 기존 확정/지급 원장 기반 예산과 서버 근무시간 기반 계획·예산을 명확히 구분한다. 후자는 확정 집행액이 아니며 전체 기간 요약과 선택 강사 표의 범위도 표시한다. 기존 값의 표시만 개선했고 계산식·원본 값을 변경하지 않았다.

## 보호

Main/Preload/IPC, 인증·세션, API/BFF, 권한, SQL, 자료 이전 및 개인 저장소는 변경하지 않았다. 강사 계산·정산·출력·날인·XLSX 계약과 WEB 렌더링 분기는 유지했다. 화면 예시 수치는 Windows QA 합성 fixture에만 있다. WEB 저장소, beta.16 일반판, OAuth 심사 후보, main, Release/업데이트 피드는 변경하지 않았다.

## 검증 분류

새 UI에 한정한 집중 테스트와 Windows 실제 Electron 창/격리 합성 프로필 검증이다. 운영 로그인·운영 데이터 조회·수정 또는 실제 서버 CRUD 증거가 아니다. 과거 Windows 17 PASS는 기존 기능의 역사적 근거로 유지하며 새 Source 전체에 자동 승계하지 않는다.

## 제품 파일

- electron-p0/renderer/WorkspaceConnectionCard.tsx
- electron-p0/renderer/DesktopWorkspaceHost.tsx
- school-workspace/instructors/ui/desktop-overview.tsx
- school-workspace/instructors/ui/InstructorWorkspace.tsx
- electron-p0/renderer/DesktopInstructorWorkspace.tsx
- electron-p0/renderer/workspace-rose.css
- electron-p0/tests/workspace-rose-ui.test.tsx

QA 지원: 기존 desktop-starter-preset-qa.yml을 이 브랜치의 화면 검증용으로 축소했고 scripts/qa/workspace-rose-windows.mjs를 추가했다. 제품 Source는 고정하고 controller만 별도 추적한다. electron:p0:build는 타입 검사/렌더러·Main 자산 빌드이며 배포 패키징은 아니다. electron-builder, NSIS/Portable 생성 및 공개 배포는 실행하지 않는다.

## 미실행

실제 운영 인증·운영 서버 CRUD, OS DPI 125%/150%, 다중 모니터 및 학교 PC 새 실행본 검수는 NOT RUN. 사용자 요청대로 다른 실사용 개선사항을 취합하기 전 재패키징하지 않는다.

## 최종 결과 — 2026-12-11

판정: **UI 집중 검증 PASS / 새 실행본 패키징 보류(사용자 지시)**.

| 항목 | 판정 | 근거 |
|---|---|---|
| 연결 상태 표시·버튼 위계·8개 비동작 미리보기 | PASS | 실제 상태별 단위 테스트 및 Windows Electron 조작 |
| 연결 전 메뉴 차단 | PASS | 실제 9개 메뉴 navigation 부재 확인 |
| 900×680, 1280×800 | PASS | 실제 Windows Electron 창; 9개 메뉴와 강사 하위 5개 탭 캡처 |
| 주요 연결 버튼·선택 메뉴 대비 | PASS | 계산된 텍스트/배경 대비 4.5:1 이상 |
| 본문/전역 가로 넘침 및 불필요한 외곽 세로 스크롤 | PASS | 각 메뉴에서 실제 scroll/client 경계 검사 |
| 작은 창 초기 근무시간 진행률 | PASS | 월별 진행률의 실제 화면 좌표 검사; 900px 메뉴도 두 줄로 정리 |
| 강사 근무·예산 표현 | PASS | 기존 계산 결과·서버 summary 값 사용; 최근 기록 표·한도·부족액 표시 |
| Tab 포커스·Escape 복귀 | PASS | 실제 키보드로 dialog 내부 이동 및 DESK 복귀 |
| 집중 테스트 | PASS | 3 files, **21 passed** |
| TypeScript + Electron Production assets | PASS | 실제 존재하는 `npm run electron:p0:build` 실행 |
| diff 검사 | PASS | 고정 Source 사전검사 `git diff --check` |
| lint | NOT RUN | package.json에 독립 lint 스크립트 없음; PASS로 간주하지 않음 |
| 정상 종료 | PASS | actual Electron `app.close()`, normalClose=true; 잔여 PID 개수 검사는 별도 미실행 |
| 운영 Auth/서버 CRUD, 실사용 학교 자료 | NOT RUN | UI 변경만 합성 목적별 IPC fixture로 검증; 운영 데이터 접근 없음 |
| OS DPI 125%·150% / 다중 모니터 | NOT RUN | 창 크기 검사로 대체 판정하지 않음 |
| NSIS·Portable / 설치·제거 회귀 | NOT RUN | 사용자 요청에 따라 재패키징 및 기존 PASS 반복 없음 |

최종 제품 Source: **015b03077d08e1a7260b45a718cdaaa0c71333fe**. 최종 QA controller: **51e157e75ff1e8605ed7add5bfc7e9dfac1ef65e**.
[Windows Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48732980225)
/ [PNG·결과 JSON·SHA256SUMS Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48732980225/artifacts/16496206726).

Artifact: `DESK-Rose-UI-48732980225`, 4513576 bytes.
ZIP SHA-256: `67d60493771016050139af9d9bdadde6aec9194220e1f06eae13b1a4462110a9`.
만료: **2027. 01. 10. 16:04:31 KST**. 개별 원본 PNG/JSON 해시는 Artifact의 `SHA256SUMS.txt`에 있다. 토큰·프로필 DB·실제 개인정보·실행 파일은 이 UI 증거 Artifact에 포함하지 않았다.

### 실제 화면 인덱스

아래 JPEG는 최종 Windows Electron 창의 합성 자료 화면이다. 임의 UI 합성 이미지나 운영 서버 검증 증거가 아니다. 원본 PNG와 메뉴별·하위 탭별 캡처는 위 Artifact에 있다.

| 대표 화면 | 1280×800 | 900×680 |
|---|---|---|
| 연결 전 안내 | [화면](assets/workspace-rose-final-ui/disconnected_1280.jpg) | [화면](assets/workspace-rose-final-ui/disconnected_900.jpg) |
| 근무시간 진행률 | [화면](assets/workspace-rose-final-ui/instructor_1280.jpg) | [화면](assets/workspace-rose-final-ui/instructor_900.jpg) |
| 근무계획·예산·표 | [화면](assets/workspace-rose-final-ui/budget_1280.jpg) | [화면](assets/workspace-rose-final-ui/budget_900.jpg) |

![900×680 근무시간 카드](assets/workspace-rose-final-ui/instructor_900.jpg)
![900×680 계획·예산 표](assets/workspace-rose-final-ui/budget_900.jpg)

## 발견·수정한 표시 결함

초기 공통 메뉴는 작은 창에서 세 줄을 차지했고, 공유 폼 스타일의 높은 CSS specificity 때문에 월 조회 패널의 패딩이 남았다. 초기 화면의 월별 진행률 위치가 y=631.34로 측정되어 900×680 검사에서 FAIL했다.
[실패 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48732378644)는 보존했다.

900px에서도 실제 레이블이 들어가는 5열·2줄 메뉴를 적용하고, 월 조회 패널·근무 현황의 우선순위와 패딩을 수정했다. 검사 기준을 완화하지 않고 동일 좌표 조건에서 최종 PASS했다. 계산·조회·저장 코드는 변경하지 않았다.

초기 검증 지원 코드의 Testing Library 옵션 타입 오류, 도장 조회 fixture 경계 및 검사 순서 오류는 QA 코드에서 수정했다. 운영 인증 실패나 제품 계산 결함으로 분류하지 않았다.

## 원격 보존 및 다음 실행

이 보고서와 대표 화면은 같은 기능 브랜치에 정상 push한다. 보고서 커밋은 제품 Source를 바꾸지 않는다. Git 객체 API의 expected SHA 확인 후 fast-forward ref 갱신을 사용하며 force push는 하지 않는다. 로컬 checkout이 없는 작업 방식이므로 로컬 working tree clean을 측정했다고 주장하지 않는다.

확인한 보호 ref: main `b44c6c64995738af13a969352b4ccdac87af16e9`, beta.16 일반판 `76afabfd0d0b8a671cbdd27f592f27eec3d1eb40`, OAuth 심사 후보 `a0e9486e8b702abf74826e42821aadf6c91c3a54` 모두 기존 SHA와 일치했다.

다른 실사용 개선사항 취합 전 새 NSIS·Portable 생성은 진행하지 않는다. 실제 학교 계정 연결 재시험, WEB 배포, 운영 SQL, 공개 Release 및 main 병합은 수행하지 않았다.
