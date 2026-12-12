# AI 완성 이미지 제작 경로 — 구현 및 실제 출력 검증

- 브랜치: `feature/newsletter-final-integration`
- 승인 계획: `e23ed12c1f96b749166c912a50333605180ba9c3`
- **검증한 제품 Source: `6cbe7b339cf70e89a61a61972de56ada62c5fb7c`**. 이후 증거 문서 커밋은 제품 코드를 변경하지 않습니다.
- 상태: **IMPLEMENTED / 집중 검증 PASS / beta.18 통합 검토 후보**. PR·병합·패키징·배포는 하지 않았습니다. beta.17 및 main은 변경하지 않았습니다.

## 사용자 경험과 보존 계약

제작소에서 ‘AI 완성 이미지로 제작’과 ‘템플릿에서 직접 편집’을 선택합니다. 기존 Scene 문서를 변환하거나 초기화하지 않습니다. 작성 중인 작업이 있으면 제작 방식 전환을 막습니다. 평면 PNG의 글자 직접 편집은 제공하지 않으며, 수정 이미지를 해당 페이지의 새 버전으로 가져오도록 안내합니다. 이 기능은 외부 Skill 등에서 만든 완성 결과물을 관리하며 이미지 생성 API를 호출하지 않습니다.

제작 월을 정하고 PNG 파일을 A4·표지·본문1~6에 명시적으로 대응시킵니다. 페이지별 원본 보기, SHA·크기 확인, 교체, 이전 버전 비교와 복원, 명시적 승인, 저장 및 다시 열기를 제공합니다. 복원은 과거 원본을 새 버전으로 등록하고 재승인을 요구합니다. 과거 승인 이력은 남습니다. 한 장 교체 시 다른 7장의 바이트·SHA·승인은 유지됩니다.

Main 프로세스가 검증·승인·파일 관리를 담당합니다. 원본은 `userData/work-data/finished-newsletters` 아래 별도 저장소에서 SHA 기반 불변 파일로 보관합니다. 기존 Scene 프로젝트 형식과 삽화 가져오기 저장소는 그대로입니다. 각 변경은 자동 저장되고 ‘저장’은 원본의 무결성과 영속 상태를 확인합니다. 선택했던 외부 원본 폴더가 없어져도 앱 관리 사본으로 복원됩니다. Issue #37의 기존 삽화 재연결 기능을 중복 구현하지 않았습니다.

## 형식과 출력

- 정적 PNG만 지원: 서명·청크 CRC·실제 디코딩·해상도·비율을 검사합니다. JPEG 위장 파일, 손상 파일, APNG를 거부합니다.
- 페이지당 12 MiB, 현재 8장 합계 32 MiB, 가로·세로 64~8192px 및 총 33,554,432픽셀 이하. A4 세로 비율 또는 카드 정사각 비율에서 2% 오차까지 허용합니다. 버전은 페이지당 최대 256개입니다.
- PNG 출력은 승인된 저장 원본 바이트를 그대로 복사합니다. 자르기·재조립·확대 렌더링을 하지 않습니다.
- PDF는 기존 의존성 `pdf-lib`를 Main에서 사용하여 원본 PNG를 비례 배치합니다. A4는 A4 용지, 카드는 정사각 페이지이며 필요한 경우 여백을 두고 잘라내지 않습니다. Scene 렌더러 및 기존 Renderer 전용 PDF 합성 클래스는 사용하지 않습니다.
- A4 PNG/PDF는 A4 승인, 카드 PNG7/PDF는 카드 7장 모두의 승인이 필요합니다. Renderer 버튼뿐 아니라 실제 Main IPC에서도 차단합니다.

## 실제 화면 및 출력 증거

모든 입력은 개인정보 없는 **합성 QA 도형 이미지**입니다. 아래 이미지는 디자인 품질 승인용 AI 작품이 아닙니다. 실제 제품 UI·원본 보존·출력 경로의 증거입니다.

| 화면 | 증거 |
|---|---|
| 제작 방식 선택 | [화면](00-choice.png) |
| A4·표지·본문 파일 등록 | [화면](01-registration.png) |
| 실제 네이티브 승인 확인 | [화면](02-native-approval.png) |
| 8페이지 관리 | [화면](03-eight-pages.png) |
| 페이지 교체·이전 버전 비교 | [화면](04-version-comparison.png) |
| 승인 후 출력 | [화면](05-approved-outputs.png) |
| 프로세스 종료·재실행 후 복원 | [화면](06-reopened.png) |
| 기존 Scene 편집기 | [화면](07-existing-editor.png) |

실제 출력 PNG 8장: [A4](outputs/newsletter-a4.png), [표지](outputs/01-card-cover.png), [본문1](outputs/02-card-topic-1.png), [본문2](outputs/03-card-topic-2.png), [본문3](outputs/04-card-topic-3.png), [본문4](outputs/05-card-topic-4.png), [본문5](outputs/06-card-topic-5.png), [본문6](outputs/07-card-topic-6.png).

실제 PDF: [A4 1페이지](outputs/newsletter-a4.pdf), [카드 7페이지](outputs/newsletter-cards.pdf). PDF에서 실제 변환한 열람용 미리보기: [A4](a4-pdf-preview.png), [카드 첫 페이지](cards-pdf-preview.png). PDF 전체 8페이지의 삽입 RGB 픽셀이 각 승인 원본과 일치하고 순서가 유지되며 clipping 연산이 없는지 자동 검증했습니다.

[출력 바이트·SHA 목록](OUTPUT-MANIFEST.json), [네이티브 검증 결과](RESULT.json), [재시작 전 버전·승인 메타데이터](before-restart.json), [교체한 2차 버전](replacement-source.png), [증거 파일 SHA-256](SHA256SUMS.txt).

## 집중 검증 결과와 한계

| 대상 | 결과 |
|---|---|
| 신규 저장소·IPC 및 기존 원고/프로젝트/삽화 관련 5개 파일 | **35 PASS** (신규 18 포함) |
| 실제 Electron + Playwright 기능 흐름 | **10 PASS** |
| 잘못된 형식·크기, 변조, 경로·다른 프레임 접근, 허위 승인, 동시 변경 | PASS |
| 8장 등록, 한 장 교체·나머지 7장 불변, 이전 원본 복원·재승인 | PASS |
| 승인 전 4종 출력 거부 / 승인 후 PNG8·PDF2 | PASS |
| Electron 프로세스 완전 종료 후 원본 입력 폴더를 옮기고 재실행 | PASS: 관리 원본·이력·승인 복원 |
| 기존 Scene 빈 프로젝트 생성 및 초안 보호 | PASS |
| Root / Electron Main / 제품 Renderer / 변경 테스트 strict TypeScript | PASS |
| `npm run build` / 제품 Electron Renderer Vite build | PASS (기존 chunk 크기 경고) |
| 전체 테스트 TypeScript 설정 | **CONDITIONAL**: 변경 없는 `finance-provenance.test.ts`에서 Cloud 도구 모음의 `app-builder-lib/out/fileMatcher.js` 부재 및 연관 implicit-any 오류 2개. 신규 파일의 strict 검사는 별도 PASS. 전체 QA는 반복하지 않음 |
| lint | 별도 npm lint 스크립트 없음. `git diff --check` PASS |
| Windows 설치본 / OS 저장 위치 선택창 | **NOT RUN**. 패키징 금지 범위 준수 |

네이티브 검증은 Linux의 실제 Electron 45.2.1 / Chromium 156에서 **격리된 기능 호스트**로 실행했습니다. 제품 NewsletterStudio·preload·Main IPC/store·nativeImage·실제 Rose 승인창을 사용했습니다. 출력 위치 선택만 테스트 전용 경로로 대체했습니다. 전체 설치 앱 실행이나 Windows 인증 검증으로 확대 해석하지 않습니다. 실제 사용자 프로필·학교 자료는 사용하지 않았습니다. 페이지 오류는 0건입니다.

재현 스크립트는 `scripts/qa/finished-images/`에 있습니다. `native.mjs`는 `FINISHED_IMAGE_QA=1`일 때만 실행되고 격리 프로필을 사용합니다. Cloud의 Electron 바이너리는 공식 체크섬 검증 후 임시 도구 경로에서 실행했으며 패키지·lockfile은 바꾸지 않았습니다.

검증 원문: [집중 테스트](focused-tests.txt), [타입 검사 요약](typechecks.txt), [Root build](root-build.txt), [제품 Renderer build](product-renderer-build.txt), [네이티브 실행](native-run.txt), [전체 테스트 타입 검사 한계](full-test-typecheck-limitation.txt).

## 구현 파일과 기존 기능 영향

신규 제품 파일:

- `electron-p0/finished-newsletter-protocol.ts`
- `electron-p0/main/finished-newsletter.ts`
- `electron-p0/main/finished-newsletter-ipc.ts`
- `src/newsletter/finished/FinishedNewsletterStudio.tsx`
- `src/newsletter/finished/finished-newsletter.css`

기존 파일의 최소 연결 변경:

- `electron-p0/protocol.ts`, `electron-p0/preload/preload.cts`: 독립 IPC bridge 추가.
- `electron-p0/main/main.mts`: 기존 창 소유 검증·Rose 확인·안전한 출력 저장 기능을 재사용하여 Main 등록.
- `src/newsletter/NewsletterStudio.tsx`: 기존 편집기는 내부 컴포넌트로 보존하고 제작 방식 선택 wrapper 추가.

검증 파일: `electron-p0/tests/finished-newsletter.test.ts`, `scripts/qa/finished-images/*`.

NS-05·NS-06 원고 엔진, 기존 학생 삽화 가져오기, Scene 렌더러, 문서 schema, 승인 Skill 마스터 및 공식 수달쌤 원본은 수정하지 않았습니다. 기존 프로젝트 자동 변환은 없습니다. 추가 의존성·유료 API 호출·운영 변경은 없습니다.

beta.18에는 이 독립 기능을 통합 검토할 수 있습니다. 실제 Windows 저장창 및 설치 환경 smoke 검증은 후속 통합 시 수행해야 합니다. 이미지 디자인 자체의 승인과 기능 검증 승인은 구분합니다. beta.17·main 동결, PR·merge·패키징·배포 금지를 유지합니다.
