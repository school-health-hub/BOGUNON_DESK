# beta.17 — 공문 캡처 분석 및 DESK 할 일 연결

2026-12-12 KST. 브랜치 `codex/final-product-experience-fixes`.
기준 제품 `53d61a6b1b3880d224bf409c672ef9ced3c24626`, 출발 HEAD `83676e013e0e1d54228f31fc863874d2573d8560`.
최종 제품 Source: **2b30ce9cc5eed200c7f028392fb41642fdc8ea55**. Electron 버전 **2.0.0-beta.17** 유지.
**구현·Cloud 집중 검증 완료 여부는 아래 결과표 참조. 사용자 시각 승인 전 Windows 패키징 HOLD.**

## 실제 사용자 흐름

공문작업실 **공문 핵심정리** 탭에서 사용한다. 새 Dock/업무 도구는 없다.

1. 공문 이미지 선택(다중 PNG/JPEG) 또는 해당 이미지 영역에서 Ctrl+V/붙여넣기 버튼.
2. 순서 이동·개별 제거·다시 선택. 새 선택으로 바꿀 때 기존 선택 교체를 확인하며, 텍스트 원문은 자동 삭제하지 않는다. 여러 장은 파일 선택창의 다중 선택을 사용한다. Clipboard는 이미지 1개를 읽는 경로다.
3. 원본 미리보기에서 드래그 또는 비율 입력으로 개인정보 영역 가림. 가림 적용본 확인 → 실제 OCR 입력본과 순서 확인 체크 → 로컬 OCR.
4. OCR 텍스트를 원문에 반영. 기존 원문이 있으면 교체를 먼저 확인한다. 오인식과 개인정보를 사용자가 수정한다.
5. 기존 AI 초안·수정·요약 영역에서 AI 연결/모델 확인 → **전송 전 내용 검토** → 실제 전송할 텍스트 수정·승인. 공문용 구조화 분석 결과를 받는다. 또는 기존 외부 전송 없는 로컬 핵심정리도 계속 사용할 수 있다.
6. 요약 업무 후보 검토 → 제목/수행일/업무별 마감/분류/중요도 수정 → 개별 선택 → 최종 등록 확인.
7. 기존 로컬 Task 저장 성공 후 오늘 업무/집계/D-Day/월간 달력/할 일 관리 경로로 표시.

**선택한 경로는 가림 적용 이미지 → 로컬 OCR → 기존 텍스트 AI이다. 직접 이미지 AI 전송은 미지원으로 명시한다.** 현재 모델이 이미지 입력을 지원한다고 가정하지 않으며, 이미지 전용 별도 AI 서비스나 장바구니 prompt/schema를 재사용하지 않았다. 텍스트 분석 모델의 준비/권한/유료 호출/검토는 기존 OfficialAiWorkflow 및 Main service가 확인한다. 이미지를 직접 보내야 하는 후속 경로를 몰래 fallback으로 사용하지 않는다.

## 재사용과 보안 경계

- 입력 파일의 구조/손상·픽셀·크기 검증, normalize/썸네일/소유 token/비공개 임시 파일은 기존 createImageImportHandlers·imageDimensions를 **공문 전용 독립 session**으로 재사용한다. 구매 선택/검토를 취소하지 않는다.
- 기존 recognizeImage/verifyOcrRuntime/Tesseract 오프라인 worker와 배포 자원을 재사용한다. 새 OCR 엔진·의존성·AI 인증 저장소·Task DB 없음.
- 새 IPC는 `p2:official-images:{pick,paste,prepare,analyze,cancel,clear}`. 기존 assertSender로 Main이 소유 frame/origin을 확인한다. Renderer는 파일 경로/실행 경로/외부 URL을 전달할 수 없다.
- Clipboard는 현재 Electron ClipboardItem의 image/png 또는 image/jpeg Blob만 명시적 붙여넣기 요청에서 읽는다. 자동 감시/자동 분석/클립보드 지우기 없음.
- 제한: 최대 10장, 원본 장당10MiB, 256×128 이상, 한 변8192px 이하, 1,200만 픽셀 이하. 기존 normalize batch100MiB/장당48MiB PNG 제한. 가림 최대24영역. 원본은 수정하지 않는다.
- Main이 source bounds/선택 token/중복 page ID/순서/가림 좌표를 검사한다. 기존 redactBitmap이 복사본의 BGRA 전체 채널을 불투명 검정으로 지우고 새 PNG로 rasterize한다. OCR은 이 파생 PNG만 읽는다. SVG 드래그는 getScreenCTM 역변환으로 letterbox/축소/스크롤을 반영한다.
- 적용본 revision과 선택/가림 변경을 분리한다. 준비되지 않은 revision·외부 source·잘못된 좌표는 거절. 변경된 이미지와 이전 OCR/AI 결과를 혼용하지 않도록 stale 및 재검토 경계를 적용한다.
- **원본·가림 이미지 모두 AI 네트워크 payload에 넣지 않는다.** 공개된 공문 분석 인터페이스는 검토한 OCR 텍스트만 기존 AiRequest로 보낸다. 사용자가 수정한 최종 전송문에 없는 근거도 새 업무 분석으로 확정하지 않는다.
- 자동 개인정보 탐지는 완전하지 않다. 가림과 OCR 원문·최종 전송문 모두 사용자가 대조해야 한다. AI 제안은 사실 보증이 아니다. 이미지 내 지시는 비신뢰 분석 자료로 취급하며 실행/URL 이동/자동 저장/등록하지 않는다.
- 선택/교체/취소/창 닫기/정상 종료 때 소유 temp를 정리하고 Main 종료 flush가 폐기 session의 비동기 삭제도 기다린다. 사용자 원본 파일은 삭제하지 않는다. 강제 종료/전원 장애의 temp 잔존·보안 삭제는 보증하지 않으며 실제 Windows ACL/종료 시험은 NOT RUN.
- CI는 합성 문서만 사용한다. 실제 원본 이미지·토큰·개인정보·사용자 금융정보를 Git/Artifact로 수집하지 않았다.

## 업무 추출·검토·중복

공문용 JSON은 title/issuer/target/summary/checks와 최대10개 업무(title/deadline/evidence/destination/method/uncertain)를 가진다.
- 정확한 shape/길이/비어 있지 않은 업무/원문 인용을 검사한다. 원문에서 확인되지 않는 제목/기관/대상은 미확인으로 남긴다. 요약·업무의 의미적 정확성까지 자동 검증한다고 주장하지 않는다.
- 업무별 deadline과 evidence를 대조한다. 명확한 연월일만 기존 날짜 파서로 due에 채운다. 연도 누락·기간·복수/잘못된 날짜는 빈 마감과 확인 안내. 수행일 기본값은 현재 날짜이며 **추출한 마감일이 아니다**.
- 후보는 기본 미선택. 제목/수행일/마감/분류/중요도를 수정하고 선택해야 한다.
- 동일 결과의 안정 UUID/같은 ID 내용 충돌 검사 유지. 재분석으로 새 ID가 생겨도 NFKC·공백 정규화한 제목 + 수행일 + 마감이 같으면 중복 저장을 차단한다. 같은 제목·다른 날짜는 사용자 중복 검토 확인을 요구한다. 한 batch 안의 중복도 차단한다.
- 동의 중 중복 클릭을 잠그고, 동의 뒤 최신 provider document/revision을 다시 확인한다. 다른 창 변경·저장 실패·recovered 읽기전용 상태는 기존 원자적 commit 경계가 처리한다.
- 의미가 같은 다른 표현까지 완벽하게 식별하는 문서 ID/의미 검색 시스템은 추가하지 않았다. 정확한 규칙 매칭의 오탐/누락은 원문·기존 업무와 사용자 대조가 필요하다.
- 제출처/방법/원문 근거는 검토 영역에서 보여 주지만 기존 Task schema에 새 필드를 추가해 영구 저장하지 않는다. 원문/요약을 별도 보관할 때는 기존 복사/파일 기능을 사용한다.

## 바탕화면 및 업데이트

기존 SummaryTaskReview → LocalWorkspaceProvider.commit → Main LocalTaskStore를 사용한다. Task version/revision/완료 처리/기존 저장 형식 불변.
- localTaskWorkspace/adapters의 기존 projection과 tasks.onChange를 재사용한다. 오늘 수행 업무만 오늘 목록에 표시한다.
- Task의 수행일/마감일이 달력에 projection된다. 독립 Event/BOGUNON 온라인 일정/Google Calendar 이벤트가 생성된 것이 아니다. 오늘 일정 건수와 남은 업무 건수도 구분한다.
- 기존 localQuickTask의 D-Day 설정을 그대로 사용한다.
- 새 polling·이중 저장·학교 공동 DB 업로드 없음.
- beta.17 UpdateWorkGuard에 이미지 선택/검토/처리 및 미등록 후보를 등록한다. 모듈의 source/AI dirty/처리 상태도 기존 보호에 남는다.
- 이미지 순서·가림 변경 후 이전 OCR을 쓰려면 다시 OCR하거나 명시적으로 원문을 재검토해야 한다. AI 검토/미등록 제안이 남으면 이미지 변경을 먼저 막고 제안을 정리하도록 안내한다.
- 분석 실패/취소/늦은 응답은 기존 원문·이미지·저장 Task를 유지하며, 이전 후보를 바꿔 재분석할 때 확인한다. 세션 자료의 자동 저장/자동 복원을 약속하지 않는다.

## 검증 결과

|검증|결과/범위|
|---|---|
|집중 회귀|**23 PASS / 5 files**: 이미지 Main 3, 이미지 UI 2, 분석/기한/중복 adapter 4, 기존 Task 실제 합성 저장/복원 6, 변경 영향 AI lifecycle 8|
|타입/빌드|Main·Renderer·tests TypeScript, whitespace/ancestry/보호 경로 diff PASS. 실제 product Renderer Vite production build PASS. 기존 큰 chunk 경고는 유지|
|실제 로컬 OCR|Windows runner의 기존 오프라인 runtime 200 files/16.5MiB를 staged. 합성 PNG에서 Tesseract가 실제 **7줄**을 읽고 명시 연도를 확인. 새 엔진/제품 EXE 빌드 아님|
|가림/Main 경계|파생 PNG의 검정 픽셀·불투명 alpha/원본 buffer 불변, 외부 sender·page·중복 ID·좌표·stale revision 거절, 손상 Clipboard와 picker 취소 후 기존 session 유지, dispose/flush 후 소유 temp root 비움 PASS|
|Renderer 실제 조작|900×680·1280×800. SVG 포인터→요청 좌표 ±1px, 전송 전 승인/선택1건·저장1회, 업무별 날짜/연도 없는 마감 공백, 재분석 취소 시 입력 유지·승인 후 후보 정리/전송 취소 시 추가 호출 없음 PASS|
|캡처 품질 지표|새 PNG **16장**, runtimeErrors 0, 문서 본문 수평 overflow 0. 시각 품질은 별도 대표 PNG 검토/사용자 승인으로 구분|
|업데이트 보호|이미지 UI 선택 상태가 실제 UpdateWorkRegistry pending에 등록/제거되는 집중 테스트 PASS. 미등록 후보 hook/P0의 기존 종료 승인 gate와 연결. 실제 Windows installer 시도는 NOT RUN|

최종 [Actions 48937696919](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48937696919) **SUCCESS**.
[검증 Artifact 16601375794](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48937696919/artifacts/16601375794): 1,876,622 bytes, Actions ZIP digest SHA-256 `7669ccfa51392cdffdf1c29b6ff17a86782e73568cf653cad324e27550db608e`, 만료 **2027-01-11 14:45:17 KST**. PNG·합성 OCR 입력·JSON·체크섬이며 설치 파일이 아니다. PNG는 Git에도 보존했다.

검증 구분: Main 마스킹 테스트의 OCR port는 파생 PNG를 검사하는 fixture이다. 실제 Tesseract smoke는 별도의 합성 원본 PNG를 읽는다. Renderer의 OCR/AI 반환도 고정 fixture이다. 이 세 근거를 실제 Electron Clipboard→실제 AI end-to-end PASS로 합치지 않는다.

자체 보완 이력: 초기22건은 통과했으나 Electron Clipboard의 현행 read()/ClipboardItem Blob union 및 콜백 타입 불일치를 타입 검사에서 발견해 수정했다(Actions48935804638/48936080730). 초기 캡처에서는 닫힌 AI disclosure를 자동화가 열지 않은 timeout(48936319590)을 수정했다. 육안 검토 뒤 SVG 좌표 역변환·가림 확인 체크 정렬과 temp 정리 await, 재분석 후보 확인을 보완했다. 과거 실패/중간 캡처는 삭제하지 않았다. 최종 Source에서 모든 위 범위를 통과했다. 기존 전체 QA/설치·Google 실연동은 반복하지 않았다.

## 제품 Renderer 검수

[전체 단계별 PNG 갤러리](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/README.md)

|화면|900×680|1280×800|
|---|---|---|
|이미지 입력 전|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/01-before-900.png)|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/01-before-1280.png)|
|가림 적용본|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/02-input-masked-900.png)|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/02-input-masked-1280.png)|
|전송 텍스트 검토|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/03-outbound-text-review-900.png)|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/03-outbound-text-review-1280.png)|
|분석 결과|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/04-analysis-900.png)|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/04-analysis-1280.png)|
|업무 선택·수정|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/05-task-review-900.png)|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/05-task-review-1280.png)|
|연도 없는 기한|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/05b-uncertain-date-900.png)|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/05b-uncertain-date-1280.png)|
|등록 결과|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/06-saved-900.png)|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/06-saved-1280.png)|
|등록 후 위젯/달력|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/07-desktop-projection-900.png)|[PNG](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/07-desktop-projection-1280.png)|

대표 PNG에서 입력/가림/동의/빈 기한/위젯을 육안 확인했다. 작은 화면의 긴 후보 목록은 본문 스크롤로 접근하며 날짜·분류·저장 버튼은 자동 실제 조작으로 확인했다. 모든 캡처의 사용자 디자인 승인을 대신하지 않는다.

- 실제 build된 React Renderer/Cloud Chrome, 합성 Preload·OCR 반환·AI 응답, 고정 QA 시각 2026-12-14 KST. 실제 학교 자료 없음.
- 등록 전후를 캡처하며 한 후보만 선택 저장, provider의 Task 1건/저장 호출1회, 첫 업무 마감2026-12-18/둘째 업무 연도 누락 마감 공백, 등록 후 위젯 표시를 검사한다.
- SVG의 실제 포인터 드래그를 조작하고 Main 요청에 해당하는 이미지 좌표가 ±1px 범위로 일치하는지 검사한다.
- DOM/스크린샷 결과와 실제 Windows 네이티브·실제 AI를 구분한다. 캡처용 합성 OCR 반환은 별도 실제 OCR smoke의 인식 결과를 그대로 주입한 end-to-end 증거가 아니다.
- 개별 PNG에서 입력 영역, 가림 적용본, 텍스트 전송 동의, 분석 결과, 선택/미확정 날짜, 등록 후 위젯을 별도로 육안 검토한다. 최종 사용자 시각 승인은 대기한다.

## 변경 파일

- `electron-p0/main/official-images.ts`
- `electron-p0/protocol.ts`
- `electron-p0/preload/preload.cts`
- `electron-p0/main/main.mts`
- `electron-p0/renderer/official-document/imageAnalysis.ts`
- `electron-p0/renderer/official-document/OfficialImageInput.tsx`
- `src/official-document/OfficialDocumentWorkspace.tsx`
- `src/official-document/electronWorkflow.ts`
- `electron-p0/renderer/official-document/OfficialAiWorkflow.tsx`
- `electron-p0/renderer/official-document/summaryTasks.ts`
- `electron-p0/renderer/official-document/SummaryTaskReview.tsx`
- `electron-p0/renderer/official-document/workflow.css`
- `electron-p0/tests/official-image-analysis.test.ts`
- `electron-p0/tests/official-images.test.ts`
- `electron-p0/tests/official-image-input.test.tsx`
- `scripts/qa/official-image-renderer.mjs`
- `scripts/qa/publish-official-image-review.mjs`
- `.github/workflows/final-product-experience-checks.yml`
- `scripts/qa/official-ocr-smoke.mjs`

## 남은 NOT RUN / HOLD

- 실제 Windows Electron Ctrl+V·ClipboardItem 반환, PNG/JPEG 네이티브 파일 선택/취소, NTFS ACL/정상 종료·강제 종료의 temp 상태.
- 승인 계정·실제 AI provider 호출 및 다양한 실제 문서 인식 정확도. 합성 AI 결과를 실호출 PASS로 올리지 않는다.
- 실제 Windows 열린 Home/Palette 간 동시 갱신·설치/상위 버전 업데이트. 기존 change-event/저장 계약은 유지하며 새 실환경 PASS를 주장하지 않는다.
- OS DPI125/150·다중 모니터·실제 사용자 배치와 자료.
- 사용자 시각 승인 전 NSIS/Portable/ASAR 패키징 **HOLD**, 생성하지 않았다. 실행 파일 hash/암호화 설치 Artifact 없음.
- main/Release/운영 feed/DB/Google OAuth 설정 변경 없음. #35/#36/#37, SIGNAGE·제작소 별도 트랙은 유지한다.

최종 판정: **CONDITIONAL — 구현·집중 Cloud 결과는 위와 같고, 실제 Windows/실제 AI·사용자 시각 승인은 분리 대기.**

## 원격 보존

제품 Source `2b30ce9cc5eed200c7f028392fb41642fdc8ea55`, 캡처 증거 HEAD `59d084f2f094efe2a431cbf3cc72e452c793d7c0`. 보고서 후속 commit은 문서만 변경한다. 기존 브랜치 일반 fast-forward push를 사용하고 원격 SHA를 재확인한다. Cloud 로컬 셸이 unavailable이므로 로컬 worktree clean/0·0 수치는 주장하지 않는다. 기존 beta.17 준비는 [BETA17-UPDATE-READINESS](BETA17-UPDATE-READINESS.md)를 유지한다.


## 최종 UX 및 기능 동결

기존 핵심 검증/Source는 유지한다. UI 간소화와 beta.17 기능 동결은 [BETA17-OFFICIAL-CAPTURE-UX-FINAL](BETA17-OFFICIAL-CAPTURE-UX-FINAL.md)을 참조한다. 사용자 시각 승인 전 패키징·공개 Release·운영 송출 HOLD는 동일하다.
