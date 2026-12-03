# BOGUNON-CALENDAR-INTEGRATION-FINAL-01

관련 Issue: #33. 출발 HEAD 6085c42912f6c18db3d95792638ca0eb09262456 / 이전 제품 Source 3412d33b2cccb6e04569baac792f368b2714c01e.

## 결과와 검증 경계

최종 판정: **CONDITIONAL — 구현·격리 계약 검증·Windows 패키징 결과와 실제 Hosted 확인을 분리한다.**
제품 Source: 81898e9a86c792e7e98cc0899ffc3bd3b23a2bf9
보고서 HEAD는 이 Source 이후 문서 커밋이다. 기존 공식문서 브랜치와 integration/main은 변경하지 않는다.

BOGUNON 온라인은 DESK 로컬의 별칭이 아니다. 기존 온라인 BOGUNON 앱의 Supabase public.events에 접근하는 Main 전용 경로를 추가했다. Google Calendar와 DESK 로컬 저장은 기존 구현을 유지한다. 운영 DB에 SQL, migration, 권한 변경을 실행하지 않았다.

## 확인한 기존 앱 계약

읽기 전용으로 확인한 원본:
- sungandi86-max/bogunon @ 062fdb4337e481459b8d6800bbae8b9d9c9d4b5a
- lib/work-items/repository.ts saveEvent/removeWorkItem
- types/database.ts EventRow
- 20260717082824_phase_3_tasks_events_mvp.sql의 소유자 RLS 및 updated_at 트리거
- 20260718171000_extend_event_schedule_fields.sql
- 20260724120000_add_event_categories_workout_links.sql

고정 기존 프로젝트 origin은 config/production-supabase.json 계약을 재사용한다. 웹 앱의 현재 배포 환경변수와 실제 Hosted 스키마·열·정책·계정 일치는 운영 DB에 접속하지 않았으므로 NOT VERIFIED다. 공개 설정이 동일하다는 이유만으로 실제 계정 연동을 PASS로 선언하지 않는다.

기본 이벤트:
- events.id = 요청 UUID, user_id = 기존 Supabase 검증 사용자 UUID
- title/area/start_date/end_date/is_all_day/start_time/end_time/location/description
- end_date는 종일 포함 종료일이며 표시에서만 exclusive end로 변환
- timed end_time=null은 허용하고 종료 미지정으로 표시; 저장된 end_date까지 화면에 배치하되 서버에 임의 종료 시각을 쓰지 않음
- memo/event_type/반복·프로젝트·실무·운동·대회 연결은 편집 시 보존
- 소유자 RLS는 auth.uid() = user_id; anon 접근 금지
- 기존 웹 앱은 무조건 최신 쓰기를 할 수 있으므로 이후 외부 변경까지 잠그는 계약은 아님. DESK는 expected updated_at 조건부 PATCH/DELETE를 사용한다.

반복·프로젝트·실무·운동·대회 연결 일정은 조회 가능하나 관계 보호를 위해 DESK 수정·삭제는 차단하고 원래 BOGUNON 앱으로 안내한다. 프로젝트/반복 편집 UX를 임의로 새로 구현하거나 기존 관계를 끊지 않는다. 일반 단일 이벤트 CRUD와 구분되는 잔여 범위다.

## 구현 구조

- account-service.ts: 기존 DPAPI/공식 Supabase SDK/PKCE 재사용. Main 내부에서 세션 만료 확인·refresh·getUser 검증 후 UUID/epoch를 대조한다. 토큰은 callback의 Main 메모리에서만 사용한다. 서버 응답도 선언된 일정 필드만 복사하여 예상하지 못한 토큰·권한 메타데이터를 Renderer에 전달하지 않는다.
- bogunon-calendar-http.ts: 별도 메모리 Electron session, 고정 origin/rest/v1/events 및 제한 메서드·쿼리만 허용. 범용 URL/RPC proxy 없음. 기존 Auth/user_settings 네트워크 허용 목록은 그대로 유지.
- bogunon-calendar-ipc.ts + 양쪽 Preload: status/list/write와 무데이터 변경 알림만 노출. 정확한 Main/Palette window/frame/URL 검사. Palette에 일반 account/business API를 노출하지 않음.
- HTTP: verified bearer + public publishable/anon key, redirect:error, credentials:omit, no-store. 요청 32KiB, 응답 1MiB/페이지, 조회 50개/페이지·최대 2000개 및 4MiB, 조회 범위 100일 이하. 초과는 실패이며 잘린 결과를 동기화 성공으로 처리하지 않음.
- insert: 안정 UUID 및 서버 readback. 모호한 네트워크 실패/409는 동일 UUID·전체 입력 일치 시에만 기존 저장을 확인. upsert 및 다른 저장소 fallback 없음.
- patch/delete: 소유자·ID·updated_at 필터, 0행/버전 변경 충돌 거부. 성공 응답 후 재조회. 원격 오류 payload·토큰을 Renderer/로그에 반영하지 않음.
- BogunonCalendarRuntime: 계정/epoch/조회 범위별 메모리 읽기 상태. 로그아웃/계정 변경 시 이전 목록과 늦은 응답 무효화. 동일 계정의 정상 세션·학교 상태 갱신은 편집 중 초안을 제거하지 않음. 30초 visible 재조회, focus/online/수동 갱신/쓰기 알림 재조회. 실패한 같은 범위의 목록은 지난 결과로 표시하고 수정 차단. 영구 온라인 캐시/오프라인 쓰기 큐 없음.
- LocalCalendarPanel: BOGUNON 온라인 / Google Calendar / DESK 로컬을 명시 선택. 기본은 기존 DESK 로컬. 계정 변경 후 온라인 대상 재선택 필요. 각 출처 배지 및 (source,account,calendar,event) 식별자.
- BogunonEventEditor: 온라인 원본에만 수정/삭제, 사용자 확인·중복 클릭 잠금·서버 버전 확인.
- Dashboard projection/CalendarWidget: 세 출처 함께 표시, 클릭 시 올바른 편집기. 개인 Task/Event/Finance/Inventory 저장소 자동 업로드 없음.
- OfficialCalendarHandoff: 기존 AI 결과의 제목·마감일·설명 프리필과 검토를 그대로 사용. 새로운 AI/OCR/HWP/PDF 엔진 없음. 선택한 서비스로만 1회 저장. 불확실한 날짜 직접 확인. 원문 전체 자동 전송 없음.

BOGUNON 계정과 Google Calendar 계정은 별개다. Google 연결만으로 BOGUNON 저장을 허용하지 않는다. BOGUNON 로그인은 기존 앱 연결 설정 화면을 사용한다. Google OAuth/PKCE/state/nonce/DPAPI 및 SCHOOL Workspace CLOSED gate는 변경하지 않는다.

## 변경 파일

신규 제품:
- electron-p0/bogunon-calendar-protocol.ts
- electron-p0/main/bogunon-calendar-http.ts
- electron-p0/main/bogunon-calendar-ipc.ts
- electron-p0/renderer/bogunon-calendar/{model.ts,BogunonCalendarRuntime.tsx,BogunonEventEditor.tsx}

기존 연결:
- electron-p0/main/{account-service.ts,main.mts}
- electron-p0/preload/{preload.cts,palette-preload.cts}
- electron-p0/renderer/{P0App.tsx,palette/PaletteApp.tsx,adapters/workspace.ts}
- electron-p0/renderer/google-calendar/{read-model.ts,dashboard-projection.ts}
- electron-p0/renderer/local-calendar/LocalCalendarPanel.tsx
- electron-p0/renderer/official-document/{OfficialCalendarHandoff.tsx,calendarDraft.ts}
- src/widgets/CalendarWidget.tsx
- src/workspace-data/WorkspaceDataContext.tsx

검증/패키징:
- electron-p0/tests/bogunon-calendar-{http,ipc,ui}.test.*
- electron-p0/tests/account.test.ts
- scripts/qa/bogunon-calendar-{fixture.sql,postgrest-qa.mjs,config-check.mjs}
- electron-p0/builder.json (신규 protocol.js 하나만 기존 ASAR 허용 목록에 추가)
- scripts/electron-p0/runtime-package.test.mjs (신규 계약/HTTP/IPC 포함 필수 검증 추가)
- .github/workflows/windows-product-qa-01.yml (기존 workflow 확장; 신규 workflow 없음, 실제 build/ASAR 검증을 native 컴파일보다 먼저 실행)

## 실행 및 증거

최종 Actions: https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47022062707 — SUCCESS.
제품/컨트롤러 Source 둘 다 `81898e9a86c792e7e98cc0899ffc3bd3b23a2bf9`.

| 범위 | 결과 | 의미 |
| --- | --- | --- |
| 집중 Vitest 9개 파일 | **78 PASS / 0 FAIL** | Main HTTP/IPC/계정 lifecycle, Renderer BOGUNON·기존 local/Google/공문 프리필 회귀; UI는 jsdom |
| Main/Preload·Renderer·tests strict TypeScript | **PASS** | Ubuntu 및 실제 Windows runner; 루트 전체 기존 타입 오류 검사를 새로 통과했다고 주장하지 않음 |
| 실제 로컬 PostgreSQL 17.6 + PostgREST v16.6 HTTP | **10 PASS** | 서명/만료 JWT, anon·다른 사용자 차단, 두 직접 클라이언트의 CRUD 상호 조회, UUID 재시도, version 충돌, memo 보존 |
| Electron production build | **PASS** | Windows, 새 Source |
| ASAR runtime graph | **4 PASS / 0 FAIL** | 패키징 전·beforePack 동일 필수 검사; 두 실행을 8개의 독립 케이스로 합산하지 않음 |
| CLI 5개 + OCR | **Windows 빌드·포함/무결성 PASS** | 기존 helper source/출력 계약 변경 없음; 실제 사용자 기능 실행 PASS로 확장하지 않음 |
| 실제 Hosted BOGUNON 앱 ↔ DESK CRUD | **NOT RUN** | 승인된 대화형 계정 로그인/실제 프로젝트 스키마 확인 필요 |
| 새 Source Windows 실제 GUI 및 Google 실제 요청 | **NOT RUN** | 기존 GC-09/현장 Google CRUD·복원 PASS는 해당 과거 Source의 증거 |

로컬 HTTP 증거: https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47022062707/artifacts/15679032629
Artifact ZIP digest: `sha256:5452b3f03942fa468fe4cdc8499f9b734b639161ee56e8f28387ea30ba47c4d8`.
합성 DB는 테스트 종료 시 소유 컨테이너·anonymous volume·network만 제거했다. 운영 Supabase SQL·Auth·데이터에 접속하지 않았다.

격리 SQL fixture는 실제 온라인 앱 계약에서 파생한 합성 검증 전용이다. Supabase Auth 로그인이나 운영 migration으로 사용하지 않는다. 로컬 JWT는 테스트 issuer의 HS256이며 실제 PostgREST가 서명/만료를 검증한다. Main AccountService의 getUser 경계는 별도 mock 회귀에서 확인한다.

Windows의 집중 Vitest UI는 jsdom이며 실제 Windows Electron GUI/실제 Hosted 서버 검증으로 표시하지 않는다. 기존 Google 실제 CRUD/계정 복원 현장 PASS는 역사적 증거로만 보존한다. 이번 Source의 실제 Google 호출을 수행했다고 주장하지 않는다.

## 발견·수정 사항

| 항목 | 원인과 최소 수정 | 검증 |
| --- | --- | --- |
| Main NodeNext import | shared read-model의 신규 type import에 .js 확장자 필요 | Main/Preload strict compile |
| 신규 공문 연계 테스트 fixture | 필수 onBusyChange callback 누락; 제품 로직을 바꾸지 않고 fixture 보완 | 공식 결과 → BOGUNON 대상 테스트 |
| 연결 일정 보호 | 기존 운동 기록/반복/프로젝트/실무 관계가 일반 편집기 범위를 초과 | Main 차단 + Renderer 읽기 전용; legacy exercise/null event_type 포함 |
| 종료 시각 미지정 | 같은 시각의 임의 종료값을 서버에 만들지 않고 저장된 end_date까지 화면에 표시 | 날짜 범위 회귀 |
| 동일 계정 갱신 | 모든 계정 publish에서 변경 신호를 보내면 편집 초안이 불필요하게 닫힐 수 있음 | 상태/UUID 변경 때만 알림; 동일 계정 refresh 보존·logout 무효화 |
| DTO 경계 | 서버의 선언되지 않은 필드를 그대로 전달하지 않도록 whitelist 복사 | 추가 access_token/user_metadata 필드 제외 회귀 |
| 실제 Windows beforePack 실패 | 신규 root protocol 파일이 기존 ASAR 파일 목록에서 빠짐 | 해당 파일만 추가, 필수 graph assertion 및 누락 차단 검사 유지 |
| workflow 경로 필터 | account-service/account test만 변경하면 새 run이 생기지 않는 경로 누락 | 관련 bridge·계정·builder·검사 경로 추가; 신규 workflow 없음 |

서로 다른 결함을 구분했으며 동일 결함을 근거 없이 반복 시도하거나 skip/assertion 제거로 통과시키지 않았다. 연결 일정 보호는 일반 종류와 legacy null 판별을 두 번 보완했고, 나머지 발견 원인은 각각 한 번의 직접 수정으로 처리했다. 중간 Source의 PASS/후보를 최종 Source로 승계하지 않는다.

## 패키징과 보안

**NSIS·Portable 패키징 및 승인 OAuth/공개 Auth 설정 검사 PASS.**
검사 대상은 실제 `release-electron-p0/win-unpacked/resources/app.asar`이며 기존 builder 경로에서 두 후보를 생성했다.
내장 build-meta Source = `81898e9a86c792e7e98cc0899ffc3bd3b23a2bf9`, dirty=false; GC-09 fingerprint/제품 설정 일치, QA OAuth 파일 제외.
신규 protocol/HTTP/IPC의 실제 ASAR runtime graph 포함을 확인했다.
기존 계정 연결용 공개 설정은 고정 origin 및 publishable/anon 종류 검사 두 번(build, ASAR) 통과; service_role/server secret은 거부한다.

| 후보 파일 | 크기(bytes) | SHA-256 |
| --- | ---: | --- |
| BOGUNON-DESK-2.0.0-beta.16-win-x64.exe | 196076212 | `C94065E7D2F8A5CFAD3823BEEB71DD8FEAE33710D29310FE8EE2B225132B1197` |
| BOGUNON-DESK-Setup-2.0.0-beta.16-x64.exe | 214984127 | `A4F13272469376767509559B2CD6D30D3249CA1894A51A01A8070B221F41DB28` |

암호화 후보: https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47022062707/artifacts/15679943459
- 업로드 ZIP: 411240288 bytes
- Artifact ZIP SHA-256: `sha256:372336a5f4d7a0305305363e83e4c3e533606f06813614f21c369f7b2f93a3e8`
- 내용: AES-256-GCM candidates.zip.bogc, ENCRYPTED-SHA256SUMS, 후보 해시·설정 검증·집중 테스트 요약. 평문 EXE 업로드 없음.
- 기존 승인 passphrase로 암호화 및 복호화 roundtrip PASS; OAuth Client ID/secret·지문·암호·사용자 JWT를 보고서에 포함하지 않음.
- 만료: 2026-12-17T03:05:39Z = **2026-12-17 12:05:39 KST**. 만료 전 승인된 비공개 보관처로 암호화 상태 보존 필요.
- 이 최종 Source/해시만 인계 대상으로 사용한다. 중간 run의 Source/후보를 대체 사용하지 않는다.

변경 파일 30개 범위의 패턴 검사에서 개인 키·.env 추가 없음. 토큰 형태 리터럴은 명시적인 합성 테스트 fixture 두 파일뿐이며 운영 자격증명이 아니다. Google OAuth 및 artifact 암호는 기존 Secrets로 공급하고 값을 Git/보고서에 저장하지 않았다. Supabase publishable key는 사용자 세션 토큰이나 서버 비밀키가 아닌 기존 공개 클라이언트 설정으로 구분한다.
원래 TD2 CSS·Dock/QuickMemo·geometry·AccountVault·CLI source·SCHOOL SQL 파일 변경 없음.

기존 승인된 GC-09 OAuth 입력·지문 검증과 AES-256-GCM 비공개 후보 업로드를 그대로 재사용한다. 평문 EXE/Client JSON/DPAPI vault/사용자 토큰을 artifact에 올리지 않는다. 기존 Supabase 공개 Repository Variables를 빌드에 주입하고, 실제 build/ASAR account-config.json이 고정 origin과 공개 클라이언트 키인지 값 출력 없이 검증한다. 공개 클라이언트 설정은 service_role/서버 secret과 구분한다.

기존 native CLI 5개·OCR는 beforePack/manifest/hash 경계를 유지한다. 현재 후보는 기존 제품 설치본/학교 PC 프로필을 덮어쓰지 않는다.

## 남은 현장 검증

실행 파일은 기존 F: 비공개 폴더의 새 하위 디렉터리에만 풀고 기존 EXE를 덮어쓰지 않는다. 프로필·DPAPI Vault를 복사하거나 초기화하지 않는다.

새 Portable은 기존 2패스 스트리밍 복호화 도구로 새 후보의 checksum과 암호문 manifest를 검증한다. 이전 Artifact 전용 하드코딩 PowerShell wrapper는 사용하지 않는다. 기존 F: 비공개 QA 폴더, Windows 사용자, TEST_RUN, QA 프로필 및 DPAPI Vault를 보존한다. 학교 PC에서는 빌드/Playwright를 실행하지 않는다.

승인된 합성 전용 기존 계정/캘린더에서만:
1. 기존 QA 앱 정상 종료 후 Guardian 경량 수동 실행 기준 확인. 새 Portable 단일 실행 및 기존 BOGUNON/Google 계정 복원. 두 연결 상태를 별도로 확인.
2. BOGUNON 온라인을 명시 선택하여 합성 일정 1건 저장. 실제 웹 앱에서 같은 사용자로 조회. 웹 앱에서 만든 별도 합성 일정이 DESK 수동 재조회/30초 재조회에 표시되는지 확인. 두 방향 수정/삭제는 이번 생성 건에만 수행. 기존 실사용 일정 금지.
3. Google은 기존 QA Calendar만 선택. 통합 화면의 대상 구분·기존 수정/삭제 동작 확인. 과거 실제 CRUD PASS를 새 Source의 PASS로 승계하지 않음.
4. 공문 기존 합성 결과 → 할 일로 등록 → 프리필 검토·수정 → BOGUNON/Google 각각 선택한 한 서비스에만 1건 생성. 취소 시 미저장.
5. BOGUNON 계정 전환/로그아웃, 오프라인, 권한 거부, 웹 동시 수정 후 DESK 충돌 안내. 다른 서비스 자동 저장 및 다른 계정 데이터 표시가 없어야 함.
6. 1280×800/900×680/최대화의 새 BOGUNON 편집기·세 대상 선택·Dock 확인, 정상 종료와 QA 프로세스 잔여 확인.

운영 사용자/DB/권한 설정, OAuth 허용 목록, Google Cloud 설정, SCHOOL Gate를 임의 변경하지 않는다. Hosted 대상 불일치 또는 schema/RLS 호환성 실패 시 실제 서버 검증을 중단하고 원인만 기록한다. 데이터 구조를 추측해 새 테이블/컬렉션을 생성하지 않는다.

## 최종 구분

- 구현 및 격리 계약: 78 focused PASS + 10 local HTTP/RLS PASS; 실제 Hosted NOT RUN
- 새 Windows 타입/빌드/NSIS·Portable/ASAR: Windows production build / NSIS / Portable / ASAR 설정·runtime graph PASS
- 실제 운영 BOGUNON 앱 ↔ 새 DESK 양방향 CRUD: **NOT RUN**
- 새 실행본의 사용자 브라우저 로그인·Google 연동/OS GUI: **NOT RUN**
- 반복·프로젝트·실무·운동·대회 연결 일정의 DESK 수정/삭제: **지원 범위 제한 — 원래 앱에서 수정**
- 운영 DB/정책 변경·일반 Workspace 활성화·main/integration 병합·공개 Release·설치본 교체: **수행하지 않음**

실서비스 최종 완료 승인은 실제 계정으로 새 Source를 확인한 뒤 판단한다. 로컬 저장만으로 BOGUNON 연동 완료를 선언하지 않는다.

## Git 보존

브랜치: `feature/bogunon-calendar-integration-final-01`.
출발 브랜치 `feature/official-document-to-calendar-01`의 HEAD 6085c42912f6c18db3d95792638ca0eb09262456을 보존했다. 제품 Source는 위 SHA로 고정했고 이후 보고서 커밋은 제품 파일을 바꾸지 않는다. integration/main 병합·공개 Release·배포·학교 PC 빌드·운영 설치본 교체는 수행하지 않았다. 로컬 managed workspace는 사용하지 않았으며 원격 API로 forward-only commit/ref를 보존하고 Windows CI의 clean checkout과 dirty=false를 검증했다.
