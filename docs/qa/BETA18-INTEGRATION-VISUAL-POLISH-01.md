# BETA18-INTEGRATION-VISUAL-POLISH-01

2026-12-13 KST. Branch: integration/beta18-sudari-newsletter.
기준 검수 Source: 9a466befb6cce4565ce16836aa7f55566f5e2851 / 기준 HEAD: 4544a1aa20bed58af67d15d9320ed4f16f1cf871.

## UI 보완 내용과 원인

### SUDARI

화면 검사 중 DOMRect의 프로토타입 너비/높이를 spread 복사로 누락하는 새 helper 결함도 발견해 명시적 필드 읽기로 수정하고 회귀 검사를 추가했다. 일반 객체 검사와 실제 DOM 경계 검사를 구분했다.

기존 메뉴 배치는 높이 365px 전체가 들어가는 빈 영역을 찾았기 때문에 우측 위젯과 Dock 사이에서 멀리 떨어진 왼쪽 영역으로 이동했다. 새 placeSudariPanel은 캐릭터와의 거리를 우선 고려하고, 위젯·Dock·Launcher·편집 도구 및 viewport 안쪽 여백을 침범하지 않는 크기를 선택한다. 필요한 경우 팝업 내부만 스크롤한다. 공간이 매우 작을 때에는 안전한 대체 위치를 찾으며, 캐릭터 자체를 일시적으로 덮는 대체 영역도 사용할 수 있지만 위젯·Dock은 피한다. 캐릭터/위젯 위치를 저장하거나 변경하는 방식이 아니다.

PNG 9종·기본 160 높이·100~240 설정 범위는 그대로다. ‘160 DIP’ 표시만 ‘기본의 100%’와 ‘크기 저장’으로 바꾸고 슬라이더 접근성 설명도 같은 사용자 표현으로 제공한다. 기존 저장 숫자와 Main 검증은 변하지 않았다.

Compact Launcher는 이전 합성 fixture에서 school-systems 위젯 및 electronSchoolShortcuts bridge를 모두 생략해 표시되지 않았다. fixture에 기존 스키마의 12×2 Launcher 문서와 개인정보 없는 preload 응답을 추가했다. 실제 Launcher/학교 주소/프로필/기본 배치 제품 코드는 수정하지 않았다.

### NEWSLETTER 제작 방식

빈 상단 버튼 화면 대신 두 개의 설명형 Rose 선택 카드를 제공한다.
- AI 완성 이미지: 외부 AI에서 제작한 A4 1장·카드뉴스 7장을 원본으로 관리·검토·승인·출력.
- 템플릿 직접 편집: 원고 작성·AI 원고 지원·삽화·Scene/SVG 디자인 편집.

선택 후에는 작은 제작 방식 전환 도구만 표시한다. 기존 pending에 따른 전환 차단과 열린 편집기 상태는 유지한다. 새로운 이미지 생성 API나 자동 문서 변환은 추가하지 않았다.

### 완성 이미지 관리

- 상단: 제작 월·새 프로젝트·저장 프로젝트 선택·불러오기·저장.
- 왼쪽: A4/표지/본문 6장의 작은 페이지 목록과 승인 상태. 필요한 경우 목록 내부 스크롤. 실제 캡처에서 발견한 승인 문구 이탈은 행 높이/줄높이를 명시하고 목록에는 짧은 승인 상태만 표시하여 정리한다. 버전 번호는 선택 페이지 헤더/비교 도구에 유지한다.
- 본문: 선택 페이지·현재 승인 상태·원본 보기·이전 버전 선택/복원·현재/이전 이미지 비교.
- 하단: PNG/PDF 출력 버튼과 저장·실패 안내. 미승인 출력은 기존 조건으로 차단.
- SHA·해상도·바이트 수는 접을 수 있는 원본 정보 영역으로 이동.
- 브라우저 기본 파일 입력을 숨기고 키보드로 조작 가능한 ‘PNG 파일 선택’ 버튼으로 기존 input을 연다.

이미지 미리보기는 object-fit:contain으로 비율을 유지한다. 화면 축소 표시만 바뀌고 원본 bytes·검사·SHA·승인·복원·출력 함수는 그대로다. UI return 이전의 기존 처리 로직은 file input ref를 제외하고 기준과 동일함을 대조했다. 원본 크기 보기와 기존 SurfaceDialog를 유지한다.

## 보호·증거 재사용

기준 HEAD 이후 Main·preload·protocol·builder·제품 버전·PDF/Zod 번들·Main 저장소·UpdateWorkGuard 공통 코드·Task/Calendar/D-Day·Google OAuth·계정 설정·캐릭터 에셋·Skill Master 렌더링에 변경이 없는지 CI git diff로 검사한다.

기존 24 PASS 중 backend/공통 guard 23건은 변경되지 않은 범위의 기존 증거로 재사용한다. 완성 이미지 UI의 선택 파일/닫기/UpdateWorkGuard 검사 1건은 이번 UI 변경 범위에 포함해 재실행한다.

기존 Main/preload 173개 emitted runtime·matcher 검사와 PDF/Zod 격리 실행은 관련 파일/빌드 경로가 그대로이므로 재사용한다. Renderer 자체는 변경됐으므로 새로 빌드·실행한다. ASAR나 Windows EXE를 만들었다는 뜻이 아니다.

기존 증거: [통합 보고서](BETA18-SUDARI-NEWSLETTER-INTEGRATION-01.md), [원래 8장 갤러리](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/README.md).

## 검수 해석과 남은 범위

Cloud Windows runner의 Chrome에서 실제 제품 React Palette/NewsletterStudio를 실행한다. 업무·학교·preload·PNG·출력 응답은 합성 데이터다. 전후 비교를 위해 Palette 합성 날짜를 기존 2026-12-12로 고정했다.

화면 경계는 브라우저 viewport 기준이다. 실제 Electron 투명 창·OS 작업표시줄·DPI·다중 모니터·네이티브 파일 선택·실제 AI/서버·OS 출력 및 설치/업데이트는 NOT RUN이다. viewport 검사를 OS workArea 또는 Windows 네이티브 PASS로 표시하지 않는다.

이번 UI 범위 이후 신규 기능/전면 디자인 확대 없음. 사용자 최종 시각 승인 전 Windows 패키징·설치·공개 Release·운영 업데이트·main 병합은 HOLD.

## 최종 실행 결과

- 최종 제품/검증 Source: `28d7e77af3824d7092ca79d105958356d110544e`.
- 캡처 증거 보존 HEAD: `2b116fc0de6aaac1b80279e3649ef73ab227dab3`. 이후 문서 보존 커밋은 제품 코드를 변경하지 않는다.
- [최종 Actions 48991797210](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48991797210): SUCCESS.
- Renderer strict TypeScript, 테스트 TypeScript, 실제 공백 검사, 보호 파일 diff 및 Production Renderer build: PASS.
- 집중 검사 **7 PASS / 3 files**: 팝업 배치 4건, 제작 방식/완성 이미지 UI 2건, 기존 pending/업데이트 보호 1건.
- 실제 제품 Renderer PNG **17장**. Palette 1440×900·1280×800·900×680에서 메뉴/설정 6개 경계 검사와 Launcher 표시 확인. 팝업은 캐릭터와 8~23.25px 간격이며 위젯·Dock·Launcher·viewport 경계를 피한다.
- NEWSLETTER 1280×800·900×680에서 관리·비교·승인 화면 6개 경계 검사: 본문 높이 688/568px, 출력 버튼 접근 가능, 가로 넘침 및 목록 내 제목/상태 문구 이탈 차단, 이미지 contain 유지. 원본 확대 보기 및 미승인 출력 차단 확인.
- 대표 화면을 직접 검토했다. 이전 중간 실행의 자동 검사 통과 후 발견한 목록 승인 문구 넘침은 최종 후보에서 수정하고 카드 내부 경계 검사도 추가했다. 이전 실패/중간 캡처는 삭제하지 않았다.

[최종 17장 갤러리](beta18-integration/28d7e77af3824d7092ca79d105958356d110544e/README.md)

### 수정 전후

| 화면 | 수정 전 | 수정 후 |
|---|---|---|
| 수다리 메뉴 | [기존](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/02-sudari-menu.png) | [1440](beta18-integration/28d7e77af3824d7092ca79d105958356d110544e/P02-near-menu-1440.png) |
| 수다리 설정 | [기존](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/03-sudari-preferences.png) | [900](beta18-integration/28d7e77af3824d7092ca79d105958356d110544e/P03-near-preferences-900.png) |
| 제작 방식 | [기존](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/04-newsletter-choice.png) | [1280](beta18-integration/28d7e77af3824d7092ca79d105958356d110544e/N01-method-cards-1280.png) |
| 이미지 관리 | [기존 전체 페이지](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/05-finished-eight-pages.png) | [1280](beta18-integration/28d7e77af3824d7092ca79d105958356d110544e/N02-compact-manager-1280.png) |
| 버전 비교 | [기존](beta18-integration/9a466befb6cce4565ce16836aa7f55566f5e2851/06-replacement-comparison.png) | [900](beta18-integration/28d7e77af3824d7092ca79d105958356d110544e/N03-version-comparison-900.png) |

기존 관리 화면은 긴 전체 페이지 캡처이고 수정 후는 고정 viewport 캡처이므로 이미지 높이를 동일 조건으로 오인하지 않는다.

### 검수 Artifact

[16623418616](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48991797210/artifacts/16623418616), 2,520,648 bytes. 실행본이 아니라 PNG·JSON·검증 로그 묶음이다.

SHA-256: `fbb089cefee9d72adc66e24daf65c2f64002f9c08eea6682d0f6a0af2eb45962`

만료: **2027-01-12 00:31:56 KST**. Git에 보존한 갤러리는 Artifact 만료와 별개로 유지한다.

## 실제 변경 파일

- `electron-p0/renderer/palette/sudari/placement.ts`
- `electron-p0/renderer/palette/sudari/Sudari.tsx`
- `electron-p0/renderer/palette/sudari/sudari.css`
- `src/newsletter/NewsletterStudio.tsx`
- `src/newsletter/finished/FinishedNewsletterStudio.tsx`
- `src/newsletter/finished/finished-newsletter.css`
- `electron-p0/tests/beta18-visual-polish.test.tsx`
- `electron-p0/tests/sudari-panel-placement.test.ts`
- `scripts/qa/beta18/palette.mjs`
- `scripts/qa/beta18/newsletter.mjs`
- `.github/workflows/beta18-integration.yml`

그 외 변경은 캡처·검증 로그·이 보고서 등 QA 증거다. 제품 수정 6개 파일과 검사/fixture/workflow 5개 파일을 구분한다.

## 브랜치 보호 및 최종 판정

최종 확인 시 beta.17 `cce545a90c75c54891f8ed285b129ceb4c7df174`, SUDARI `100a20d598a1507fed9d9ee1a9d316159b9e6710`, NEWSLETTER `5956077299a54ead1f4635ecdb9cb9cea8a0ac3f`로 기존 기준과 동일하다. 이번 작업은 통합 브랜치만 갱신했다.

**Cloud UI 보완 및 집중 검증 완료 / 사용자 최종 시각 승인 대기.** 실제 Windows 네이티브 검증은 NOT RUN이며 패키징·설치·공개 Release·운영 업데이트·main 병합은 HOLD한다. 추가 기능/전면 디자인 변경은 진행하지 않는다.
