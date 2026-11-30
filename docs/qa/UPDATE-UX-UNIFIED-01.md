# UPDATE-UX-UNIFIED-01 — 업데이트와 공통 확인창

**CONDITIONAL.** 구현, 집중 테스트, 격리 Windows GUI를 통과했다. 운영 앱 실제 설치와 물리 125% 디스플레이 설정 변경은 NOT RUN이다.

- 기준 브랜치 `release/beta15-candidate-01`, 인계 HEAD `69e77a38b4ae7c545b1d640c9fb485b6bf46ee8a`, 공개 beta.15 제품 SHA `dc0bf16f2ff5d7f02171e94fe35a7b978053a11e`.
- 로컬·원격에서 `codex/update-ux-compact-01`과 `codex/update-guard-ux-01`을 확인했다. 두 브랜치에 이어받을 변경이 없어 단일 작업으로 진행했다.
- 작업 브랜치 `codex/update-ux-unified-01`, 제품 SHA `bd54a6e1ce5e4ef985ffa69734573106a04795f4`. 최종 HEAD는 이 QA 문서를 추가한 커밋이다.
- 기존 자료 [팝업 감사](POPUP-UX-AUDIT-01.md), [원고 보호 및 업데이트 확인](POPUP-UX-IMPLEMENT-01.md), [업무 팝업](POPUP-UX-IMPLEMENT-02.md), [beta.15 RC](BETA15-RC-01.md).

## 전후 및 구현 범위

- 업데이트 화면이 긴 릴리스 노트를 본문에 전부 표시해 기본 창에서도 내부 스크롤이 발생할 수 있었다. 새 화면은 공식 심볼, 상태, 실제 버전과 최대 세 개의 원문 발췌를 표시한다. 긴 항목은 말줄임표를 붙이고 빈 노트는 빈 상태 문구를 표시한다. 작은 폭은 버튼과 문장 줄바꿈으로 처리하고, 큰 글꼴이나 긴 오류에서 필요한 스크롤에 접근할 수 있다.
- Electron main은 활성 업데이트 창의 sender와 프레임을 검사한다. renderer는 URL을 보낼 수 없다. main은 서명과 유효 기간을 재확인한 후보의 버전 및 구성된 GitHub 저장소로부터 상세 페이지를 만든다.
- 기준 beta.15에 이미 있던 앱 내 설치 확인을 공용 `SurfaceDialog`로 옮겼다. 새 제목은 **업데이트 설치 전 확인**이다. **계속 작업**이 초기 포커스를 갖고 **저장 완료, 설치**는 명시적 설치 동의다. 실제 저장 작업은 기존 원고 보호 절차에서 처리한다. 업데이트와 업무 확인창의 컨트롤 높이·반경·포커스·헤더를 공통 Soft Rose 스타일에 맞췄다.
- 제품 파일은 `electron-p0/main/{main.mts,update-service.ts}`, `electron-p0/preload/update-preload.cts`, `electron-p0/renderer/{SurfaceDialog.tsx,bridge.d.ts,soft-rose.css,update/main.tsx,update/update.css}`다. 검증 추가는 `electron-p0/tests/{update-service.test.ts,update-window.test.tsx}`에 있다. 업무 모듈의 저장·전송·삭제 계약 및 네이티브 Rose 확인 로직과 OS 소유 대화상자는 유지했다.

## 검증

| 항목 | 결과 |
| --- | --- |
| 빌드와 TypeScript | PASS. Electron production build, main·renderer·tests TypeScript, git diff --check |
| 집중 테스트 | PASS 47/47. 상세 URL·만료, 서명·파일 변조, 다운로드 취소, 설치 요청 중복·취소, 승인 IPC 오류·재시도, 원고 저장 실패·취소, 공용 모달 회귀 |
| 기준 레이아웃 | 긴 노트 fixture에서 콘텐츠 504×371, 본문 세로 스크롤 확인 |
| 후보 레이아웃 | 격리 Windows Electron에서 100% 콘텐츠 488×361, 강제 배율 125% 콘텐츠 380×360. 두 경우 긴 노트의 본문·문서 가로/세로 스크롤 없음. 현재·발견·빈 노트·다운로드·다운로드 완료·오류 화면 캡처 |
| 설치 확인 키보드 | PASS (격리 fixture). 취소 초기 포커스, Shift+Tab 및 Tab 순환, Enter/Escape 취소, 설치 버튼으로 포커스 복귀. fixture에서 설치 호출 0회 |
| 실제 시스템/배포 | NOT RUN. 운영 앱·프로필·업데이트 캐시, 실제 설치·종료·로그인, 물리 DPI 변경, 외부 브라우저 실제 열기는 검증 대상에 사용하지 않았다. 설치·승인 안전성은 위 집중 테스트와 기존 main 순서 확인 범위다. |

## Windows 캡처

학교 PC 격리 worktree의 Git 제외 `artifacts/update-unified-gui/`에 보관했다. 변경 전후 동일한 릴리스 노트 원문을 반복해 긴 노트 fixture를 만들었다. 현재·빈 노트·다운로드·실패·설치 준비는 해당 폴더의 `after-*.png`에 있다.

| 화면 | 파일 및 SHA-256 |
| --- | --- |
| 기존 업데이트 | `before-available-1.png` / `d521f0d8f371bd72deefa20cd0992cd43457545b085541250cdd37d7277f9a97` |
| 개선 업데이트 | `after-available-1.png` / `37ca79218c4000f3e4ce3ef4db402d877551383972ed5251193aec56b38237ce` |
| 개선 업데이트 380px | `after-available-1.25.png` / `68db8e27511ab1ae638292b823496886c27f2d638fa3e98480196110e9d05ca1` |
| 기존 설치 확인 | beta.15 [RC-01](BETA15-RC-01.md)의 `update-confirmation-fixture.png` |
| 개선 설치 확인 | `after-confirm-1.png` / `7b277317eedd2a7623a2354322a59289e1e7f0f976e5d338c0abfd7b775b5d59` |

운영 업데이트·Release·NSIS·Windows 자동 실행 등록은 건드리지 않았다. 원격 보존은 `git ls-remote origin refs/heads/codex/update-ux-unified-01`, `git rev-list --left-right --count HEAD...@{upstream}`, `git status --short --branch`로 확인한다.