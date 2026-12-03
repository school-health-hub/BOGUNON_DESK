# OFFICIAL-DOCUMENT-TO-CALENDAR-01

2026-12-03 KST. 관련 [Issue #33](https://github.com/school-health-hub/BOGUNON_DESK/issues/33).

## 기준

- 출발 QA HEAD: 0fec582251b8b1a05c8b914b2f529f143fbaf74f.
- 원본 QA 브랜치: codex/google-oauth-product-final-01.
- 독립 후보: feature/official-document-to-calendar-01.
- 제품 Source 및 최종 검증 controller: 3412d33b2cccb6e04569baac792f368b2714c01e.
- [Windows Actions 47010807344](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47010807344).
- 기존 실제 Google CRUD·계정 복원: [GOOGLE-CALENDAR-LIVE-VERIFY-03](GOOGLE-CALENDAR-LIVE-VERIFY-03.md)의 Source dde0e10c1b708101ecd0d5281dcef9017dde1745 PASS를 재사용한다. 해당 기록의 종일 일정 생성·제목 수정·삭제·복원이 대상이며, 시각 수정과 기존 일정 별도 표시의 NOT RUN은 승격하지 않는다.

## 구현

기존 공문 AI/로컬 요약 결과의 **할 일로 등록** → 기존 일정 폼 사전입력 → 사용자 수정·확인 → 기존 DESK 로컬(BOGUNON) 또는 Google Calendar 선택 → 명시적 저장이다. 버튼만 누르면 등록하거나 AI를 호출하지 않는다.

BOGUNON 대상은 기존 개인 로컬 Event 저장소다. 새 Task DB나 Hosted SCHOOL 일정은 아니다. 기존 요약 업무 후보 검토와 로컬 Task 저장 기능도 그대로 유지한다.

- 기존 OfficialDocumentLocalSummary, summaryExtractor, summaryToQuickAddDraft를 재사용했다. 기존 formatter/AI prompt의 7개 구역을 필드로 매핑하는 얇은 어댑터이며 새 AI·HWP/PDF/OCR·날짜 추론 엔진은 없다. 알 수 없는 자유 문장은 기존 추출기를 사용하고 누락 내용은 사용자가 입력한다.
- 제목은 첫 업무 후보, 없으면 기존 원고/업무명 힌트를 사용한다. 기한·제출방법·대상·세부 업무·자료·붙임을 설명에 채운다.
- 연월일이 명확하고 기존 Event 규칙에 맞는 경우에만 날짜를 채운다. 연도 없음·기간·복수 날짜·예정/미정·잘못된 날짜는 빈 입력과 확인 안내를 남긴다. 오늘 날짜로 확정하지 않는다. 시각은 추론하지 않고 기존 폼에서 확인한다.
- 원문 전체·파일 경로·담당자 연락처는 자동 전달하지 않는다. 요약 문구에도 개인정보가 있을 수 있어 외부 Google 저장 전 제거·검토 안내를 표시한다. 설명 4,000자 제한은 기존 계약이며 초과 시 안내한다.
- 초안은 세션 메모리에만 존재한다. 원문·원고를 닫거나 덮어쓰지 않는다. 기존 busy 경계로 폼 뒤의 원문 변경을 막고, 원문 버전이 바뀐 과거 제안의 버튼은 차단한다.
- LocalCalendarPanel에 선택적 initialDraft/onSaved만 추가했다. Main/Preload/IPC·저장 DTO·OAuth·DPAPI·캘린더 API는 무변경이다.
- 동일 세션·동일 분석 결과의 UUID를 유지한다. 기존 저장 중 잠금과 재시도 경계를 사용하며 성공 확인 후에만 완료로 표시하고 재등록 버튼을 막는다. 실패 시 로컬 자동 대체 저장은 없다.
- 사전입력 폼의 편집 취소는 공문 화면으로 복귀한다. 공문 초안 UUID가 실제 저장된 경우에만 해당 분석 결과의 등록 완료로 처리하며, 다른 일정 저장을 완료로 오인하지 않는다.
- 새 CSS/디자인 시스템 없이 기존 TD2 Soft Rose/Bento SurfaceDialog와 일정 폼을 사용한다. 홈·Dock·위젯 geometry·모달 z-index 정책은 변경하지 않았다.

현재 확인한 Electron 공문 가져오기 UI/계약은 PDF/HWPX/ODT와 텍스트 요약이다. HWP·이미지·스캔 OCR 지원을 새로 만들거나 모든 형식의 실파일 시험 PASS를 주장하지 않는다. 기존 입력 경로가 제공하는 요약 결과의 연결이며 파일 엔진별 시험은 이번 범위에서 NOT RUN이다.

## 변경 파일

- electron-p0/renderer/official-document/OfficialAiWorkflow.tsx: 기존 요약 결과에 진입 버튼 연결.
- electron-p0/renderer/official-document/OfficialCalendarHandoff.tsx: session-only 초안·확인 저장·취소·완료 상태.
- electron-p0/renderer/official-document/calendarDraft.ts: 기존 결과 필드의 얇은 매핑.
- electron-p0/renderer/local-calendar/calendarPrefill.ts: 선택적 사전입력 타입.
- electron-p0/renderer/local-calendar/LocalCalendarPanel.tsx: 기존 폼 초깃값·취소·완료 callback.
- electron-p0/tests/official-calendar-handoff.test.tsx: 변경 경로 집중 회귀.
- .github/workflows/windows-product-qa-01.yml: 기존 비공개 Windows 패키징 재사용. 전용 브랜치/메시지 조건과 테스트·타입 검사 후 빌드. 새 workflow 없음.

원본 prompt·추출기·문서/OCR 엔진·Main/Preload·OAuth·저장 API/스키마·개인 데이터·Workspace Gate·native CLI 소스는 무변경이다.

## 집중 검증

Windows runner에서 **43 PASS / 0 FAIL**, Renderer 및 tests strict 타입 검사 PASS. 실제 Windows Electron GUI와 jsdom은 구분한다.

| 범위 | 건수 | 검증 |
| --- | ---: | --- |
| 새 공문→일정 | 14 | 기존 분석/7구역 매핑, 불확실한 기한, 버튼·사전입력·수정, 기존 LocalEventStore 실제 임시 JSON 저장, 중복/취소/UUID, Google 대상·403·재시도·로컬 대체 방지, stale 차단, 취소 복귀, 다른 일정 완료 오판 방지 |
| 기존 공문 AI | 8 | 원고 분리·기존 분석/수정·전송 승인·실패/취소/늦은 응답 |
| 기존 요약 Task | 6 | 개인 Task 실제 저장·복원·충돌·중복 방어 |
| 기존 로컬 Calendar | 7 | 생성·수정·삭제·복원·실패·중복·revision·Task 분리 |
| 기존 Google 생성 UI | 8 | 대상 선택·DTO/KST·실패/UUID 재시도·권한·계정 변경·patch/delete 재진입. IPC fixture |

LocalEventStore 시험은 합성 임시 파일과 기존 Main 핸들러를 사용했다. Google fixture는 실서버 HTTP 호출이 아니며 실제 CRUD PASS로 표시하지 않는다. 기존 Google 로그인/실제 CRUD, 전체 GUI·루트 Tauri·학교 PC 빌드는 반복하지 않았다. Electron production build 및 beforePack 필수 감사는 패키징 과정에서 수행한다.

### 자체 보완 이력

- 첫 실행 47008743389: 40 PASS/1 FAIL. 새 테스트에서 같은 이름의 화면 영역/select를 혼동해 combobox 역할로 정확히 지정했다.
- 두 번째 47009100679: 41 PASS. 테스트의 unknown IPC 입력 속성 접근으로 tests strict 오류가 나서 shape assertion으로 보완했다. native 빌드 전 중단했다.
- 중간 후보 f9e6d9def6a2213fbffb9e32abbf1f57fae1c1a7는 41건/타입 통과 후 빌드됐으나, 추가 경계 검토로 취소 및 다른 일정 저장의 완료 오판 가능성을 발견했다. 2건을 추가하고 최종 후보에서 수정했다. 중간 후보는 최종 실행본으로 사용하지 않는다.
- 최종 3412d33b2cccb6e04569baac792f368b2714c01e: 43건·타입 PASS. assertion 삭제·skip·타입 검사 우회 없음.

## Windows 패키징 상태

최종 [Actions 47010807344](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47010807344)는 **SUCCESS**다. Windows Server 2022 x64 / Node 24에서 고정 Source 3412d33b2cccb6e04569baac792f368b2714c01e를 빌드했다. 보고서 commit과 제품 Source는 다르다.

| 항목 | 결과 |
| --- | --- |
| 집중 회귀 | 43 PASS / 0 FAIL |
| Renderer/tests strict | PASS. native 빌드 전에 검사 |
| Electron Main/Renderer/tests 및 production build | PASS. 기존 build.mjs 사용 |
| native CLI 5개 | Windows release build·beforePack PASS. 기존 소스 보존 |
| OCR | 기존 패키징 runtime integrity PASS. 새 GUI OCR 시험 아님 |
| NSIS·Portable | 생성 PASS. 설치/GUI 실행 아님 |
| 실제 ASAR | Source 일치, dirty=false, beta.16, 승인 product OAuth 설정 일치 및 QA OAuth 파일 제외 PASS |
| 암호화 | 기존 BOGC01 AES-256-GCM 복호화 roundtrip PASS |
| 실제 새 공문 기점 Google 서버 등록·Windows GUI | NOT RUN |

전체 테스트/로그인/GUI를 반복한 것이 아니다. beforePack이 요구하는 기존 자원 감사는 패키징 과정에서 수행했다. 테스트 fixture 선택자 및 타입 보완 2회, 공문 취소/완료 경계 보완 1회를 기록했다. 중간 소스의 빌드 결과는 최종 Source의 증거로 승계하지 않는다.

### 최종 후보

| 후보 | 파일명 | bytes | SHA-256 |
| --- | --- | ---: | --- |
| Portable | BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196,066,805 | A52ED52A9072EE3362760F7306D33A34794D869237B244A031DF76F35AF072D6 |
| NSIS | BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214,973,197 | C61A4196232722EF8CCA54675542C8062A2EA14C84AB78076DF755F5092D0FCD |

[암호화 Artifact 15675169790](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47010807344/artifacts/15675169790)

- 이름: google-oauth-product-private-47010807344.
- 다운로드 ZIP: 411,218,574 bytes.
- ZIP SHA-256: 339d54d79270c80d11a84ac274067ce64ab057836c23e1afa122830b5c9aecf5.
- 만료: **2026-12-17 10:37:57 KST**. 12월 18일 출시 목표보다 먼저 만료되므로 사용 시 승인된 비공개 F: 경로에 미리 보존한다. 공개 재업로드하지 않는다.
- EXE는 candidates.zip.bogc 안에만 있다. 공개 Artifact에는 암호문 및 비밀정보 없는 CANDIDATES.json·체크섬·ASAR 결과·집중 테스트 요약만 올렸다.
- 기존 Secret/Client ID/지문/암호/사용자 토큰을 출력하거나 Git에 넣지 않았다. 최종 job 로그의 실제 Google client ID·client secret·access/refresh token·private-key 패턴 검색 0건. 모든 비밀정보 검출의 완전한 보증은 아니다.
- private config/ZIP 정리 step PASS. runner의 나머지 패키징 디렉터리는 일회용 작업 공간이며 평문 업로드하지 않았다. GUI 앱을 실행하지 않았으므로 새 앱 종료/잔여 프로세스 0개는 주장하지 않는다.

Source 3412d33b2cccb6e04569baac792f368b2714c01e와 위 해시의 실행본이 최종 후보다. 중간 f9e6d9d 후보와 파일명이 같더라도 해시가 다르므로 혼용하지 않는다.

## 현장 검증·보호

새 UI 코드이므로 기존 실행본을 사후 수정하지 않고 새 패키지가 필요하다. 기존 승인된 비공개 OAuth 설정/암호화 절차를 재사용한다. 실제 Google 계정·Cloud 설정·캘린더를 새로 만들거나 OAuth/CRUD 전체를 반복하지 않는다.

새 실행본을 기존 격리 QA 프로필로 사용해 변경 경로만 확인한다: 합성 공문 결과 → 할 일로 등록 → 제목/기한/설명 검토 → 선택한 기존 대상에 한 건 저장. Google을 확인할 때는 기존 QA 전용 Calendar에만 등록하고 방금 생성한 합성 일정만 정리한다. 이 새 공문 기점의 실제 서버 반영 및 Windows GUI는 **NOT RUN**이다.

학교 PC 빌드·Playwright·NSIS 설치·운영 설치본 교체·프로필/Vault 초기화/복사·실제 학교 자료·운영 DB 접근은 하지 않는다. 새 Artifact의 새 해시를 사용하고 이전 Artifact 전용 복호화 wrapper를 그대로 실행하지 않는다.

후보 브랜치만 보존하며 원본 QA·integration/main 병합·공개 Release·배포는 수행하지 않는다. 로컬 executor가 없어 로컬 clean/upstream 0/0은 주장하지 않는다. 보고서 HEAD와 검증 제품 Source는 구분한다.


## 최종 판정과 인계

**CONDITIONAL** — 요청한 기존 기능 연결 구현·43개 집중 회귀·타입/빌드·Windows 비공개 후보 패키징은 PASS다. 실제 Google OAuth/기본 CRUD는 기존 현장 PASS를 재사용한다. 새 공문 진입점에서 실서버에 한 건 등록하는 경로 및 새 Source의 Windows 실화면은 NOT RUN이다.

후보를 확인할 때는 기존 QA 앱을 정상 종료한 뒤 기존 QA root/TEST_RUN/Windows 사용자와 DPAPI 프로필을 유지한다. 프로필을 복사·초기화하지 않는다. 승인 F: 비공개 폴더에 새 Artifact를 내려받아 위 ZIP 해시를 대조한다. 직접 envelope 안의 ENCRYPTED-SHA256SUMS.txt와 실제 candidates.zip.bogc 해시를 확인한 뒤, 기존 google-oauth-stream-decrypt-01.mjs의 두 번 인증 CLI 및 사용자 보안 프롬프트를 사용한다. 기존 큰 메모리 decrypt 명령이나 옛 Artifact 전용 wrapper를 그대로 쓰지 않는다. 두 GCM 인증·최종 ZIP·새 Portable 해시가 모두 맞아야 실행한다. 이 새 번들의 현장 복호화는 NOT RUN이다.

기존 [GOOGLE-CALENDAR-CREATE-FIX-01](GOOGLE-CALENDAR-CREATE-FIX-01.md)의 비공개 복호화/단일 실행 계약을 재사용하되 **그 문서의 옛 고정 해시 대신 이 보고서의 새 Artifact/EXE 해시**를 사용한다. 암호는 인수·Git·채팅·로그에 넣지 않는다.

새로운 현장 확인은 합성 분석 결과에서 이 버튼으로 기존 QA Calendar 또는 로컬 대상에 등록하는 한 경로만 대상으로 한다. 원문 대조·필드 수정·저장 전 취소가 정상인지 확인하고, Google에 저장했다면 방금 만든 합성 일정만 정리한다. 기존 Google Cloud 설정·OAuth 클라이언트·계정·Calendar 생성·로그인/CRUD 전체 시험을 반복하지 않는다.

후보 브랜치만 일반 fast-forward ref 갱신으로 보존했다. 보고서 추가/갱신은 docs-only이며 제품 Source를 바꾸거나 패키징을 재실행하지 않는다. 원본 QA 브랜치와 integration/main·운영 설치본·사용자 데이터는 보존한다. 공개 Release·배포는 수행하지 않는다.
