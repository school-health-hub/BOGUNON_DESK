# AI-SAFETY-02 통합 구현 및 합성 집중 검수 보고서

2026-12-13 UTC. **전체 판정 PARTIAL. 제한된 공문 API 안전 경로 구현과 합성 검수 완료, 일반 문서 자동 projection·ChatGPT·전체 제품 적용은 HOLD/PARTIAL. 기존 생성 기능 제한과 회귀 실패를 포함한 독립 검토 후보이며 출시 승인 결과가 아니다.**

## Source·브랜치

- 승인 Base: `99ed065f0c10de6381968906ed9be42034d18681`.
- 제품 Source: `3e05b49ef1c4633d924b0114ed470ac70395efe1`. 최초 구현 `b118f8c542bbd0d832cac87308534904868e159c` 후 날짜/근거 진단 보완 commit을 포함한다.
- 승인 독립 branch: [feature/common-ai-safety-integration](https://github.com/school-health-hub/BOGUNON_DESK/tree/feature/common-ai-safety-integration).
- 작업 환경: `/workspace/worktrees/common-ai-safety-integration`, 단일 구현 worktree. 기존 B checkout을 보존했다.
- 최종 QA commit/로컬·원격 HEAD 및 clean은 **별도 최종 [DELIVERY receipt](/workspace/AI-SAFETY-02-DELIVERY.json)**에서 push 후 실조회로 확정한다. 본 commit 자신의 SHA를 본문에 기록하지 않는다.

## 분리 판정

| 항목 | 판정 | 범위·근거 |
| --- | --- | --- |
| 02B 단일 authority | PASS | 제한 공문 정책의 Main authority 하나. A/B 승인 Map 미운영. |
| 초기 개인정보 전송 정책 | PASS | B의 세 업무/enum/절대 날짜 제한 유지. 일반 익명화 아님. |
| 로컬 공문 후보 연결 | PARTIAL / HOLD | Main clone snapshot의 strict projection만. 일반 문서 의미·독립 원본 provenance 검증 HOLD, 기존 로컬 분석 유지. |
| 최종 Provider payload 결합 | PASS | 한 번 직렬화한 URL/body와 승인 결합, 실제 fetch 직전 동기 소비. |
| Main Rose·수명주기 | PARTIAL | 실제 승인/거부/취소/120초 만료 PASS. 전체 Main 종료·업데이트 OS 상태 NOT RUN. |
| Legacy 우회 차단 | PASS — 적용 Main 경계 | generic/다른 tool/raw bridge/ChatGPT 생성 Service gate 차단. 공유 자유 생성 기능 HOLD라는 제한 적용. |
| OpenAI 안전 경로 | PASS — 합성 | 실제 서비스·builder·preload·Main·native Rose·최종 fetch fixture. |
| Gemini 안전 경로 | PASS — 합성 | 같은 공통 authority, 실제 Gemini body 생성 및 최종 fixture. |
| ChatGPT Rust 경계 | HOLD | 실제 ApiRequest/PlanTransport 읽기 전용 조사, wire/account attestation 미구현·미검증. |
| ChatGPT 안전 경로 | HOLD | 안전 공문 실행 전에 차단, 별도 runner 우회도 차단. |
| 응답·날짜 검증 | PASS — 제한 schema | 구조/근거/날짜/크기/control 문자 검증, prose 의미 정확성 보증 안함. |
| D01 보호 | PARTIAL | registry 2/2 및 실제 Host pending dirty 연결. full Main 종료 consent NOT RUN. |
| D02 계약 | PASS — 적용 범위 | 기존 code/stage/requestId, 단일 reason; 날짜/근거 오류 분리. 종료·업데이트 unavailable은 SHUTTING_DOWN 공통 범주. |
| 02C 통합 집중 검수 | PARTIAL | 신규 110/110. 관련169/174 및 확대43/54의 실패를 보존·구분. 전체 검사 PASS 아님. |
| 기존 제품 회귀 | PARTIAL | Base 재현4건 외 신규 호환성 실패12건: API 목록1, 자유 생성 HOLD11. 기대값 수정 없음. |
| 독립 원격 보존 | HOLD — receipt 확인 전 | QA commit 이후 승인 branch 일반 push 및 실제 remote 조회로 확정. |
| 전체 제품 AI 안전성 | PARTIAL | Tauri·기타 operation·일반 문서·ChatGPT 미적용/HOLD. |
| SUDARI AI 스킬 | HOLD | 4종 그대로, 임의 이식·연결·해제 없음. |
| 실제 Windows 제품 | NOT RUN | Linux sandboxed Electron Host이며 전체 Windows 검수 아님. |

## 실제 구현과 계약

[채택·폐기](docs/qa/ai-safety-02/ADOPTED-AND-RETIRED.md), [전송·승인·응답](docs/qa/ai-safety-02/REQUEST-RESPONSE-CONTRACT.md), [개인정보 한계](docs/qa/ai-safety-02/PRIVACY-LIMITATIONS.md), [기능 제한](docs/qa/ai-safety-02/LEGACY-IMPACT.md)을 따른다. 단일 AiSafetyAuthority가 operation/목적/소유자/Renderer/frame/계정 generation/Provider/model/TTL/불변 envelope/승인/소비/정리를 소유한다. 실제 native Rose 창이 승인하고 Renderer Boolean은 사용하지 않는다. token은 Renderer에 노출하지 않는다. 기존 AiService/AiVault 인증·모델·실행과 기존 Task/Calendar 저장을 재사용했다.

최종 경계는 aiJson의 기존 fetch dependency다. OpenAI `/v1/responses`, Gemini `:generateContent`의 URL/body를 실제 전송 직전에 검증하고 await 없이 한 번 소비한다. 전체 body string에 고정 지시문·사용자 최소 후보가 결합된다. 추가 context/원문/이미지/첨부/tools 추가는 불가하다. 인증 정보는 기존 저장·transport에만 남으며 preview/로그에 포함하지 않는다. 자동 retry/fallback 없음.

일반 학교 문서는 로컬에서 정리한다. B grammar를 검증할 수 없는 자유 문장과 비정형 의미 추출은 전송 차단하며 기존 로컬 핵심정리·등록은 계속 제공한다. Main snapshot은 Renderer 입력의 clone으로서 독립 파일 provenance가 아님을 명시한다. 원문 전체 익명화·일반 의미 검증 완료를 주장하지 않는다.

Main trusted Service에서 공유 자유 생성 endpoint를 HOLD하여 marker/tool/다른 operation/Preload 직접 호출·ChatGPT 우회를 막았다. 기존 뉴스레터/구매 이미지/Record 외부 생성 등 사용자 영향이 있어 제품 전체 회귀는 PARTIAL이다. 이 영향을 기존 결함으로 숨기지 않았다. 복구하려면 별도 context/bridge 권한 분리 또는 각 기능의 승인 정책·합성 검증이 필요하다.

ChatGPT Rust 실제 ApiRequest/PlanTransport/reqwest 경계를 조사했지만 Main과 최종 body/account를 결합하는 helper attestation은 구현·실행하지 않았다. ChatGPT 생성 Service/IPC에서 먼저 차단되는 것과 final Rust 안전성 HOLD를 별도로 판정했다. 새 Provider·인증·분석 엔진·Task DB·Calendar 엔진 없음.

## 자동 검수·회귀

| 검증 | 결과 | 해석 |
| --- | --- | --- |
| Main / Renderer / test / QA Host TypeScript | PASS | TYPECHECK 로그, 새 적용 Source |
| 신규 집중 | 110/110 PASS | 단일 authority/finite 정책/실제 서비스·builder/정상·오류·timeout·late response·preload |
| 관련 집중 | 169/174 | 4건 Base 동일 재현, 1건 typed safety API 추가와 기존 정확 목록 기대값 불일치 |
| 확대 회귀 | 43/54 | 11건 승인된 공유 자유 생성 HOLD와 기존 성공 기대의 충돌. Base54/54로 신규 영향 확인 |
| D01 registry | 2/2 PASS | 전체 production 종료 검수로 확대 해석 안함 |
| Electron Host | per-case4/4 | 실제 native Rose 포함; 후속 반복 실행은 합산하지 않음 |
| 실제 AI/실제 계정/Windows | NOT RUN | 승인 범위 밖 |

실패5+11을 삭제하거나 기대값을 완화하지 않았다. 4건만 동일 Base 재현 결함이다. 그 외12건은 새 계약/API/기능 제한의 호환성 실패로 분리한다. 새 보안 테스트 PASS가 이 실패를 상쇄하지 않는다. A/B 기존 검사 개수를 가져오거나 합산하지 않았다. [Base 비교](docs/qa/ai-safety-02/BASELINE-DEFECTS.json), [요구 추적](docs/qa/ai-safety-02/TRACEABILITY.md) 참조.

실제 Host는 production preload/IPC/createAiHandlers 및 ChatGPT handlers/AiService/최종 payload builder/Main Rose/기존 parser/LocalTaskStore를 실행했다. 두 해상도에서 사용자 검토 전 store 쓰기0, 최종 사용자 등록 후 각 격리 store에1건을 확인했다. 늦은 응답 취소·코드/URL의 inert text 표시·날짜 확인 필요·schema 오류도 실제 화면으로 검수했다. 전체 production main.mts 부팅/OS 업데이트·종료 consent는 NOT RUN이다. 모델 목록·자격증명·Provider 응답은 합성 port이며 실제 native Rose 결정은 합성하지 않았다.

120초 native 만료에서 abort보다 reason 기록이 늦던 실제 결함을 수정했다. 초기 실패 로그와 수정 후 실제 만료 성공을 보존했다. 개발 Host 초기 경로/Xauthority 문제와 native 클릭 시 빠른 창 종료 race도 검증 harness 수정으로 기록했다. 보안 설정이나 no-sandbox로 우회하지 않았다.

## 계수·로그·자원·보호

[NETWORK-CALLS](docs/qa/ai-safety-02/NETWORK-CALLS.json)는 최종 독립 Host case별 계수를 제공한다. 실제 AI API0, 외부 업무 프로그램0. 합성 생성·catalog·보호 차단·승인 오류·응답 오류·취소를 구분한다. unit/회귀/재실행을 포함한 전체 누적 합성 호출 총계는 별도 계수하지 않았으며 Host 수치를 전체 누적으로 표현하지 않는다. guard canary를 의도적으로 차단하여 실제 guard 동작을 확인했다.

새 제품 logger를 추가하지 않았고 일반 진단은 code/stage/requestId/reason만 사용한다. 최종 Host stdout/stderr canary 검사와 키/원문 없는 진단 검사를 보존했다. QA fixture Source/DOM/PNG는 합성 입력을 포함하는 검수 자료이며 운영 실행 로그와 구분한다. 실제 운영 계정·Windows 로그 검사는 NOT RUN이다.

시작 시 Linux 가용 RAM 약16.6GiB, 디스크 여유 약28GiB였다. 작업별 원시 자원 상태는 RESOURCES/PREFLIGHT에 있다. 기존 의존성·공식 Electron을 재사용했고 full install/cache 삭제/전체 제품 빌드/Windows packaging은 하지 않았다. 기존 A/B Source·QA·bundle 및 보호 ref를 유지했다. [PROTECTED](docs/qa/ai-safety-02/PROTECTED.json), [Source manifest](docs/qa/ai-safety-02/SOURCE-MANIFEST.json), [변경 파일](docs/qa/ai-safety-02/CHANGED-FILES.txt) 참조.

## 화면·후속 제한

[실제 갤러리](docs/qa/ai-safety-02/gallery.html)에 900×680/1280×800 및 native Main 창을 보존했다. 새 목업은 없다. 일반 문서 자동 projection 성공, ChatGPT 성공, 실제 Windows, 전체 Task 목록 화면 등 미실행 화면을 성공 이미지로 만들지 않았다. Task 목록 반영은 실제 store load로 확인했다.

SUDARI 4종 HOLD 유지, 실제 연결 없음. [후속 제안](docs/qa/ai-safety-02/SUDARI-RESUME-PROPOSAL.md)은 Permission Gate와 Main 전송 승인을 구분한다. C01 후속 안정화 계약은 이식하지 않았고 별도 통합 검수가 필요하다. 통합 merge/main 병합/Windows packaging/공개 Release/운영 업데이트 송출은 하지 않았다.

독립 구현과 제한 합성 경로의 검토 자료를 제출한다. 일반 문서 의미/provenance, ChatGPT final wire, 공유 자유 생성 기능 복구, full Main 종료·업데이트·Windows와 기존 테스트 계약 조정은 후속 검토 대상이다. 다운로드 ZIP은 `/workspace/AI-SAFETY-02-evidence.zip`, 최종 receipt는 `/workspace/AI-SAFETY-02-DELIVERY.json`이다.
