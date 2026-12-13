# SUDARI-SKILL-05A/B — 독립 구현 및 검증 보고서

2026-12-13 KST. **최종 판정: SKILL-05A 조사·연결 설계 완료 / SKILL-05B 안전한 로컬 재사용 부분 구현 / 외부 AI 실행 연결 HOLD. 전체 AI MVP 완료 판정 아님. 통합·출시하지 않음.**

## 1. 판정과 제한

기존 개인정보 보호 코드는 패턴 검사와 전송본 직접 편집·확인이다. 검증 가능한 마스킹 완료 계약이 없다. 이를 마스킹 검증으로 간주하면 사용자의 “검증할 수 없거나 민감정보 제거가 불확실하면 전송 차단” 지시를 충족하지 못한다. 공통 AI 엔진 또는 저장 계약 변경은 별도 승인 대상으로 지정되어 있으므로 해당 연결만 HOLD했다. AI 실행을 우회하거나 합성 결과를 제품 기능으로 표시하지 않았다.

## 2. 승인 Base와 독립 브랜치

- Repository: school-health-hub/BOGUNON_DESK.
- 승인 Base: `83d46371ac96ccaca2e92c49c612c6fd988b51bf`.
- 독립 브랜치: `feature/sudari-ai-skills`. 착수 시 로컬·원격에 없었음.
- 기존 Skill Engine 제품 Source: `07c314242e7486ee574959b812e942b37d22fa2c`. Base의 ancestor 확인. Source→Base는 QA 자료/QA 설정만 변경, 제품 소스 변경 없음.
- 초기 checkout: main 계열 `b44c6c64995738af13a969352b4ccdac87af16e9`, 로컬 `work`, clean. 승인 Base를 fetch한 뒤 새 브랜치 생성. reset/force push/merge/cherry-pick 없음.

## 3. 제품 변경 Source

`c2bcb351f6aadad6416e723cc23452af1212d6a2` — 실제 제품 코드·집중 테스트 및 설계 checkpoint. 이후 commit은 QA Host/검증 자료/보고서 보존이다. 상세 파일 목록은 [CHANGED-FILES.txt](docs/qa/sudari-ai-skills/CHANGED-FILES.txt).

## 4. 최종 로컬·원격 HEAD

최종 ref는 `refs/heads/feature/sudari-ai-skills`. 자체 commit SHA를 그 commit 본문에 기록할 수 없으므로, 보존 완료 후 생성한 **[DELIVERY receipt](/workspace/SUDARI-SKILL-05-DELIVERY.json)**에 최종 local HEAD, remote HEAD, 일치 여부, clean 및 기존 브랜치 HEAD를 별도로 기록한다. 최종 답변에도 SHA를 명시한다. [원격 브랜치](https://github.com/school-health-hub/BOGUNON_DESK/tree/feature/sudari-ai-skills).

## 5. SKILL-05A 실제 소스 조사·설계

[설계 checkpoint](docs/qa/sudari-ai-skills/DESIGN-CHECKPOINT.md)에 Registry/Manifest, Permission Gate, Execution Manager, Skill IPC, 공문작업실·캡처·OCR·파일 텍스트 추출, 개인정보 검사·전송 승인, API/ChatGPT 자격증명·요청·응답, 검토 화면, 기안·가정통신문 경로, 업무·일정 등록창/Store/Workspace adapter, 종료·업데이트를 기록했다. checkpoint 문서는 초기 안전 구현 후 작성되었으며 사전 별도 승인 증거로 주장하지 않는다.

## 6. SKILL-05B 실제 구현

- `sudari.document-review`: 기존 규칙 기반 공문 핵심정리 재사용. 사용자가 선택한 텍스트만 화면 메모리에 입력. AI/파일 첨부/네트워크 호출 없음.
- 명시 항목·원문 근거·날짜 상태 표시. 잘못된 날짜/연도 없는 날짜/상대 날짜의 자동 변환·등록 없음. AI 추정은 “없음”. 제출처/방법의 기존 합쳐진 추출 한계를 표시.
- 사용자 단일 후보 선택 → 기존 `sudari.task-draft` Permission Gate/확인 → 기존 `LocalTaskComposer`에 제목 전달 → 사용자 수정·저장. 마감일은 자동 주입하지 않음. 수행일은 기존 한국 날짜 기본값임을 사용자가 등록창에서 확인.
- 전달한 후보는 해당 검토 결과에서 재전달 차단. 저장 실패는 기존 입력/업무 유지, 같은 등록창 재시도 가능. 원문 편집은 결과·선택을 무효화.
- 설정의 스킬 관리와 실행 Dialog 분리. 일반 환경설정에 업무 결과를 쌓지 않음. 원문 존재 시 기존 UpdateWorkGuard 등록, 닫기에는 기존 WorkConfirmation 사용.
- AI 4개 스킬은 Registry에 지원 대기로 등록. 활성화·실행 Main 거부, 수다리 메뉴도 지원 대기 명시. AI 실행 중/완료 등의 허위 상태를 만들지 않음.

## 7. 실제 Registry

[실제 컴파일된 Registry JSON](docs/qa/sudari-ai-skills/REGISTRY.json).

| ID | AI 필요 | 지원/권한 |
|---|---|---|
| sudari.today | 아니오 | 기존 지원 / workspace.read |
| sudari.task-draft | 아니오 | 기존 지원 / task-draft.open |
| sudari.ieumoffice | 아니오 | 기존 검증 대기 / none |
| sudari.document-review | 아니오 | 로컬 지원 / document-review.open |
| sudari.official-summary | 예 | HOLD / none |
| sudari.official-tasks | 예 | HOLD / none |
| sudari.official-draft | 예 | HOLD / none |
| sudari.family-letter | 예 | HOLD / none |

기존 정확한 3-ID 설정만 신규 8-ID 설정으로 마이그레이션한다. 기존 활성화 상태와 metadata history를 유지하며 신규 AI 활성화 조작은 거부한다. 스키마 version 변경이나 업무 DB 마이그레이션은 없다. 원래 Registry 길이 검사는 승인된 신규 목록에 맞췄으며 기존 비AI/이음오피스 불변 검사는 유지했다.

## 8. 기존 엔진 재사용 근거

| 기능 | 실제 재사용 코드/계약 |
|---|---|
| 로컬 핵심정리 | src/official-document/summaryExtractor.ts, formatOfficialDocumentSummary |
| 명시 날짜 검증 | src/official-document/summaryToQuickAddDraft.ts의 parseExplicitOfficialDocumentDate |
| 업무 등록 | 기존 SkillEngine의 task-draft grant/owner/expiry/confirmation, LocalTaskComposer/LocalWorkspaceProvider/LocalTaskStore |
| AI 요약·분석 후보 | OfficialAiWorkflow의 summary/text 및 imageAnalysis JSON. 수다리 전송 연결은 HOLD |
| 기안 작성 후보 | OfficialDocumentWorkspace의 create 입력·검토·apply·기존 저장/ODT. 수다리 AI 연결은 HOLD |
| 가정통신문 후보 | 기존 문서 작업 경로 조사. 수다리 전용 검증 완료 생성 계약은 확보하지 못해 지원 대기 |
| OCR·문서 파일 | 기존 OfficialImageInput/OfficialQuickCapture/official-document-files. 수다리 직접 자동 연결은 미구현 |

## 9. 지원 대기·별도 승인

공문 AI 요약, AI 업무·제출처·방법·준비자료·일정·우선순위 추출, AI 기안/가정통신문 생성은 **HOLD**. 신규 분석/생성 엔진은 만들지 않았다. 공통 엔진의 검증 가능한 마스킹과 Provider·모델·목적·실제 전송 내용·실행 요청 결합 승인 계약 변경이 다음 승인 대상이다. AI가 만든 후보의 사실/추정 구분과 날짜/근거 검증도 기존 공통 응답 계약에 맞춰 별도 검토해야 한다.

## 10. Provider·개인정보 보호

기존 AiService/AiVault/ChatGPT service/AI network 소스 변경 없음. 새 Provider/인증/네트워크 계층 없음. 로컬 스킬에는 AI service capability를 주입하지 않았다. 원문은 Renderer 세션 상태에만 두며 스킬 IPC/실행 이력으로 보내지 않는다. 원본 문서 전체 자동 첨부 없음. 기존 개인정보 패턴 검사를 완전한 익명화로 주장하지 않는다.

## 11. 승인·저장 계약

로컬 검토 자체는 외부 전송이 없어 AI 전송 승인 없음. 업무 후보 전달은 별도 사용자의 클릭, 기존 Main reviewDraft, 기존 등록창 확인·수정·저장을 거친다. SkillEngine은 업무 쓰기 capability가 없고 저장 후 기존 Store에 실제 새 ID가 존재하는지 검증한다. 승인 전 데이터 변경 0을 Host에서 비교했다. AI용 승인 재사용/변조 방어는 연결 미구현으로 NOT RUN이며, HOLD AI ID는 grant 발행 자체를 거부한다.

## 12. 전체 변경 파일

[CHANGED-FILES.txt](docs/qa/sudari-ai-skills/CHANGED-FILES.txt). 제품 범위는 skill-protocol, skills/registry·engine, SkillPanel·DocumentReview·skills.css, Sudari 메뉴다. production Main 진입점/Preload/기존 AI IPC는 변경하지 않았다. 테스트와 개발 전용 Host·증거를 별도 경로로 보존했다.

## 13. 공통 파일 충돌 가능성

[안정화 대비 후보 목록](docs/qa/sudari-ai-skills/CONFLICT-CANDIDATES.txt). Skill Registry/Engine/Panel/Sudari 파일은 후속 통합 시 공통 영역이므로 수동 검토 필요. Main/Preload/AI protocol·AiService·ChatGPTService·OfficialAiWorkflow·imageAnalysis·SummaryTaskReview는 이번에 수정하지 않았다. 별도 브랜치의 안정화 수정은 이 브랜치로 이식하지 않았다.

## 14. beta.18 공문 AI 개선 중복 조사

통합 원격 `9a2654921c6a383b72addf2b55be6b31b1326534` 유지. 안정화 원격은 `bc5e1bce5c5217b9b39de5bdcfbf491cb92c5ea4`로 이동. 제시된 `35199273…` 이후 제품 소스 변경 없이 보고서·Host 증거가 추가되었다.

안정화 제품 Source `99ed065f…`/`1575d39…`는 Task 미저장 보호, AI 실패 diagnostic(code/stage/requestId), JSON/근거 불일치 분류, 기존 후보 등록 멱등성을 다룬다. 이번에는 공통 오류 schema를 새로 정의하거나 해당 오류 개선 파일을 수정하지 않았다. 후속 통합에서 기존 안전한 오류 계약을 우선 재사용해야 한다. Base 자동 변경 없음.

## 15. 집중 자동화 검증

- Main/Renderer/Tests TypeScript: PASS. [각 TYPES 로그](docs/qa/sudari-ai-skills/).
- 핵심 신규·영향 검사: **24/24 PASS** — [UNIT.json](docs/qa/sudari-ai-skills/UNIT.json).
- 확대 회귀: **70/72 PASS, 기존 selector 결함 2 FAIL** — [FOCUSED.json](docs/qa/sudari-ai-skills/FOCUSED.json).
- 승인 Base 별도 복원에서 동일 기존 UI 검사: **1 PASS/2 FAIL** — [BASELINE-TASK-UI.json](docs/qa/sudari-ai-skills/BASELINE-TASK-UI.json). 중복 checkbox 및 중복 오류 문구 selector. 해당 파일/업무 제목/기대값 수정 없음.
- 기존 완료 제목 접두사 selector 결함은 기존 [BASELINE-DEFECT](docs/qa/sudari-skills/BASELINE-DEFECT.json)를 유지. 이번 추가 재실행 NOT RUN.
- Registry·unknown/disabled/sender 거부, owner/단일사용/expiry, task draft Main 확인, 취소·지연 응답, 종료 available, 설정 마이그레이션/변조, 원문 기록 제외, 기존 Store/Calendar/Sudari/Palette 회귀를 검사.
- AI 승인 전 전송/재사용/변조, Provider 미연결, 합성 Provider 응답 정상/schema 오류, AI 사실/추정 날짜, AI 오류/timeout/사용량 계약: **NOT RUN (HOLD)**. 로컬 날짜·원문 미선택·prompt injection 문자열 비실행을 AI 응답 검증으로 세지 않음.

## 16. 실제 Electron Host

개발 전용 격리 Host가 실제 production preload, Main Skill IPC·sender gate, 기존 LocalTaskStore/LocalEventStore 및 Renderer 컴포넌트를 사용한다. sandbox=true, contextIsolation=true, nodeIntegration=false. 900×680/1280×800 및 기존 보안 회귀 **3/3 PASS**. [HOST-RUN-FINAL](docs/qa/sudari-ai-skills/HOST-RUN-FINAL.txt), [HOST-SECURITY](docs/qa/sudari-ai-skills/HOST-SECURITY.json), [900×680](docs/qa/sudari-ai-skills/HOST-900x680.json), [1280×800](docs/qa/sudari-ai-skills/HOST-1280x800.json).

Host는 production Main 전체 시작 검증이 아니다. 기존 native confirm의 사용자 선택은 Host port에서 합성 승인/거부로 주입한다. 실제 Main handler 및 production preload는 사용하지만 실제 native OS confirmation/Windows 종료·업데이트 검증은 NOT RUN. AI service는 연결하지 않았으므로 합성 Provider 응답도 사용하지 않았다. 화면 문서는 합성 자료이며 실제 학생·학교 공문/계정 없음.

## 17. 대표 화면 갤러리

[실제 Electron 갤러리](docs/qa/sudari-ai-skills/gallery.html): 스킬 Registry, 수다리 메뉴, 로컬 문서 입력/핵심정리, 원문 날짜 근거, 잘못된 날짜 확인 필요, 기존 등록창, 저장 실패, 검토 후 1회 저장, 기존 업무 목록, AI 지원 대기. 두 대표 크기 보존. AI 전송 승인/AI 요약 결과/기안·가정통신문 초안/Provider 미연결/AI 오류·취소 화면은 **NOT RUN**. 목업으로 대체하지 않았다.

## 18. 실제 AI API 호출 0 근거

Host global fetch와 session outbound guard가 외부 요청을 차단·계수하며 각 Host 증거의 networkCalls=0. AI 스킬은 Main에서 UNAVAILABLE, 활성화도 거부. 로컬 스킬은 네트워크 capability 없음. 원문에 포함된 URL/명령 문자열은 텍스트로만 표시. 개발 의존성/Git/Electron 배포본 다운로드는 이 수치에 포함하지 않으며 AI API 요청과 구분한다. 기존 제품의 모든 AI 경로를 전역 비활성화했다는 의미가 아니다.

## 19. 외부 프로그램 실행 0 근거

Host에서 child_process의 spawn/exec/execFile/fork 및 sync 경계를 차단·계수, externalProductProcessCalls=0. 이음오피스 검증 대기 유지. QA 자체의 Node/Electron 프로세스 실행과 공식 Electron 런타임 준비는 개발 도구이며 제품 외부 업무 프로그램 호출로 세지 않았다. 다운로드한 런타임은 공식 npm checksum과 SHA256 일치 — [RUNTIME.json](docs/qa/sudari-ai-skills/RUNTIME.json).

## 20. 신규 DB·일정 엔진 0 근거

업무·일정 Store/schema/Workspace adapter 변경 없음. 새 저장 파일은 생성하지 않음. 기존 skills.json의 고정 ID 목록만 확장. 업무는 기존 task composer/provider/Main handler/Store에 저장. 로컬 문서 입력·추출 결과는 세션 메모리이며 신규 업무 DB나 일정 엔진이 아니다.

## 21. Storage Guardian·자원

AGENTS.md와 scripts/BUILD-STORAGE.md 확인. Cloud 비Windows이므로 F: 전용 지침은 해당 없음. 착수 약 30GiB free, RAM 약 16GiB available. 검증 종료 수치는 [RESOURCES.json](docs/qa/sudari-ai-skills/RESOURCES.json). 작업별 0.75/1.0/1.5GiB 임계치를 충분히 충족. TypeScript→집중 검사→한정 Host build→Electron 검증. 전체 제품/Windows 패키징 없음. UI 문구 개선 후 한정 Host build 1회 추가 수행.

기존 SheetJS URL의 HTTP403으로 root npm ci 중단. package/lockfile 변경 없이 별도 scratch 검증 의존성 사용. npm ci 과정은 의존성 디렉터리를 갱신했으며 미완료 디렉터리는 삭제하지 않고 scratch로 이동·보존했다. 소스/기존 QA 증거/설치본/공유 캐시의 수동 삭제 없음. Electron 설치 스크립트의 Node fetch 실패 뒤 동일 공식 GitHub 배포본 checksum 검증 사용. 공유 Desktop CUA 초기화는 환경 오류로 실패했으며 CUA 제어를 사용하지 않았다. scripted project QA는 기존 X server의 인증 파일을 정상 사용했다. sandbox 우회/no-sandbox/xhost 완화 없음.

## 22. 미검증·발견 결함

전체 AI MVP, 실제 AI 인증/품질/비용/운영 계정, 합성 Provider 응답 주입 검증, 전체 production Main 시작, Windows 실제 제품/OS 창 닫기/업데이트는 NOT RUN. 전체 빌드/전체 테스트/패키징/Release도 NOT RUN. 기존 UI selector 2개는 승인 Base 재현. 기존 완료 제목 접두사 결함 유지. 로컬 스킬은 현재 검토 결과 내 후보 재전달만 막으며, 다른 세션/새 원문에서 의미상 같은 업무를 다시 등록하는 전역 중복 판별 기능은 없다.

## 23. 기존 제품 보호

[PROTECTED.json](docs/qa/sudari-ai-skills/PROTECTED.json). 기존 엔진 today/task-draft/ieum, 규칙 알림, 이동·크기·숨김·알림 중지, Dock/Tray/Launcher/Desktop, Task/Calendar/D-Day/Google/BOGUNON, 공문/뉴스레터/Purchase/Inventory/Finder의 기존 소스·자산 보존. 수다리 메뉴와 스킬 연결 파일만 변경. 승인 PNG 재생성·수정 없음. OAuth/공개키/서명 workflow/버전/패키징/Provider·인증·저장 계약 변경 없음. 무변경 확인은 모든 기능의 실제 Windows 재검증을 뜻하지 않는다. 기존 beta.18·안정화·Skill Engine 원격 ref에 쓰기 없음.

## 24. 후속 통합·실제 AI 검증 제안

먼저 공통 마스킹 검증 및 request-bound 전송 승인 계약 변경 범위를 승인받아야 한다. 기존 AiService/ChatGPTService·현재 안정화 오류 계약·기존 JSON 분석기를 재사용하고 새로운 엔진을 추가하지 않는다. 승인 후 실제 Main/production preload와 기존 최종 네트워크 경계에 테스트 전용 합성 응답을 주입하여 AI 전송·schema·오류·취소·사실/추정 날짜·등록 전체 계약을 검증한다. 실제 Provider 호출은 별도 승인 후 합성 문서로만 수행한다. 이번 결과는 beta.19 이후 독립 통합 후보이며 merge/Windows 패키징/출시 시점은 전체 통합 설계방 결정 사항이다.

보존 자료: [검증 요약](docs/qa/sudari-ai-skills/SUMMARY.json), [검증 Source·preload 해시](docs/qa/sudari-ai-skills/SOURCE-MANIFEST.json), [최종 Host 전체 결과](docs/qa/sudari-ai-skills/HOST-RESULTS.json). Host 증거 추가 중 새 목록 화면을 닫지 않아 다음 메뉴 클릭이 차단된 테스트 script 오류가 있었으며, 기존 제품이나 기대값을 변경하지 않고 해당 목록의 닫기 조작을 추가해 재실행했다. [실패 기록](docs/qa/sudari-ai-skills/HOST-SELECTOR-SETUP-FAIL.txt)도 보존했다.
