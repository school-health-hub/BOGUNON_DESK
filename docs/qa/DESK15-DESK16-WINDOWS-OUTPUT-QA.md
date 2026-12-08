# DESK15/16 — 통합 Windows 제품·출력 최종 QA

2026-12-08 KST · **CONDITIONAL — 수정 후보의 Windows GUI·파일 출력·패키징 PASS, 전체 페이지 육안 검증 PARTIAL. 운영 인증·설치·활성화·공개 배포 HOLD.**

## Source와 보호 범위

- 요청 기준/현재 통합: `integration/desk15-desk16-workspace-production` · `46c15ae92d54fc7c32ae2d1b2b740dcd109aa125`. 이 ref는 변경하지 않았다.
- **실제 최종 검증·패키징 제품 Source: `2264a8d9f1c429d3fe4c8d6cce1de0f4a29427ce`**, ASAR `dirty=false`.
- 보존 브랜치: `qa/desk15-desk16-windows-output`. 제품 수정·QA 지원·증거만 이 브랜치에 정상 push했다. 정식 통합하지 않았다.
- 실제 GUI controller: `3a92f2e7c94a9c048e82160195269845dbeb4acf`. 최종 패키징 controller: `761594d2fa20f19f379e8e66091e3aea522dfe19`.
- beta.16 FINAL-04 일반판 ref `release/beta16-general-no-google` = `76afabfd0d0b8a671cbdd27f592f27eec3d1eb40`, main = `b44c6c64995738af13a969352b4ccdac87af16e9` 유지. 기존 Draft·latest·업데이트 피드·기존 EXE·학교 PC·운영 DB 변경 없음.
- 이 파일을 포함하는 QA 브랜치 HEAD는 보고서/증거 커밋이다. 제품 Source와 구분한다.

## 발견한 제품 결함과 최소 수정

| 문제 | 확인된 원인 | 수정 | 제품 수정 방식 시도 |
|---|---|---|---|
| 전체 Electron Renderer 타입 검사 실패 | InstructorWorkspace 계산에서 `board.logs` 접근에 board narrowing 누락, TS18048 | 조회 결과와 강사가 있을 때만 계산하도록 guard | 1 |
| 확정 집행액과 상단/월별 예산 표시 불일치 | 하단은 확정·지급 원장, 상단/월별 문서는 근무기록의 예상액을 집행액으로 사용. fixture에서 1,296,580원이 표시됨 | 기존 summarizeSettlementBudget의 실제 지급액·잔액을 Dashboard/문서 예산 표시에도 연결 | 1 |

제품 변경 파일은 `school-workspace/instructors/ui/InstructorWorkspace.tsx`(5줄 추가/2줄 제거)와 `school-workspace/instructors/tests/ui.test.tsx`(회귀 1건)다. SQL·원장·임금 계산/반올림·도장·지급명세서·Main/Preload/IPC·개인 저장 계약은 변경하지 않았다. 예산기간 없는 기존 board는 기존 표시를 유지한다.

[원본 Source 전체 빌드 실패](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47965677034)를 보존했다. **원본 46c15ae의 Windows PASS로 기록하지 않는다.**

QA 지원 변경: 기존 `.github/workflows/desktop-starter-preset-qa.yml`의 QA 브랜치 전용 실행과 `scripts/qa/desk1516-{prepare,pg,db,native-pg,provider,gui,packaged,reuse-gui,pdf-view}.*`. QA 메뉴 locator/학교 directory fixture/요청 직렬화/최초 안내 완료 대기/별도 Main 확인창 조작을 보완했다. 임의 고정 지연이나 강제 클릭으로 GUI PASS를 만들지 않았다. 숨겨진 창 캡처 실행은 FAIL로 보존했다.

**정식 제품 반영 시 QA workflow 전체를 가져오지 말고 제품 컴포넌트·회귀 테스트 패치만 검토한다. 기존 일반판 출시 workflow를 보존한다.**

## 실행 환경과 재사용

Microsoft Windows Server 2025 Datacenter 10.0.26100, GitHub-hosted `windows-2025`, x64, Electron 45.2.1, 빌드용 Node 24.22.3. Windows 원생 PostgreSQL **17.12** 사용. 운영 Supabase 연결 없음.

- Source 46c15ae의 Cloud C PostgreSQL 17.6 LOCAL DB 50, 선택 39, IPC/HTTP 38, Chromium 6 및 웹/BFF 빌드 증거는 역사적 결과로 보존했다. 전체 재실행/새 Source의 동일 PASS 승계 없음. SQL·HTTP 경계는 변경하지 않았다.
- 변경 영향은 새 Source의 **UNIT/UI-MOCK 7 PASS**, 전체 Electron Main/Preload/Renderer/tests 타입 검사 및 Production build, Windows GUI·출력으로 재검증했다. lint/typecheck라는 별도 npm 스크립트는 없어 임의 PASS로 기록하지 않았다.
- SheetJS **0.20.3** 공식 원본으로 npm ci 성공. 기존 lockfile과 `sha512-oLDq3jw7AcLqKWH2AhCpVTZl8mf6X2YReP+Neh0SJUzV/BdZYjth94tG5toiMB1PPrYtxOCfaoUCkvtuH+3AJA==` 동일. 버전/의존성 교체 없음.
- native CLI 5개는 검증된 a4166ede 실행본의 동일 바이너리를 재사용했다. native 관련 소스 동일성·manifest·패키지 내 SHA-256 일치 및 OCR 리소스 무결성 PASS. Finance CLI의 실제 로컬 load 포함. CLI 5개 전체 기능/OCR 인식 테스트를 새로 반복한 것은 아니다.
- Guardian 가용 RAM 4GiB 이상 검사, 새 CI 전용 private ACL/합성 프로필 사용. 로컬 Docker/학교 PC 빌드 없음.

공동 기능의 양성 GUI는 **컴파일된 동일 Source를 실제 Windows Electron에서 unpackaged로 실행**했다. 원래 보안 계약이 packaged+격리 프로필의 synthetic gate를 금지하므로 이를 완화하지 않았다. Auth는 **MOCK opaque registry + 실제 Windows DPAPI**, 데이터·컨트롤러·RPC는 실제 loopback PostgreSQL이다. Windows DB는 GUI에 필요한 원본 core CLOSED + Instructor addon + v2와 명시적 local-only activation만 사용했다. 전체 누적 SQL/운영 설치 검증은 Cloud C의 별도 범위다.

배포 패키지는 따로 실제 실행하여 **일반 실행 Gate disabled, connected=false, deployment=false**를 검증했다. synthetic provider가 ASAR에 들어가지 않음도 확인했다. 운영 연결 성공으로 확대하지 않는다.

## Windows GUI·출력 결과

[실제 GUI/출력 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47973232303): **GUI checkpoint 10/10 PASS**. 이 run 전체는 이후 QA 검사기의 inspector 동적 import 오류로 FAIL했으며, GUI 결과와 구분한다.

| 항목 | 결과와 실제 범위 |
|---|---|
| 우리 보건실 진입·내비게이션 | PASS · 실제 표시 중인 Electron 창 |
| 새 예산기간·강사 등록 | PASS · UI → Main → 실제 DB → 재조회 |
| 근무기록 저장·조회 | PASS · UI 1행 및 목적별 IPC 합성 기록 |
| 정산 확정·정정·개별 지급 | PASS · 인건비 지급 후 보험 미지급, 이후 보험 지급일 정정 |
| 공통 5월 fixture | PASS · 배정 12,104,000 / 4월 1,285,790 / 5월 1,248,290 / 누적 **2,534,080** / 잔액 **9,569,920** / **20.9%** |
| 강사 교체·이전 강사·별도 예산기간 선택 | PASS · 2개 기간과 이전/후임 선택, Main 파일 요청의 budgetPeriodId·instructorId 전부 일치 |
| DPAPI 도장 | PASS · 보건교사/강사 분리, 강사 A/B namespace별 다른 이미지, 출력별 기본 OFF |
| 출근관리부 | PASS · 실제 앱 미리보기, 강사 서명열·보건교사 확인열·하단 확인자 세 위치, 19행 A4 1p / 31행 A4 2p 실제 Windows PDF 생성 |
| 지급명세서 | PASS · 확정 당시 이름·단가에 따른 1,262,500원 유지, 현재 이름/단가 정정과 분리. 보험료·누적 집행액·예산·도장 미포함 |
| XLSX | PASS · 실제 Main worker 저장 및 공식 SheetJS로 Windows에서 재열기. 이전 강사 1,262,500원 / 후임 30,000원, media 없음. 취소 시 DB version 유지 |
| 근무기록 XLSX 가져오기 | PASS · 실제 Main read/worker/선택 행 추가, 이전 강사 ID로 저장 후 조회 |
| 980×700·900×680 | PASS · 실제 native bounds, 가로 넘침 ≤1px, 조작·스크롤 접근. 작은 창 캡처는 4월 조회, 공통 예산 캡처는 5월 조회 |
| 로그아웃·학교/계정 전환 | PASS · 공동 화면 정리와 학교 B 전환 |
| 개인 데이터 | PASS · 합성 Event/Task/Memo/Inventory 및 초기화된 Finance의 논리 스냅샷 동일. 실제 사용자 프로필/실거래 자료는 사용하지 않음 |
| 종료 | PASS · 정상 종료, Electron 및 해당 native 경로 잔여 프로세스 **0**. 소유한 native PG 정상 정지 및 생성한 private 프로필 정리 |

파일 선택 경로/취소는 native dialog 응답을 QA에서 공급했고, 파일 읽기·쓰기·worker·Main의 권한/재조회는 실제 실행했다. 인쇄 승인 확인창 **6회는 Main이 만든 실제 별도 Electron 창의 버튼을 조작**했다. OS 인쇄 dispatch는 취소 응답 mock이다. 실제 OS 인쇄 대화상자·물리 인쇄 PASS가 아니다.

### PDF 화면 품질 판정: PARTIAL

[Windows Edge PDF 뷰어 증거 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47978254713)은 원본 출력 바이트를 다시 해시 검증한 뒤 캡처했다. 제품 재빌드·DB·GUI 시나리오 재실행은 없다. 실제 생성 PDF의 흰 배경, 열 정렬, 상단 행의 강사/보건교사 도장 분리 및 지급명세서 무날인은 화면으로 확인했다.

그러나 뷰어가 Fit/page URL 매개변수를 기대대로 적용하지 않아 **전체 페이지가 화면에 들어오지 않았고, 5월 page=2 캡처도 첫 페이지 상단이다.** 이 캡처를 2페이지/마지막 행/하단 확인자의 시각 검증 PASS로 사용하지 않는다. PDF 파일의 A4 크기·1/2/1 페이지, 문서 데이터·세 위치 날인 구조 검사와 별개로 **모든 페이지 하단의 육안 잘림 검증은 PARTIAL**이다. 실제 OS 인쇄 미리보기·물리 인쇄는 NOT RUN이다. 출력 결함이 확정된 것이 아니라 뷰어 자동화의 증거 범위 제한이다.

[PDF 화면 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47978254713/artifacts/16131487248), 만료 2027-01-07 12:23:09 KST, ZIP SHA-256 `eaa743cbf0f038d85c597f8954bcbafbd4f756483d2711557d064fae0dd9e7f4`.
[4월 화면](evidence/desk1516-windows/attendance-2026-04-19-page-1.png) · [5월 상단](evidence/desk1516-windows/attendance-2026-05-31-page-1.png) · [page=2 요청 결과—페이지 이동 미확인](evidence/desk1516-windows/attendance-2026-05-31-page-2.png) · [지급명세서 상단](evidence/desk1516-windows/payment-2026-04-19-page-1.png).


## 최종 패키징·실행본

[최종 패키징 Actions — PASS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47975684018)

제품 Source 불변을 확인하고 위 GUI checkpoint/파일을 고정 Artifact ZIP 해시로 재사용했다. GUI/DB/7건 테스트를 다시 실행하지 않았다. 패키지 검사기의 동적 import는 정상 Node 모듈 loader로 보완했다. 첫 생성 세트는 보존 전 QA probe 실패로 최종 후보로 승계하지 않았으며, 아래는 재패키징하여 보존한 정확한 파일이다.

| 파일 | Bytes | 실제 파일 SHA-256 | Authenticode |
|---|---:|---|---|
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196,176,969 | `A232787C7B76E71B613AB1A1949E75586C22C91163FE5D8FADF5A7B543C00953` | NotSigned |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 215,181,233 | `3D57D1007445024EB43C62E6ED4E06EC9DEEB6EF79C4C2F836B24073377FB528` | NotSigned |

ASAR Source/dirty=false, production runtime module load, default CLOSED, native5/OCR PASS. **실제 Portable wrapper** 실행·프로필 격리·Google Calendar bridge 미노출·Finance bridge 유지·정상 종료·wrapper 종료·잔여 **0** PASS. 새 NSIS의 실제 설치/업데이트는 수행하지 않았다.

- [암호화 후보 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47975684018/artifacts/16129549051): **2026-12-22 12:08:53 KST 만료**, ZIP 411,535,803 bytes.
- Artifact ZIP SHA-256: `609b9e610fb9b320f4a0d687a18a1a36c508dabcf67798d12e1dc6c23e022072`.
- 내부 BOGC01 AES-256-GCM ciphertext SHA-256: `405164B329D8170C91FA9632D508DE3C8D5E024B50FFA3218100BC77338F48FD`.
- 내부 평문 ZIP SHA-256: `7B0E055AACD7166A244DD008D9E8A147F9CB0B8716F64C3669CC88D3C3D4B7AD`.
- 평문 EXE/암호/키/DPAPI Vault는 Artifact나 Git에 업로드하지 않았다.
- [통합 검증 증거 Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47975684018/artifacts/16130701360): **2027-01-07 12:09:03 KST 만료**, ZIP SHA-256 `37225c6a59a21b9df0c4b656e8e93d8722939a67c90db0705655f8a1232f7030`.
- [원본 GUI 증거](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47973232303/artifacts/16128708373)는 그대로 보존. ZIP SHA-256 `0e36eac83c035907c08de4e1679a0f81cc589ee38ae0efcc0366b2e98aaa0c85`.

**증거 해시 보정:** 원본 GUI JSON의 pdf/xlsx.sha256와 OUTPUT-SHA256SUMS.txt는 검사기가 Buffer를 JSON 직렬화한 값의 SHA-256이다. [고정 controller의 계산식](https://github.com/school-health-hub/BOGUNON_DESK/blob/3a92f2e7c94a9c048e82160195269845dbeb4acf/scripts/qa/desk1516-gui.mjs#L9)과 원본 ZIP/기존 표현 해시를 모두 검증했다. 실제 파일 바이트 해시는 최종 증거의 **RAW-OUTPUT-SHA256SUMS.txt / CORRECTED-OUTPUT-HASHES.json**과 아래 표를 사용한다. 원본 데이터/JSON은 수정하지 않았다. EXE 및 Artifact ZIP 해시는 이 오류와 무관하다.

| 실제 출력 파일 | 결과 | 보정된 raw 파일 SHA-256 |
|---|---|---|
| attendance-2026-04-19.pdf | 1페이지 · A4 | `d02a6d223966184d3c34716f9131601a25b2c97ce450e51e0b2f596edb7586a6` |
| attendance-2026-05-31.pdf | 2페이지 · A4 | `63f227cc123e9321ec8acfd085ce9239c319595a1aac5aa3c7bd0cbff878be0b` |
| payment-2026-04-19.pdf | 1페이지 · A4 | `0ea13b969d76b71793c250bd6e7f3cdfbe9480215f9bd30119b823ce602559a7` |
| payment-2026-04-prior.xlsx | 1,262,500원 | `e5fabea279b035fd64cd471eea3352e1470b59122cd560488c43f936f0e99282` |
| payment-2026-06-successor.xlsx | 30,000원 | `1c6d0c5508f7745ad594af1dd539ceaf50810314b5cde5e83691860183401d17` |

## 화면 인덱스

모두 합성 데이터의 실제 Windows Electron 화면이며 임의 UI 합성/운영 데이터 검증이 아니다. 아래 PNG는 Git에도 보존했다. 그 외 등록·조회·전환·Main 확인창 원본 PNG/PDF/XLSX는 위 증거 Artifact에 있다.

| 화면 | 파일 |
|---|---|
| 수정 전 예상액 혼용, Source 06e612ff(타입 수정만 적용) | [Before](evidence/desk1516-windows/before-budget-estimate.png) |
| 수정 후 5월 상단 집행액·잔액 | [Dashboard](evidence/desk1516-windows/04a-budget-dashboard.png) |
| 공통 5월 예산·20.9% | [Budget](evidence/desk1516-windows/04-budget-common-fixture.png) |
| 출근관리부 19행 | [Preview](evidence/desk1516-windows/preview-attendance-2026-04-19.png) |
| 출근관리부 31행 | [Preview](evidence/desk1516-windows/preview-attendance-2026-05-31.png) |
| 무날인 지급명세서 | [Preview](evidence/desk1516-windows/preview-payment-2026-04-19.png) |
| 980×700 / 900×680, 4월 조회 | [980](evidence/desk1516-windows/07-instructor-980.png) · [900](evidence/desk1516-windows/07-instructor-900.png) |

![5월 공통 예산](evidence/desk1516-windows/04-budget-common-fixture.png)

![이전 강사 출근관리부](evidence/desk1516-windows/preview-attendance-2026-04-19.png)

## 남은 NOT RUN 및 승인 경계

- 실제 Hosted Auth/운영 계정·학교·BFF/운영 DB 설치·54 RPC와 신규 Instructor 운영 활성화: **NOT RUN / HOLD**, 별도 승인.
- packaged 앱의 운영 공동 업무 양성 연결: **NOT RUN**, 일반 실행 CLOSED 유지. unpackaged Windows 합성 QA와 구분.
- 실제 OS 인쇄 대화상자/물리 프린터/종이 여백·출력 잘림, Excel 앱에서 열기, native 파일 선택창 직접 조작: **NOT RUN**.
- OS DPI 125%·150%, 다중 모니터·다른 PC: **NOT RUN**. 창 bounds/콘텐츠 확대에서 OS DPI를 추정하지 않았다.
- 새 NSIS 설치·업그레이드·재설치: **NOT RUN**. 기존 일반판 설치/데이터 보존 증거는 역사적 범위를 유지한다.
- EXE는 **NotSigned**, 이 패키징 PASS는 공개 출시 승인/서명 보안 검증이 아니다.
- 정식 integration/main 반영·운영 DB 적용·공개 Release·자동 업데이트 송출·정식 기능 활성화는 수행하지 않았다. 후속 후보와 제품 패치 검토 후 별도 승인한다.

[보정된 상세 결과](evidence/desk1516-windows/RESULT.json)에는 실제 Source·GUI 단계·파일 요청 ID·창 표시 상태·개인 논리 스냅샷 해시·출력 raw hash·최종 후보 메타데이터를 기록했다.
