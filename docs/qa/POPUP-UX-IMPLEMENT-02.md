# POPUP-UX-IMPLEMENT-02 — 업무 확인창 통합

**CONDITIONAL.** 업무 확인창 구현, 빌드와 집중 회귀는 PASS다. 실제 Windows GUI는 공문 초기화와 소식지 덮어쓰기에서 확인했다. 각 업무의 모든 확인창을 Windows에서 열어 보는 검증은 NOT RUN이다.

- 기준 HEAD `23096e38ebd8d116f7e6367a37bd317531af976f`
- 기준 제품 Source SHA `60aec5c860d4712b3f30a14096cac5e1a9a0c427`
- 제품 Source SHA `a68a35e429341eb64b513beda9bcdc781dab64a5`
- 작업 브랜치 `codex/popup-ux-implement-02`. 최종 HEAD는 이 문서를 추가한 커밋이다. 제품 변경 파일 전체는 `git show --format= --name-only a68a35e`로 확인한다.
- 기준 문서 [POPUP-UX-AUDIT-01](POPUP-UX-AUDIT-01.md), [POPUP-UX-IMPLEMENT-01](POPUP-UX-IMPLEMENT-01.md), [WINDOWS-LIFECYCLE-01](WINDOWS-LIFECYCLE-01.md)

## 운영 팝업

| 업무 | 바꾼 확인 |
| --- | --- |
| 보건소식지 | JSON·출력 덮어쓰기, 저장본 복구, 외부 AI 전송 검토를 main 소유 Rose 창으로 연결. 미저장 원고 보호는 기존 SurfaceDialog를 사용 |
| 공문 작업실 | 원문·초안 교체, 새 작업, 미저장 닫기, AI 제안 적용·취소, 로컬 업무 생성, 승인 템플릿 저장 검토 |
| 구매 도우미 | 이미지·파일 가져오기, 검토 교체, 템플릿 수정·삭제·초기화, 출력 검토·덮어쓰기, 이미지 외부 전송 검토 |
| 물품관리 | 미저장 입력, 물품 변경·삭제, 재고 기록, 구매 후보 전달 |
| 교육영상 Finder | V2 교사 확인·편집·가져오기, 검색어 외부 전송, YouTube 키 등록, 파일 덮어쓰기 |
| 일정·할 일 | 일정 입력 닫기, 시간 겹침 저장, 일정·할 일 삭제 |
| 업무 폴더 | 기존 즐겨찾기 해제 Rose 창을 재사용. 같은 main 외피의 여백·버튼 변경 적용 |
| 설정·위젯 | 화면 배치 기본값 복원과 프리셋 적용. Palette 메뉴와 마우스 편집 동작 유지 |

변경은 `electron-p0/main/main.mts`의 승인 연결, `main/rose-confirmation.ts`의 기존 격리 창, `renderer/SurfaceDialog.tsx`·`WorkConfirmation.tsx`·`soft-rose.css`의 공통 외피와 위 표의 업무 호출부에 있다. 비동기 확인 전후의 공문 편집 버전, 기존 저장 검증, 수정 충돌 검사, 별도의 AI 전송 동의, 파일 선택 IPC 계약을 유지했다. 업데이트 마지막 동의와 Windows 시작·종료 코드는 직접 수정하지 않았다.

공통 UI는 제목·설명·행동을 구분하고 취소를 먼저 배치한다. 삭제·초기화·덮어쓰기는 경고색을 쓴다. 좁은 창에서는 본문이 줄바꿈되고 긴 내용은 스크롤한다. React 외피는 취소에 초기 포커스를 두고 Escape 및 닫기로 취소하며, 중첩 확인이 닫히면 호출 버튼으로 포커스를 돌려준다. 동시 요청은 중복 승인으로 처리하지 않는다.

파일 선택기·SmartScreen·UAC, 개발 전용 재고 미리보기, 별도 학교 행정·프로필 화면과 레거시 Tauri 호출은 이번 업무용 변환 범위에서 제외했다. 개별 업무의 기존 인라인 오류·진행·완료 메시지를 유지했다.

## QA

| 항목 | 결과 |
| --- | --- |
| TypeScript, Electron production build, diff check | PASS |
| 집중 회귀 | 18개 파일, 130/130 PASS. 공통 확인, 구매/PDF, 재고, 일정, 할 일, 공문, 원고 보호, 업데이트, Windows 시작 등록 포함 |
| Windows 공문 변경 전 | PASS. 합성 원고로 기본 Windows 확인창 표시, 취소 후 원고 유지 |
| Windows 공문 변경 후 | PASS. 380px 창에서 본문·버튼 확인, 초기 취소 포커스, Enter·Escape 취소와 원고 유지, Tab 이동, 호출 버튼 포커스 복귀, 승인 후 초기화 |
| Windows 소식지 덮어쓰기 | PASS. 합성 파일 선택 결과만 주입하고 실제 main 확인과 저장 사용. Escape 취소 후 원본 바이트 유지, 명시 승인 후 JSON 기록 |
| Windows 업무별 전체 팝업, 외부 서비스 실제 호출, OS 종료·재시작·로그아웃 | NOT RUN |

QA는 학교 PC의 격리 Electron 프로필과 합성 데이터로 실행했다. 구매 PDF 집중 시험에는 학교 PC에 보관된 기존 QA용 CLI 및 PDF 픽스처를 사용했다. 운영 설치본과 사용자 데이터에는 접근하지 않았다.

## Windows 캡처

격리 창만 캡처했다. 원본은 해당 worktree의 Git 제외 `artifacts/popup-ux-implement-02/`에 남겼다.

| 파일 | SHA-256 |
| --- | --- |
| `official-before-native.png` | `2c13a90d080447a6a173ddd806b2dd099626072fcd0f37ea5145b1ab2b0c41e6` |
| `official-danger-380.png` | `017f5b19fa7fa81a07d3f3b3a4b8b0167f4df827a48d400dbdcc0302e6ba33e5` |
| `newsletter-overwrite.png` | `86f61c59dd2e8fa25100f1682a648267d79e7e15cfb387469f5bc6de858ce30b` |

Git 원격은 `school-health-hub/BOGUNON_DESK`의 업무 브랜치다. 게시 후 `git ls-remote origin refs/heads/codex/popup-ux-implement-02`, `git rev-list --left-right --count HEAD...@{upstream}`, `git status --short --branch`로 동기화 상태를 확인한다.