# 우리 보건실 Soft Mint UI/UX
## 범위
기존 사용자 확인: 실제 BOGUNON 계정 연결, 학교 조회, 공동 업무 진입 PASS. 이 인증 검증을 반복하거나 인증 수정 후보를 합치지 않았다.
기준 제품 4fd8e551e3f02917e0031d11227d8ee77641f615. 독립 feature/workspace-soft-mint-ui 브랜치.
## 구현
- 로고/돌아가기/학교·계정 관리 헤더, 학교·역할·계정 연결 상태, 아이콘 포함 6개 메뉴.
- 단일 활성 학교 자동 선택. 복수 학교는 현재 서버 선택을 우선하며, 없으면 계정별 마지막 활성 학교 ID를 복원한다. 탈퇴/정지 학교 ID는 사용하지 않는다.
- 마지막 선택은 UI 선호값만 저장한다. 토큰·권한·업무 자료를 저장하지 않으며 매 선택과 조회의 권한 판단은 기존 서버에 맡긴다.
- 홈은 기존 activity/instructor 목적별 IPC 조회 결과를 재사용한다. 미확인 전달사항은 현재 멤버십/epoch와 활성 대상에 한정, 담당 업무는 미완료/비보관 및 활성 배정만 집계.
- 일정은 조회된 이번 달 범위, 업무는 조회 목록 범위를 명시. 조회 실패/미확인은 0건으로 표시하지 않는다.
- 근무 카드는 근무 계획 조회 결과로 표시하며 실제 출근·근무 중을 추정하지 않는다.
- 개인 자료 비공유 안내를 짧은 하단 문구로 통합. 학교 초대·구성원·관리자 인수인계는 기존 WEB 링크 사용.
- 의약품/행사 보건지원/AED·안전점검은 공동 API 완료 전 추가하지 않음.
## 보존
Main/Preload/IPC, 서버 API, 인증·토큰·DPAPI, 권한, 저장 모델, Dock 직통, 개인 Inventory/Finance/Task/Event, Google Calendar 제외 정책은 변경하지 않았다.
main, beta.16 출시 후보, OAuth 심사 브랜치, 공개 Release, latest, 운영 DB/설정 변경 없음.
## 검증 구분
새 Source의 Windows GUI는 실제 Windows Electron 창과 합성 목적별 IPC 데이터로 수행. 운영 계정/서버 자료를 사용하지 않으며 새로운 실제 운영 로그인 PASS로 승계하지 않는다.
실제 OS DPI 125/150%, 다중 모니터, 새 패키지의 운영 계정 화면은 NOT RUN. 사용자 확인 인증 PASS는 역사적 증거로 보존.

## 최종 Source 및 실행 증거
- Product Source: `cd7f900f6c1bc6558b965ecf4b62e4e6e1b9c723`
- Windows controller: `faa5cf10e7aefd8d646694443b18cd4f68b0968e`
- Actions: https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48699645265
- Windows Server 2025 x64 / actual Electron. Guardian 가용 RAM 4GiB 이상, 격리 QA 프로필. 기존 암호화 Portable의 변경 없는 native5를 검증 후 재사용했다.
- 집중 Vitest **6 PASS**. Electron Main/Preload/Renderer·테스트 TypeScript 및 Production build **PASS**. 저장소에 독립 lint 스크립트가 없어 임의 명령을 성공 처리하지 않았다. 기준 Source와의 committed diff 검사 PASS.
- Windows GUI **17 PASS**: Dock 직통, 단일 학교 자동 선택, 두 창 크기의 홈/6개 메뉴, 가로 넘침·외곽 이중 스크롤 없음, 하단 안내 접근, 복수 학교 변경과 이전 자료 정리, 마지막 선택 복원, 네트워크 실패 구분, 돌아가기.
- 작은 창에서도 학교명·역할·계정 연결 표시. 선택 메뉴 실제 계산 색상 mint `rgb(45,137,116)`, 글자 white 확인.
- 앱 정상 종료 확인. 별도 OS 프로세스 전수 열거에 의한 잔여 0개 판정은 NOT RUN.
- 원본 PNG **16장**, 결과 JSON, SHA256SUMS: [Windows 증거 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48699645265/artifacts/16481246644).
- 증거 Artifact ZIP SHA-256: `e5453b73ae328653900062194dd192603faf4aca176c58382ff71b57ce39b4f9`. 만료: **2027-01-10 11:45:55 KST**.

### 실제 Windows 화면
합성 학교/업무 자료를 사용한 실제 Electron 화면이다. 운영 자료 검증이 아니다. 아래 JPEG는 원본 PNG와 같은 실행의 미리보기이며 원본 PNG·해시는 위 Artifact에 있다.

1280×800 창:
![우리 보건실 1280×800](evidence/workspace-mint/home-1280.jpg)

900×680 창:
![우리 보건실 900×680](evidence/workspace-mint/home-900.jpg)

작은 창의 홈 요약은 2열로 전환되며 아래 최신 업무 영역은 하나의 본문 스크롤로 접근한다. 헤더·학교·메뉴는 고정 영역이다. 창 크기 검증이며 실제 OS 작업영역/DPI 변경 검증과 구분한다.

## 수정·재검증 내역
1. 새 합성 ActivityState 테스트 fixture의 필수 필드 누락(TS2352)을 완전한 타입 데이터로 수정했다. 타입 검사를 우회하지 않았다.
2. 작은 창에서 역할을 숨기는 CSS를 제거하고 역할/연결 표시 가시성 검사를 추가했다.
3. 실제 Windows 캡처에서 공통 Rose 버튼 스타일이 Mint 메뉴/카드에 덮어씌워지는 현상을 확인했다. 우리 보건실 범위의 CSS 우선순위와 중첩 shell 여백을 수정했다. 다른 Workspace/일반 모달 정책은 수정하지 않았다.
4. 이전 실행의 실패·취소 증거는 보존했다. 최종 Source 확정 이후 최종 후보 1세트를 완료했다. 중간 후보는 전달하지 않는다.

## 최종 패키지
[암호화 NSIS·Portable Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/48699645265/artifacts/16481636724)
- 만료: **2026-12-25 11:45:47 KST**
- 다운로드 Artifact ZIP: **411435647 bytes**
- 다운로드 Artifact ZIP SHA-256: `7dd5c9d0fedff95a073567f0b4c92275717e8d10256486742b8250f7a9c1c1d4`
- 내부 candidates.zip.bogc SHA-256: `035542A8DE98C6106639A635AEC71A9945BB710F6B0944F3470D36165D12275D`
- 인증 후 candidates.zip SHA-256: `D79DAAF22EFC179D6F8CB3F89DB98EB5F4FF377559F0090DDDD1675B181DF368`
- 기존 BOGC01 AES-256-GCM 방식, 기존 암호/2-pass 인증 복호화 도구와 호환. 평문 EXE·토큰·Vault·비밀키는 Artifact에 올리지 않았다.

| 파일 | 크기(bytes) | SHA-256 |
|---|---:|---|
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196189403 | `670B0FED4889FB617BCCB06FE037345A47035C36F322C32AB8EE5325009EF837` |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 215190544 | `E784CDCEE65EDB09AC76DE548BC35AE4320744DFD4672F36A7728F6441CC0C27` |

두 EXE의 실제 내장 ASAR는 staged ASAR와 동일하고 Source/dirty=false, Desktop Gate enabled=true, API origin `https://bogunon.vercel.app`, redirect:error, credentials:omit, native CLI 5개/OCR/Finance/BOGUNON 기능 유지 및 Google Calendar 제외를 확인했다.
두 후보는 **NotSigned** QA 실행본이며 공개 배포 승인이 아니다.

Windows GUI는 같은 Source에서 빌드한 Electron 앱을 실행했다. 패키징된 EXE wrapper 직접 실행·NSIS 설치는 반복하지 않았으므로 CANDIDATES/WORKSPACE-PACKAGE.json의 `windowsGUI: NOT RUN`은 이 패키지 직접 실행 범위를 뜻한다. 새 Source의 실제 Electron GUI PASS와 구분한다.

## 실제 변경 파일
제품:
- electron-p0/renderer/DesktopWorkspaceHost.tsx
- electron-p0/renderer/WorkspaceHome.tsx
- electron-p0/renderer/workspace-home-model.ts
- electron-p0/renderer/workspace-mint.css

집중 검증/기존 패키징 재사용:
- electron-p0/tests/workspace-mint.test.tsx
- scripts/qa/workspace-mint-prepare.ps1
- scripts/qa/workspace-mint-windows.mjs
- .github/workflows/desktop-starter-preset-qa.yml

## 판정 및 남은 범위
**CLOUD DONE**: UI 구현·집중 테스트·Windows GUI·최종 패키징·ASAR 검증·암호화 보존 PASS.
**LOCAL QA REQUIRED**: 새 실행본에서 기존 연결 프로필을 그대로 사용한 실제 학교 자료/사용자 최종 화면 확인. 반복 로그인이나 기존 전체 CRUD 재검증은 요구하지 않는다. 로컬 빌드·NSIS 설치·프로필 초기화 없이 기존 로컬 Codex가 격리 Portable 검수만 맡는다.
**NOT RUN**: 새 Source의 운영 인증/실데이터 변경, 실제 OS DPI 125/150%, 다중 모니터, 설치 업데이트·물리 출력. 기존 관련 PASS는 해당 Source의 역사적 증거로 유지.
**BLOCKED**: 이번 Cloud UI·패키징 범위 없음. Cloud C의 추가 공동 API 메뉴는 완료 후 별도 연계 대상.
제품 통합/main 병합/운영 DB·WEB 배포/공개 Release/기존 설치본 교체는 수행하지 않았다.
