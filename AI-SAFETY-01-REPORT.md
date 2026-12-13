# AI-SAFETY-01 — 공통 AI 안전 실행 계약 독립 구현

2026-12-13 KST. 승인 범위의 실제 제품 코드와 합성 집중 검수 결과를 보고한다. **작업 전체 판정 PARTIAL: 구현·검수는 아래 제한 범위에서 PASS, 원격 보존은 작업 중 원격 분기로 인해 HOLD.** **일반 자유문장이나 전체 제품의 AI 안전성 완료 보고가 아니다.**

## 1. 전체 판정

| 구분 | 판정 | 범위 |
|---|---|---|
| 공통 안전 계약 자체 | PASS — 제한 정책 | `validated-public-fields-v1`의 검사/마스킹/재검사/최소 투영, Main 요청 결합 승인, 최종 body 검증, 응답 검토 계약 |
| 대표 공문 AI 경로 | PASS — 제한 정책 | 실제 공문작업실의 명시적 '공통 안전 텍스트 요약', 기존 API AiService/production preload/Main IPC/parser/업무 검토/Store |
| BOGUNON DESK 전체 AI 안전성 | PARTIAL / 미적용 경로 후속 필요 | 기존 generic API/ChatGPT/뉴스레터/생활기록부/Purchase 등은 기존 계약 유지. 전체 PASS 금지 |

자유 텍스트의 완전한 익명화는 검증할 수 없으므로 허용된 공용 업무 항목만 전송한다. 지원하지 않는 문장·첨부·이미지는 HOLD/차단. 마스킹 결과가 완전한 익명화를 보장한다는 표현을 사용하지 않는다. 수다리 AI 4종 연결은 미수행·HOLD 유지.

## 2. 승인 Base·브랜치

Repository school-health-hub/BOGUNON_DESK. 승인 Base `99ed065f0c10de6381968906ed9be42034d18681`. 작업 브랜치 `feature/common-ai-safety`. 원격에 이미 있던 브랜치가 Base와 동일함을 확인한 뒤 local checkout만 생성했다. 초기 기존 SUDARI checkout은 clean이었다. 기존 브랜치 수정/merge/cherry-pick/reset/force push 없음. 안정화 HEAD 이동에도 Base 유지.

## 3. 제품 Source

`c2bd1bc68468d2835b22730968eb3a53300654d1` — 제품 코드·계약·집중 테스트 commit. 사전 조사·설계 checkpoint는 `06e1419`로 제품 변경 전에 별도 보존. QA/보고서는 후속 commit. [SOURCE-MANIFEST](docs/qa/common-ai-safety/SOURCE-MANIFEST.json)에서 제품 Source와 실제 preload/Host build 해시를 구분한다.

## 4. 최종 원격 HEAD — HOLD

보존 직전 원격이 `9a5027530c191efee0bbee1afb56de3a08e6202d`로 이동했고, 별도 제품 Source `d8528c979f44d3af8cd3b29735a861ac8ff15dd8`를 포함하는 독립 구현임을 확인했다. 로컬 Source와 공통 ancestor만 공유하여 fast-forward가 불가능하다. **push 미시도, local/remote 불일치.** [REMOTE-DIVERGENCE.md](docs/qa/common-ai-safety/REMOTE-DIVERGENCE.md)에 조사/직접 충돌/지시 근거를 기록했다. 원격 검수를 로컬 검수 결과로 바꾸어 주장하지 않는다.

[원격 브랜치](https://github.com/school-health-hub/BOGUNON_DESK/tree/feature/common-ai-safety). 최종 QA/보고서 commit 자신의 SHA를 그 commit 본문에 넣을 수 없으므로 최종 원격 재조회 후 생성하는 [AI-SAFETY-01-DELIVERY.json](/workspace/AI-SAFETY-01-DELIVERY.json)에 QA/report SHA, final local/remote HEAD, clean 및 기존 브랜치 HEAD를 기록한다. 이 receipt는 증거 ZIP에도 포함한다. 원격 재조회 결과를 최종 답변에 명시한다.

## 5. 작업 전후 자원

Cloud Linux 착수 disk 약29GiB free/RAM 약16GiB available. 기존 검증 의존성과 공식 Electron45.2.1 런타임 재사용, 재설치·다운로드 없음. Windows F: 규칙 N/A. [RESOURCES.json](docs/qa/common-ai-safety/RESOURCES.json)의 실제 종료 수치/출력·격리 데이터 경로 참조. 소스/기존 QA 증거/사용자 데이터/캐시 삭제·git clean 없음. TypeScript→집중 검사/회귀/Base 비교→최소 Host build→Electron 검수 순서. UI 확인 후 필요한 한정 rebuild만 추가. 전체 제품 build/Windows packaging 없음.

## 6. 기존 AI 호출 경로

[AI-CALL-PATHS.md](docs/qa/common-ai-safety/AI-CALL-PATHS.md)에 UI→Renderer→Preload→Main handler→Service→Provider/최종 경계, 개인정보/승인/parser/error/cancel, 미적용 위험을 기록했다. 공문 텍스트·이미지 OCR·업무/일정·기안/가정통신문의 기존 공통 문서 경로, 뉴스레터, 생활기록부, 구매 이미지, Finder/general AiTools 및 인증/모델 조회를 구분했다. 전용 가정통신문 AI Service가 별도로 존재한다고 기록하지 않았다.

## 7. 최종 외부 실행 경계

기존 `AiService` → `generateAiText` → `buildAiTextPayload` → (safe operation의 필수 beforeSend 검증·승인 소비) → 기존 `aiJson` → 주입된 `deps.fetch`. 운영 deps.fetch는 기존 main.mts의 net.fetch다. OpenAI `/v1/responses`와 Gemini `generateContent`의 envelope·인증·에러·응답 제한을 보존한다. 별도 AI network 계층/Provider/인증 없음. QA에서는 이 마지막 fetch에서만 합성 catalog/Provider 응답을 주입한다.

## 8. 공통 안전 모듈

`electron-p0/main/ai-safety/{protocol,privacy,requests,response}.ts`. `main/ai-safety/official-analysis.ts`는 기존 parser/prompt의 이동·공유이며 새 문서 분석 엔진이 아니다. 원래 renderer imageAnalysis import에서 재수출한다. 고정 operation `common.official-summary-v1`; legacy generate whitelist에 새 기능을 넣지 않으며 예약된 safety marker 우회 호출을 거부한다. 기존 다른 generic prompt 기능 전체의 안전성을 보증하지 않는다.

## 9. 개인정보 보호 계약

[PRIVACY-CONTRACT.md](docs/qa/common-ai-safety/PRIVACY-CONTRACT.md). 기존 ai-privacy 검사 재사용 + 필요한 최소 양성 문법 검증. 원본 검사→민감 라벨의 값 전체 로컬 제거→마스킹 텍스트 재검사→정적 공용 어휘/절대 날짜 검증→최소 후보→실제 payload 구성→사용자 전체 전송문 확인. 원본/마스킹 결과/후보/검사 metadata/preview/hash 구분. 추가 context/unknown line/중복 필드/코드·URL/검사 불가/첨부·이미지 차단. 사용자 확인으로 강제 통과 불가. 원문 전체 자동 첨부·재유입 없음.

## 10. 기술적 한계

[PRIVACY-LIMITATIONS.md](docs/qa/common-ai-safety/PRIVACY-LIMITATIONS.md). 이번 허용 어휘는 업무 3종, 제출방법·준비자료 각3종과 엄격한 명시적 날짜의 작은 정책이다. 일반 공문 전체/비정형·다국어·문맥의 모든 개인정보 및 외부 정보 결합 위험을 해소했다고 주장하지 않는다. 임의 자유문장·이미지·파일 원본 안전성은 HOLD. 정규식 통과만으로 제거 완료를 판단하지 않는다. 일반 문서 지원 확대에는 별도 정책과 미탐/오탐 검증이 필요하다.

## 11. Main 요청 결합 승인

[REQUEST-APPROVAL-CONTRACT.md](docs/qa/common-ai-safety/REQUEST-APPROVAL-CONTRACT.md). Main 발급 request UUID·단일사용 token, WebContents+frame owner, 현재 Provider/model/account generation, 고정 기능/목적, 첨부[], 개인정보 정책, 실제 URL/body SHA256 결합. 준비 후120초 만료, 승인시각 별도 기록. 기존 Main reviewSend의 전체 payload 검토 후에만 토큰 발급. 최종 network 직전 동일 body/연결/소유자/TTL/정책 재검사와 동기 소비. 변경·재사용·다른 owner/Renderer/account·취소·만료·동시 소비 거부. 실패/완료/cancel/계정·모델 변경/관련 창 종료/expiry에서 파기. token/원문/credential의 디스크·일반 로그 저장 없음.

## 12. 응답 안전

[RESPONSE-SAFETY-CONTRACT.md](docs/qa/common-ai-safety/RESPONSE-SAFETY-CONTRACT.md). 기존 JSON parser/schema/D02 오류 재사용. 업무 title/evidence를 검토한 최소 source와 대조하고 근거 없는 업무는 거부. 불명확한 기관/대상/제출처·방법/자료를 fact로 전달하지 않음. AI summary/checks는 미검증 요약·제안으로 표시. 날짜는 절대 유효 source+evidence 일치일 때만 명시됨; 상대/연도없음/불가능/불일치는 확인 필요로 표시하고 후보 deadline에서 제거. 명령/code/URL은 plain text이며 실행·자동 링크/네트워크/자동 등록 없음. 취소/version 변경 후 늦은 응답 폐기.

## 13. 대표 기능 실제 적용

실제 `OfficialDocumentWorkspace` 원문 입력→`OfficialAiWorkflow` 안전 텍스트 disclosure→공통 검사/마스킹→기존 `OfficialDocumentAiConfirmation` 읽기 전용 전체 최종 payload→Main review→실제 AiService→합성 Provider→기존 parser+추가 안전 검증→기존 결과 검토→기존 `SummaryTaskReview` 기본 미선택→사용자 선택→기존 최종 확인→실제 LocalTaskStore. 실제 문서 자동 apply나 저장 없음. 새 대형 페이지/보안 설정 dashboard 없음. 수다리 UI/엔진/자산 이식·수정 없음.

## 14. 미적용 경로

[APPLIED-AND-UNAPPLIED-PATHS.md](docs/qa/common-ai-safety/APPLIED-AND-UNAPPLIED-PATHS.md). 일반 공문 create/revision/legacy summary/이미지 OCR 경로, ChatGPT, 뉴스레터, 생활기록부, Purchase 이미지, Finder/general AiTools는 기존 계약 유지·후속 적용 필요. 새 경로의 ChatGPT/첨부·이미지 원본은 지원 대기. 기존 기능을 일괄 비활성화하지 않았다. 따라서 전체 제품 AI 안전성은 PARTIAL이다.

## 15. 요구사항별 자동 검수

[TRACEABILITY.md](docs/qa/common-ai-safety/TRACEABILITY.md)에 요구사항1–55를 테스트명/증거와 결합했다. 지원 정책 범위의 검증 PASS와 일반 기능 HOLD/미검증을 구분한다. 48번 비AI Skill Engine은 승인 Base에 없어 N/A이며 임의 이식하지 않았다. lifecycle 모듈 검증과 full production/native 종료 검증을 구분한다.

## 16. TypeScript

Main/Renderer/Tests/개발 Host 타입 검사 **PASS**. [TYPECHECK 로그](docs/qa/common-ai-safety/). Main emit은 동일 Source의 최소 Host build에서도 수행했다. 전체 frontend/제품 packaging 검사는 NOT RUN.

## 17. 집중 테스트

**70/70 PASS** — [UNIT.json](docs/qa/common-ai-safety/UNIT.json). 개인정보 정책/잔존/미지원/첨부, 요청 결합·단일사용·만료·변조·owner/account/동시 실행, 실제 AiService·실제 handler·최종 fetch envelope, OpenAI/Gemini, schema/근거/날짜, 취소/timeout/cleanup, D02 정보, production preload 고정 IPC를 검증. D01 primitive 회귀 **2/2 PASS** — [D01-REGRESSION](docs/qa/common-ai-safety/D01-REGRESSION.json).

## 18. 확대 회귀

**100/107 PASS, 기존 실패7건** — [FOCUSED.json](docs/qa/common-ai-safety/FOCUSED.json). AI Service/network/preload/UI, 공문 workflow/parser/업무/Calendar, Task Store, local Calendar, 뉴스레터 consent, ChatGPT Service. 7건의 실패를 숨기거나 테스트 기대값을 완화하지 않았다. 경로 이동 후 관련 parser/Service/network **31/31 PASS** — MODULE-REGRESSION.json. 전체 suite는 NOT RUN.

## 19. 승인 Base 결함 재현

별도 `git archive` snapshot에서 **17/24 PASS, 동일7 FAIL** — [BASELINE-DEFECTS](docs/qa/common-ai-safety/BASELINE-DEFECTS.json). 기존 AI 연결 버튼 문구, Task checkbox/오류 문구 중복 selector, D02 이후 기존 workflow/등록 오류 문구 기대 불일치. 해당 기존 테스트·문구·완료 제목은 수정하지 않았다. 첫 baseline 복원 시 config 누락으로 suite 로딩 실패가 있어 승인 Base config를 추가 복원한 뒤 재현했다. 실패 기록도 보존. preload 허용 API 목록은 승인된 새 고정 API에 맞춰 assertion을 추가한 정상 계약 변경이며 arbitrary invoke/키 읽기 비노출 조건 유지.

## 20. 실제 Electron Host

**3/3 PASS** — 실제 production preload, Main handler/sender gate, AiService 및 최종 fetch injection, 실제 공문작업실/응답 검토/기존 Store. sandbox=true/contextIsolation=true/nodeIntegration=false, no-sandbox 없음. [HOST-RESULTS](docs/qa/common-ai-safety/HOST-RESULTS.json), [HOST-SECURITY](docs/qa/common-ai-safety/HOST-SECURITY.json), 두 viewport JSON/최종 실행 로그 참조.

Host는 전체 production Main boot를 대신하는 제한 조합이며 full production/native Windows 검증은 NOT RUN. API connect는 기존 connectFromClipboard를 거치되 가상 credential/합성 catalog만 사용. 실제 native confirmation은 결정 port로 합성 승인·거부를 주입했다. 원문 입력/검토/등록 UI는 실제 제품 컴포넌트이며 Renderer mock Provider 처리로 대체하지 않았다. 기타 ChatGPT/파일 subsystem의 읽기 상태만 제한 Host fixture로 제공.

## 21. 대표 실행 화면

[gallery.html](docs/qa/common-ai-safety/gallery.html): 900×680/1280×800 실제 entry, 합성 source, 마스킹·전송 후보·Provider/model/목적/첨부없음, 승인 거부, 개인정보/첨부 차단, 원문 변경 재승인, 만료, 정상 응답/원문 근거/날짜·추정 분류, 기존 업무 검토/사용자 최종 저장, 잘못된 응답, code/URL 비실행, 취소. 이미지 안전 검사/실제 OS confirmation/실제 Provider/ODT 저장 화면은 NOT RUN이며 목업으로 대체하지 않았다.

## 22. 실제 AI API 요청 수

**0회**. [NETWORK-CALLS.json](docs/qa/common-ai-safety/NETWORK-CALLS.json). 새 단위 fixture는 deps.fetch만 주입, Host는 global fetch/Node HTTP(S)/Electron net/session 실제 outbound를 차단하고 계수한다. guard probe가 차단됨을 별도 확인했다. 개발 Git 접근은 제품 AI 요청이 아니다. 기존 다른 기능의 모든 외부 네트워크까지 운영 제품에서 전역 차단했다는 의미가 아니다.

## 23. 합성 Provider 수

[NETWORK-CALLS.json](docs/qa/common-ai-safety/NETWORK-CALLS.json)에 최종 Host 3개와 최종 신규 단위 suite를 나눠 기록한다. Host 합성 Provider는 **11회**, 합성 catalog는 **3회**. 정상/잘못된 응답/취소 후 늦은 응답을 포함하며 실제 AI 요청으로 계산하지 않는다. 기존 FOCUSED suite의 개별 mock 호출은 별도 검사이며 이 합계에 임의 합산하지 않았다. 단위 suite 계수는 UNIT-NETWORK-CALLS 참조.

## 24. 외부 업무 프로그램

**0회**. Host child_process spawn/exec/execFile/fork와 sync 경계를 차단·계수. 개발용 Node/Electron 프로세스 자체 실행은 제품 외부 업무 도구 실행과 구분. ChatGPT CLI/이음오피스/외부 문서 변환 도구를 실행하지 않았다.

## 25. 사용자 저장 전 변경

검토·미선택·선택 단계까지 Task writes **0건**. 사용자 최종 등록 확인 후 각 viewport의 격리 Store에 **1건**. 원문과 기존 업무는 실패/만료/취소 후 유지. 전체 문서 auto apply/파일 저장 없음. 실제 ODT 출력 자체는 NOT RUN, 기존 엔진/저장 계약 무변경.

## 26. 민감정보 로그

오류에는 허용된 diagnostic code/stage/requestId와 고정 안전 메시지만. token/key/raw prompt/response/original을 일반 로그·새 Store에 기록하지 않음. Main 원본은 검사 지역 변수 이후 보유하지 않고 최소 검증 후보만 짧게 보유, 요청 종료/취소/실패/만료 후 pending/active 정리. Renderer 원문은 기존 미저장 입력 보호를 위해 사용자 작업 동안 유지한다. 증거는 synthetic source 또는 안전 metadata이며 운영 정보 없음. runtime token이 들어갈 수 있는 Playwright trace는 commit/ZIP에서 제외했다. Source의 fixture credential 문자열은 실제 자격증명이 아니다.

## 27. 기존 제품 보호

[PROTECTED.json](docs/qa/common-ai-safety/PROTECTED.json). AiVault/ChatGPT/기존 Main 진입점/ai-failure/D01 TaskComposer·TaskPanel·UpdateWorkGuard/Task·Event Stores/Workspace adapter/기존 이미지 입력/등록창/수다리·자산/OAuth/config/버전/서명·패키징 workflow 무변경. endpoint/envelope와 legacy 서비스 회귀 확인. 신규 Provider/인증/DB/일정엔진 없음. 최신 안정화 이후 전체 종료 변경은 이식하지 않았으며 Base 수준의 계약 보호와 구분한다.

## 28. 변경 파일

[CHANGED-FILES.txt](docs/qa/common-ai-safety/CHANGED-FILES.txt). 변경은 공통 안전 모듈·shared parser 이동·AiService/network builder·선택적 protocol/preload·기존 전송 확인 readOnly·대표 workflow 및 검사/QA/문서에 한정된다. 소스/증거/최소 Host 산출물의 hash는 SOURCE-MANIFEST 참조.

## 29. 안정화·수다리 충돌

[CONFLICT-CANDIDATES](docs/qa/common-ai-safety/CONFLICT-CANDIDATES.md). 최신 안정화는 승인 Base 이후 Main/preload/work-exit/RendererExitGuard/UpdateWorkGuard/Task/Calendar 등 종료 보호를 변경했으므로 특히 preload와 lifecycle 수동 통합 확인 필요. 수다리 Source의 실제 skills/registry/engine/DocumentReview/메뉴 변경은 미이식이며 현재 공통 모듈과 직접 변경 파일 중복은 없지만 후속 Base·IPC·owner/종료 조합 검증이 필요하다. read-only diff 목록 보존.

## 30. 미검증·발견 오류

일반 자유 텍스트·이미지·첨부 안전성 HOLD. 실제 Provider 인증/운영 계정/응답 품질/비용, full production Main, Windows native confirmation/창 닫기/업데이트, 전체 테스트/빌드, Windows packaging/Release는 NOT RUN. 단위 최초 연결 오류는 반환 grant의 expiresAt까지 execute에 넘긴 client schema 문제를 수정했고 strict schema는 유지. 동시 BUSY 실패가 active cancel authority를 지울 수 있는 가능성도 run identity로 방어하고 회귀 검사를 추가. Host 최초 exact label selector 오류는 Dialog 내부의 실제 textbox로 범위를 특정해 수정. 캡처에서 embedded UI의 숨겨진 Provider header를 발견하여 안전 Dialog에 명시 안내를 추가하고 재검수. 최종 패키징 소스 검토에서 루트의 신규 JS 모듈이 기존 명시 목록에 포함되지 않음을 확인하여, 순수 shared protocol/parser를 이미 포함되는 main/ai-safety 아래로 옮겼다. builder/version 설정은 변경하지 않았으며 경로 변경 후 타입·집중·Host를 재검증했다. 모든 실패 기록 보존.

## 31. 수다리 후속 재개

[SUDARI-SKILL-05-RESUME-PROPOSAL](docs/qa/common-ai-safety/SUDARI-SKILL-05-RESUME-PROPOSAL.md). 후속 승인 후 기존 Skill Gate는 안전 UI 개방만 담당하고 AI 전송은 공통 Main authority로 연결. 현재 제한 정책을 넘어서는 자유문장·기안·가정통신문·ChatGPT·이미지는 별도 operation/policy/응답/owner 검증 필요. AI 4종 HOLD를 이번 작업에서 해제하지 않았다.

## 32. 통합·출시 제한

독립 로컬 브랜치에 보존했으며 승인 원격 브랜치의 동시 변경 때문에 원격 보존 단계 HOLD. 기존 안정화/SUDARI/beta18/main에 쓰기·merge/cherry-pick 없음. 새 보존 브랜치 생성·push도 별도 승인 전 수행하지 않았다. Windows packaging, Release, 운영 업데이트/계정/실제 API 호출 없음. 전체 제품 AI 안전성이나 실제 Windows 제품 통합 완료로 해석하지 않는다.

## 33. 제출 자료

이 보고서, [설계 checkpoint](docs/qa/common-ai-safety/DESIGN-CHECKPOINT.md), 계약·한계·호출 경로·추적표·결과 JSON·실제 gallery와 수정 Source·Base 전용 patch·복원용 Git bundle을 [AI-SAFETY-01-evidence.zip](/workspace/AI-SAFETY-01-evidence.zip)으로 제공한다. [DELIVERY receipt](/workspace/AI-SAFETY-01-DELIVERY.json)에 최종 실제 원격 재조회 결과를 보존한다. ZIP은 운영 정보/.env/node_modules/전체 캐시/runtime trace를 제외한다.
