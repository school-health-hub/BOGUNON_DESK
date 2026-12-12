# beta.17 공문 캡처 분석 — 최종 UX 정리

2026-12-12 KST. 브랜치 `codex/final-product-experience-fixes`.
기준 제품 `2b30ce9cc5eed200c7f028392fb41642fdc8ea55`, 이전 증거 `62df22261466d3d0ae1f11e6ec7133e5753a7523`.
최종 제품 Source: **8b73399ef02bd6f3fd03fb168e883f9c97c96053**. 버전 **2.0.0-beta.17** 유지.

## 변경 범위

**공문 입력 → 내용 확인 → 업무 등록** 세 단계의 기존 기능을 더 간결하게 표시한다. 새 분석기/저장소/업무 기능은 없다.

|영역|이번 UI 정리|유지한 경계|
|---|---|---|
|공문 입력|3단계 안내, Ctrl+V·이미지 선택을 Rose 주요 동작으로 표시. 용량/픽셀·처리 설명은 상세 안내. 드래그 가림 우선, 숫자 좌표는 상세 옵션.|동일 이미지 선택/순서/제거, 실제 가림 적용본 및 확인 체크, 로컬 OCR, 원문 교체 확인|
|내용 확인|공문 원문을 AI 영역 앞에 배치. AI 확인창은 읽고 수정할 OCR 텍스트를 먼저 보여 주고 분석 지시문·JSON 형식이 포함된 전체 전송문은 펼쳐 확인.|이미지는 외부 전송 안 함. 전체 전송문과 실제 generate 요청 prompt가 일치. 개인정보 검사·크기 제한·빈 OCR 차단·명시적 승인|
|업무 등록|제목·수행일·마감일을 한 행으로 배치. 분류/중요도/근거는 펼침 영역. 날짜 미확정과 중복 경고는 기본 목록에서 표시. 선택 건수와 등록 버튼을 목록 하단에 유지.|기본 미선택, 날짜 추론 안 함, 기존 중복 검사·최신 revision 확인·최종 등록 승인·Task schema/commit/완료/projection 유지|
|미저장 보호|기존 잠금 상태가 이미지 순서/제거/가림/OCR 컨트롤의 비활성 표시와 일치하도록 정리.|UpdateWorkGuard와 기존 닫기·미저장 후보 보호 로직 유지|

저장 후에도 체크된 행은 선택 건수에 포함하고 “이미 등록됨”을 표시한다. 저장 여부와 선택 표시를 혼동하지 않는다. 저장 함수·중복/권한/날짜 계산은 바꾸지 않았다.

## AI 검토 화면과 payload 일치

- 이미지 OCR 경로에만 optional documentReview 표시 어댑터를 사용한다. 기존 일반 텍스트/Tauri 검토는 기본 동작 그대로다.
- OCR 검토문 수정 → 같은 officialImagePrompt 함수로 전체 전송문 갱신 → 펼침 영역의 읽기 전용 전체 전송문 → onConfirm → 기존 generate({tool:'official-document',prompt}) 순서다.
- 수정은 전송본에만 반영되며, 원문 이미지나 저장 자료를 자동 덮어쓰지 않는다고 안내한다. 최종 승인 OCR 문서를 응답 근거 검증에 사용한다.
- 전송문 불일치, 빈 OCR, 기존 개인정보 검사 실패는 차단한다. 내부 prompt/schema를 감춰 놓고 다른 데이터를 전송하지 않는다.
- prompt/schema·OCR·AI provider·Main/Preload·파일 처리·보안 저장소·Task 저장 형식은 이번에 새로 만들거나 변경하지 않았다. React 확인 callback에 승인한 documentText를 선택적으로 전달하는 것만 추가했다.
- 계정·OAuth·학교 정보·우리 보건실·Dock·C안 위젯·다른 업무 도구는 변경하지 않았다.

## 검증

- [Windows Actions 48940144614](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48940144614): **SUCCESS**.
- **20 PASS / 4 files**: 전송 검토 UX3, 변경된 이미지 UI3, 기존 공문 Task 연결6, 변경 영향 공문 AI lifecycle8. 새 UI 검사와 관련 회귀만 실행했다.
- Main·Renderer·tests TypeScript / git diff --check / ancestry·보호 경로 / 실제 product Renderer production build PASS. Windows 패키징은 없음.
- 900×680·1280×800의 실제 Renderer 동작·PNG **18장**, runtime error0, 본문 수평 overflow0. 기술/숫자 옵션과 전체 전송문 펼침, 기본 후보 미선택, 선택 건수, 분류/중요도 수정·실제 fixture Task 값, 등록 승인, 중복/재분석 취소를 확인했다.
- 전송 검토 테스트: OCR 편집 시 전체 전송문 재생성, 표시된 전체 문자열과 generate prompt 동일, 중복 전송 방지, 빈 OCR/개인정보 차단, 기존 일반 텍스트 검토 불변 PASS.
- 중간 Actions48939610717에서 분류 select의 정확한 접근성 이름을 찾지 못해 캡처가 중단됐다. 명시적 aria-label과 빈 OCR의 aria-invalid 표시를 보완하고 최종 소스에서 통과했다. 기존 실패/중간 근거는 삭제하지 않았다.
- [검수 Artifact 16601953312](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48940144614/artifacts/16601953312): 1,995,272 bytes, Actions ZIP digest `7b1d0382f8e70b65fa5bc1c6d01dcb200270353e71e7ffaff2461fe35162b155`, 만료 **2027-01-11 15:12:57 KST**. PNG/합성 자료/검증 JSON/체크섬이며 설치 파일이 아니다. Git PNG 보존은 Artifact 만료와 별개다.

이전 [핵심 구현 보고서](BETA17-OFFICIAL-CAPTURE-TASK-01.md)의 **23 PASS와 실제 기존 오프라인 OCR 7줄 인식**은 보존·재사용한다. 이번에는 Main 이미지/OCR 엔진/모델 parser를 다시 실행하지 않았다.
변경된 UI·기존 공문 AI/Task 연결만 집중 검사했다. 이전23건과 새 UI 검증 건수를 합산해 별개의 전체 PASS처럼 표시하지 않는다.

## 실제 제품 Renderer 캡처

[최종 전체 PNG 갤러리](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/README.md)

|화면|900×680|1280×800|
|---|---|---|
|공문 입력|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/01-before-900.png)|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/01-before-1280.png)|
|가림 적용본|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/02-input-masked-900.png)|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/02-input-masked-1280.png)|
|OCR 중심 전송 확인|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/03-outbound-text-review-900.png)|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/03-outbound-text-review-1280.png)|
|기본 업무 목록|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/05-task-review-900.png)|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/05-task-review-1280.png)|
|펼친 세부 정보|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/05c-details-expanded-900.png)|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/05c-details-expanded-1280.png)|
|저장 후|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/06-saved-900.png)|[PNG](official-image-task/8b73399ef02bd6f3fd03fb168e883f9c97c96053/06-saved-1280.png)|

[이전 UI 갤러리](official-image-task/2b30ce9cc5eed200c7f028392fb41642fdc8ea55/README.md)는 출처 그대로 유지한다. 대표 입력/전송 확인/기본 두 업무/펼친 세부 PNG를 육안 확인했다. 900px에서 기본 두 업무와 등록 영역이 함께 표시되고, 펼친 상세는 본문 스크롤로 접근한다. 자동 지표만으로 사용자 시각 승인을 대체하지 않는다.

- 실제 build된 제품 React Renderer, Cloud Chrome, 합성 Preload/OCR/AI 응답이다. 실제 Windows Electron·실제 Clipboard/native picker·실제 AI 호출이 아니다.
- 900×680·1280×800 동일 합성 자료/고정 QA 시각(2026-12-14 KST). 단계 안내·좌표 상세 닫힘·OCR 검토/전체 전송문 펼침·업무별 날짜/분류·선택/등록·위젯 반영을 검사한다.
- OCR/AI 검토문을 수정한 뒤 실제 fixture generate 입력 prompt가 전체 전송문과 동일한 문자열인지 대조한다. 실제 provider HTTP wire/auth header 검증을 의미하지 않는다.
- 신규 사용자 화면의 최종 시각 승인은 대기한다. 합성 응답을 실제 AI 분석 PASS로 올리지 않는다.

## 변경 파일

- `.github/workflows/final-product-experience-checks.yml`
- `electron-p0/renderer/official-document/OfficialAiWorkflow.tsx`
- `electron-p0/renderer/official-document/OfficialImageInput.tsx`
- `electron-p0/renderer/official-document/SummaryTaskReview.tsx`
- `electron-p0/renderer/official-document/workflow.css`
- `electron-p0/tests/official-capture-ux.test.tsx`
- `electron-p0/tests/official-image-input.test.tsx`
- `scripts/qa/official-image-renderer.mjs`
- `src/components/desktop/OfficialDocumentAiConfirmation.tsx`
- `src/official-document/OfficialDocumentWorkspace.tsx`

## beta.17 기능 동결

**이 UX 정리 이후 beta.17 신규 기능 추가는 동결한다.**
남은 범위는 사용자 시각 확인, 확인된 결함 수정, 승인된 Windows 실환경 검증, 기존 서명·업데이트 출시 조건 확인이다. 새로운 기능/저장 정책은 후속 버전으로 관리한다.
#35 전체 암호화 백업, #36 구매 초안 영구저장, #37 제작소 이미지 재연결은 이번 버전에 새로 구현하지 않는다. SIGNAGE/제작소 별도 트랙은 유지한다.

## NOT RUN / HOLD

- 실제 Windows Clipboard/파일 선택·실제 AI 호출, DPI/다중 모니터/네이티브 창/실제 설치·업데이트는 NOT RUN.
- 사용자 자료·운영 DB·OAuth 설정·공개 Release·운영 feed 변경 없음.
- 시각 승인 전 Windows NSIS/Portable/ASAR 패키징과 공개/운영 업데이트 송출 HOLD. 설치 파일을 생성하지 않았으므로 새 EXE hash는 없다.
- 기존 [beta.17 업데이트 준비](BETA17-UPDATE-READINESS.md) 및 미저장 보호는 유지한다.

## 원격 보존

제품 Source `8b73399ef02bd6f3fd03fb168e883f9c97c96053`, 캡처 증거 HEAD `ea28b3e0d03e3101732c1e738bf83ab0a705a6c1`. 기존 브랜치의 일반 fast-forward push이며 보고서 커밋은 문서만 추가한다. 최종 원격 SHA/제품 코드 동일성을 다시 대조한다. Cloud 로컬 셸은 unavailable이므로 로컬 worktree clean/0·0 수치를 주장하지 않는다. 학교 PC 작업 없음.
