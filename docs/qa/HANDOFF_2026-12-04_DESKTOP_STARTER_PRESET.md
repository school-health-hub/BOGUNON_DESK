# Desktop Starter Preset 학교 PC → 집 PC 인계

기준 시각은 2026-12-04 16:00 KST(사용자 지정)이다. 학교 Windows PC의 F: ACL 격리 프로필에서 Portable을 검수했다. 제품 판정은 **CONDITIONAL**이다.

## Git과 기존 검증

- 저장소 `school-health-hub/BOGUNON_DESK`, 브랜치 `codex/desktop-starter-preset`.
- 검수 제품 `be8bdee5822a68060d268afe96cf20b4a2a83e56`. 패키징 및 인계 문서 이전의 원격 기준 `e7dbdea091e20c238cf63a5b6ed5c1bb0f1e73e7`. 인계 커밋은 이 문서만 추가한다.
- 집중 테스트 36건, TypeScript, diff 검사, 화면 높이별 배치 계산은 기존 PASS. 인계 중 재실행하지 않았다.
- 신규 프로필 기본 위젯 6개와 Dock, 기존 위젯의 선택적 기본 배치, 미리보기·취소·저장, 빈 상태 추가 버튼까지 구현됐다. 기존 배치를 자동 초기화하지 않는 계약은 구현됐으며 기존 사용자 프로필의 업그레이드 검증은 NOT RUN이다.

## 학교 현장 결과

| 항목 | 결과 |
|---|---|
| 신규 프로필에서 계정 미연결로 Desktop Palette 시작, 위젯 6개 및 Dock 표시 | PASS |
| Dock에서 빠른 메모 열기, 합성 메모 저장 | PASS |
| 시계를 숨긴 사용자 배치에서 기본 배치 미리보기 및 취소, 숨김 상태 복원 | PASS |
| 기본 배치 적용 및 완료, 배치 파일 생성 | PASS |
| Google 미연결 상태에서 DESK 로컬 일정 및 할 일 저장 | PASS |
| 재시작 후 배치 복원, 기존 사용자 프로필 업그레이드 | NOT RUN |
| 해상도·Windows 배율별 잘림, 혼합 DPI, 모니터 연결 변경 | NOT RUN |

최초 안내 뒤에 업무 창 및 흐림 배경이 보였다. 별도 QA Palette가 함께 떠 있어 겹침 판정은 보류했다. 빠른 메모 초기 카드에 세로 스크롤이 보였으며 작은 화면의 입력 영역과 저장 상태 가시성은 미검증이다.

## 집 PC에서 구현할 승인 범위

1. Windows 바탕화면 위에 독립 시작 안내창만 표시한다. 뒤의 전체 업무 창과 전체 화면 흐림 효과를 제거한다. 계정 연결 선택은 유지한다. 완료·건너뛰기 후 Palette와 Dock을 표시한다. 업무 창은 사용자가 Dock에서 필요할 때 연다. 이후 실행에는 저장된 배치를 사용한다.
2. 기본 위젯은 날짜·시계, 월간 캘린더, 오늘 일정, 할 일 4개로 구성한다. 빠른 메모와 업무 폴더는 Dock 접근을 유지한다. 기존 위젯을 편집에서 다시 추가할 수 있게 한다.
3. Soft Rose Glass · Bento Workspace를 유지하고 우측 중심으로 배치한다. 좌측·중앙 업무 공간을 확보하고 간격·크기, Windows 작업 영역, Dock 충돌 및 상시 최상위 동작을 검토한다. 기존 사용자 배치를 보호한다.
4. 변경 영역만 집중 검증한 뒤 Cloud에서 검수 Portable을 준비한다. 신규 격리 프로필, 재시작, 기존 프로필 업그레이드, 단일 Palette, 작은 화면 및 지원 DPI를 확인하고 캡처를 통합 설계방에 보고한다. 학교 실사용 프로필을 복사하거나 사용하지 않는다.

## 재개 및 증거

기존 집 PC 작업공간의 변경을 먼저 확인한다. 새 체크아웃이 필요하면 아래 명령은 별도 빈 경로에서 수행한다.

```powershell
git clone --single-branch --branch codex/desktop-starter-preset https://github.com/school-health-hub/BOGUNON_DESK.git BOGUNON_DESK-starter-handoff
git -C BOGUNON_DESK-starter-handoff rev-parse HEAD
git -C BOGUNON_DESK-starter-handoff merge-base --is-ancestor be8bdee5822a68060d268afe96cf20b4a2a83e56 HEAD
git -C BOGUNON_DESK-starter-handoff status --short --branch
```

- Windows Actions [실행 47280282811](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47280282811), [암호화 Artifact 15816550013](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47280282811/artifacts/15816550013). 만료 2026-12-11 15:36:47 KST. 승인된 GitHub 인증이 있는 환경에서 `gh api repos/school-health-hub/BOGUNON_DESK/actions/artifacts/15816550013`으로 만료를 확인한다.
- 학교 PC에서 두 차례 GCM 인증과 ZIP·Portable 해시 검증을 완료했다. 다운로드 Artifact ZIP SHA-256 `3f6a9710afc688855010080dad23b97bcd1f61fcf0e27488d14ce39cc10fdd1e`. Portable SHA-256 `8f37a313eeb57853dbd7e85da12ecabc2956233fff48caee6bbe6a43be9a3113`.
- 과거 후보 재현이 필요한 경우에만 Artifact의 `CANDIDATE.json`, 암호문 체크섬 및 위 해시를 대조한다. 고정 해시가 다른 이전 래퍼는 사용하지 않는다. 현재 브랜치의 `scripts/qa/google-oauth-stream-decrypt-01.mjs`와 이 후보용 학교 로컬 래퍼가 복호화 근거다. 기존 암호는 사용자 보안 입력으로만 제공하며 집 PC 복호화는 미검증이다.
- 검수 Portable, 실행 래퍼, 검증 결과 및 배치 파일은 학교 F: 비공개 경로에 보존한다. 시작 안내·기본 배치·Dock 메모 화면은 기존 Codex 채팅의 실제 도구 캡처에 있다. 학교 QA 경로에서 별도 PNG/JPG를 찾지 못했다. 원본 화면의 PC 간 접근 및 이전은 미검증이다. 공개 Git에는 문서만 보존한다.

## 출시 트랙 보호

- WEB-01은 홈페이지·정책·연락처·빌드·주소 연결 PASS로 인계됐다. Vercel Authentication 유지. 독립 저장소 BLOCKED, 외부 공개 및 Google 도메인 인증 대기. 배포 식별자 `dpl_7cGEjf5EksrZmv8wVxTSA4yfV82P`.
- OAuth 후보 `codex/google-oauth-review-prep-01`의 Scope, 정책 링크 후보, AI 전달 정적 확인, 영문 설명, 영상 시나리오 작업을 재사용한다. 개인정보 삭제 처리, 후보 테스트·패키징, Google Auth Platform 설정 확인이 잔여다. 심사 신청 BLOCKED.
- beta.15 공개판과 beta.16 Draft를 유지하고 자동 업데이트 피드 및 main을 보호한다. 이번 기능의 beta.17 반영은 별도 결정이다. MSIX Store는 독립 출시 트랙이다.
- 출시 현황은 사용자 인계 기준이다. 이번 종료 작업에서 재검증하거나 변경하지 않았다.
