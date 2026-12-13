# AI-SAFETY-03B/C 완료 보고

## 판정: PARTIAL — 검증된 API 업무 기능 복구, Purchase·ChatGPT 일부 HOLD

기존 단일 AiSafetyAuthority를 확장했다. 공유 자유 생성은 Main MEDIUM 검토로 복구하고, 원문/파일 권한이 없는 독립 작성 context에서 일반 자연어 LOW 요청을 실행한다. 새로운 authority·AI 엔진·인증·DB는 만들지 않았다. 전체 제품 통합·실제 AI 호출·출시는 수행하지 않았다.

- 승인 Base: `a76ebcd112ca6b81128f8052d4cecffddf343e01`
- 제품 Source: `d276add0854e4daced34764a3e78c927feb0c537`
- 브랜치: `feature/common-ai-safety-function-recovery`
- 작업 경로: `/workspace/worktrees/common-ai-safety-function-recovery`
- QA commit 및 최종 로컬/원격 SHA: 별도 `AI-SAFETY-03-DELIVERY.json` 참조. 자신의 commit SHA를 본문에 순환 기록하지 않는다.

## 실제 검증

| 검사 | 결과 | 해석 |
|---|---|---|
| Main / Renderer / Tests / Host TypeScript | 4/4 PASS | CHECKS.json 및 각 로그 |
| 집중 검사 | 199/199 PASS | 신규 정책, 기존 API/Newsletter, bounded 경로, frozen bridge, D01 |
| 기존 확대 회귀 | 47/54 PASS | 실패 7 = ChatGPT 5 + Purchase 이미지 2, 미해결/HOLD |
| 관련 회귀 | 170/174 PASS | 실패 4는 승인 Base에서 재현 |
| 추가 Finder 회귀 | 57/62 PASS | UI 실패 5도 승인 Base에서 동일 재현. 기존 16건과 별개 |
| 실제 Linux Electron Host | 8/8 PASS | 두 해상도 Newsletter 생성·선택·저장·이미지, 일반 작성/공문, Main 승인·거부·취소·120초 만료, Gemini, child dirty 보호 |
| 기존 product boundary scanner | PASS | 컴파일된 JS 206개에 대한 기존 제한된 marker/패키지 검사. 종합 보안 인증 아님 |
| 실제 외부 AI API / 외부 업무 프로그램 | 0 / 0 | 최종 실행 경계 합성 주입, 네트워크 canary 차단 확인 |

검사 집합은 서로 중복되므로 PASS 수를 합산하지 않는다. 과거 02 증거는 참고 자료이며 이번 PASS 수에 포함하지 않았다. 최종 숫자와 네트워크 계수는 [SUMMARY.json](docs/qa/ai-safety-03/SUMMARY.json), [NETWORK-CALLS.json](docs/qa/ai-safety-03/NETWORK-CALLS.json), [HOST-RESULTS.json](docs/qa/ai-safety-03/HOST-RESULTS.json)에 보존한다.

직접 호환성 목표 7건 중 **5건 PASS / 2건 HOLD**다. R01–R04의 원래 정상 동작과 assertion을 유지했다. API01은 frozen named bridge·실제 caller·Host·기존 signature/channel/result/error를 확인한 뒤 additive 목록을 명시 갱신했다. 임의 invoke 또는 자격증명 조회 API를 추가하지 않았다. 02의 일괄 차단 검사는 승인된 MEDIUM 복구·위조 LOW 거부·실제 boundary 검증으로 대체했으며 기존 실패 기록도 유지했다. 기능 복구 없이 assertion만 제거하지 않았다.

## 기능별 분리 판정

| 항목 | 판정 | 실제 범위 / 제한 |
|---|---|---|
| 단일 Main authority | PASS | 기존 Entry Map/TTL/consume/owner/frame/account/AbortController 유지 |
| LOW 위험 정책 | PASS (제한 범위) | Main 등록 context, 자연어 일반 교육, policy-user-request, 추가 Main Rose 0. 개인정보 부재 증명 아님 |
| MEDIUM 위험 정책 | PARTIAL | 안전한 자연어 실제 실행·전송 검토·Main 승인. 일반 비정형 개인정보 완전 제거는 검증 못함 |
| HIGH 위험 정책 | PARTIAL | 명확한 secret/식별 라벨/권한·payload 위조 차단. 라벨 없는 가상 복약 문장 미탐 있음 |
| 최소 권한 context | PASS (Host 범위) | 실제 sandboxed child/session/고정 bridge, parent raw proxy·원문 prefill 없음 |
| 기존 generic 호환 경로 | PASS (텍스트 API) | 기존 method/channel 유지, privileged 요청은 MEDIUM, tool 이름 변경으로 LOW 불가 |
| 보건소식지 텍스트 생성 | PASS | 자연어 → 기존 JSON parser → 후보 선택/편집/적용 → 기존 JSON 저장 |
| Finder AI 보조 | PASS | 기존 AiAssistant 단일 요청/응답·복사 구조, LOW 실제 Host |
| 기존 YouTube 검색 보호 | PARTIAL | 비AI 코드 무변경/fixture 회귀. UI 및 실제 YouTube API NOT RUN, 검색어 개인정보 확대 정책 미적용 |
| 기존 일반 AI 작성 | PASS | 실제 LOW 작성 창 및 기존 결과 화면 반환 |
| 무참조 교육 이미지 생성 | PASS (OpenAI 합성) | 기존 Provider builder/validator/미리보기/후보자산/명시 적용/저장. 실제 품질 미검증 |
| 참조 이미지 생성·편집 | HOLD | 검증 가능한 이미지 개인정보 보호 계약 부재 |
| 공문 분석 | PARTIAL | 안전한 자연어 텍스트 summary 실제 Main 승인/기존 결과. 전체 문서 의미 정확성·원본 이미지 안전성 미보증 |
| 공문 create/revision/summary | PARTIAL | 기존 generic Service 복구, summary 및 독립 새 작성 실제 UI. create/revision 모든 화면 조합 NOT RUN |
| 일반 문서·안내문 생성 | PASS (일반 작성 범위) | 기존 결과 검토·편집 연결. 독립 family-letter 엔진 완료 아님 |
| Purchase API 이미지 분석 | HOLD | 개인정보 검사 가능한 이미지 입력 계약 없음. 상품/얼굴/명찰 자동 구분을 구현했다고 주장하지 않음 |
| 생활기록부 로컬 처리 | PARTIAL | 기존 로컬 비식별화/작성/편집 코드 무변경, 전체 UI NOT RUN |
| 생활기록부 외부 AI 초안 | HOLD | 기존 ChatGPT generateRecord gate, 신규 API adapter 없음 |
| ChatGPT 생성 | HOLD | Rust/account 최종 경계 AI-SAFETY-05 대상, 인증 구조 보존 |
| 신규 API 목록 호환성 | PASS | 명시 additive API/기존 caller/실제 production preload |
| API 관련 회귀 6건 | PARTIAL | R01–R04 PASS, R09/R11 HOLD |
| ChatGPT 관련 회귀 5건 | HOLD | R05–R08/R10 기존 실패 유지 |
| D01/D02 | PARTIAL | unit/실제 child dirty·native 취소·만료/안전 reason. 전체 production Main 종료·업데이트 및 Windows NOT RUN |
| 48개 acceptance | PARTIAL | 각 행 정상 기능·안전·UX·증거를 분리, ACCEPTANCE-MATRIX.md 참조 |
| 실제 Windows 제품 | NOT RUN | Linux 결과를 Windows 제품 검증으로 확대하지 않음 |
| 전체 제품 AI 안전성 | PARTIAL | 미적용 ChatGPT/Tauri/이미지 및 탐지 한계 존재 |
| SUDARI 연결 후보 | PARTIAL | 아래 개별 후보만 제안, 브랜치/스킬/HOLD 변경 없음 |
| 독립 원격 보존 | DELIVERY 참조 | 일반 push 후 실제 원격 재조회 결과로 판정 |

## 구현 및 실제 업무 흐름

일반 작성 LOW 창은 기존 문서를 읽거나 parent prompt를 자동 전달받지 않는다. 사용자가 주제를 직접 입력한다. 기존 Provider 연결을 그대로 쓰고 요청별 최종 URL/body·model/account generation·owner/frame·정책 버전·TTL을 결합한다. 정상 LOW는 추가 확인창 없이 실행되며 결과 전달과 기존 원고 적용/저장은 각각 사용자 동작이다.

기존 privileged Renderer의 자유 입력은 MEDIUM adapter를 거친다. Main에서 내용 및 전체 envelope를 검사하고 실제 전송 내용을 Main Rose에 표시한 뒤 같은 authority에서 단일 소비한다. 승인 시간은 Provider timeout과 분리한다. 취소/연결 변경 뒤 늦은 응답은 폐기한다. 기존 bounded 공문 경로는 회귀 보호한다. 일반 공문을 업무 3종으로 강제하지 않는다.

이미지 원본을 개인정보가 없다고 검증할 근거가 없어 Purchase·참조 이미지 전송은 HOLD했다. UI에 로컬 OCR/crop/상품명 텍스트 대안을 안내했다. 기존 사용자 영향은 두 Purchase 정상 이미지 실행 회귀가 미복구 상태라는 점이다. 사용자 확인만으로 검사 실패를 우회하지 않는다.

자세한 실제 계약과 03A 대비 조정은 [IMPLEMENTED-CONTRACT.md](docs/qa/ai-safety-03/IMPLEMENTED-CONTRACT.md), 변경 파일/해시는 [SOURCE-MANIFEST.json](docs/qa/ai-safety-03/SOURCE-MANIFEST.json)에 있다. AiService/ChatGPTService/AiVault, 인증, Task/Calendar, 문서 출력, SUDARI 자산은 교체하지 않았다. 전체 기존 기능에 bounded 정책을 강제하거나 전면 비활성화하지 않았다.

## 개인정보 한계 및 발견 사항

[PRIVACY-CORPUS.json](docs/qa/ai-safety-03/PRIVACY-CORPUS.json)에 합성 입력 16건을 보존했다. 일반 질병 예방 교육은 허용하고 명확한 식별·인증정보/제어·실행 위험은 차단했다. **라벨 없는 가상 복약 문장 미탐 1건, 일반 기호 문장 오탐 1건**이 있다. 이 검사는 완전한 익명화/의미 이해 검증이 아니다. 자유문장에 지원하지 않는 개인정보 표현이 있을 수 있다. 보호 대상 원문을 모두 안전하게 처리할 수 있다고 주장하지 않는다.

실제 학생·교직원·건강자료나 학교 공문은 사용하지 않았다. corpus 문자열은 실제 인물과 무관한 합성 fixture다. 미탐을 은폐하거나 허용 범위를 넓히기 위해 검사 기준을 완화하지 않았다. 향후 문맥 기반 식별정보 탐지·로컬 비식별화 검증은 별도 개선과 합성 corpus 확대가 필요하다.

## 검수 한계와 기존 결함

Host는 production preload·실제 Main handler/Service/builder/authority/실제 Rose·기존 Renderer·격리 실제 Store/자산/JSON 저장을 사용한다. 전체 production Main 실행을 대체하지 않는다. 파일 선택/덮어쓰기 native port는 합성이다. 외부 AI 대신 최종 fetch 경계에 합성 응답을 주입했다. 새 Provider/인증 우회나 운영용 합성 스위치를 추가하지 않았다.

기존 회귀 4건과 추가 Finder UI 5건은 승인 Base archive에서 동일 이름/실패로 재현했다. [BASELINE-DEFECTS.json](docs/qa/ai-safety-03/BASELINE-DEFECTS.json) 및 원시 로그를 보존했다. 관련 없는 결함은 수정하지 않았다. 이전 Host 검사 실패(중복 버튼, 비동기 dirty/저장 assertion 타이밍)와 수정 후 결과도 유지했다.

NOT RUN: 실제 AI 품질/비용, 운영 자격증명, ChatGPT Rust helper, Tauri, Windows packaging/종료·업데이트/설치, native ODT/PDF 출력, 모든 실제 OCR·이미지 개인정보 검사, 실제 YouTube API/UI. 실행하지 않은 화면을 목업으로 대체하지 않았다. [gallery.html](docs/qa/ai-safety-03/gallery.html)은 실제 실행 캡처다.

## 자원·보호 및 후속 제안

Storage Guardian의 Linux 실제 자원 조건을 충족했다. 독립 worktree와 기존 의존성/공식 Electron을 재사용했다. 전체 제품 빌드·의존성 설치·캐시/소스/증거 삭제는 하지 않았다. 자원 및 보호 ref before/after는 RESOURCES.json/PROTECTED.json에 기록한다. 기존 A/B/02/안정화/SUDARI/beta/main 및 Git bundle을 보존한다.

후속 SUDARI-SKILL-06 후보는 일반 작성, 일반 안내문/기안 초안, 검증된 bounded 공문 요약이다. Skill Gate는 기능 허가만 담당하고 Common AI Safety가 실제 전송을 담당한다. 안전한 LOW는 반드시 실제 독립 context 사용자 입력을 거쳐야 하며 parent 원문을 대신 주입하지 않는다. 공문 업무 추출은 AI-SAFETY-04의 정책/근거 검증 이후 별도 연결한다. Purchase/참조 이미지·Record/ChatGPT는 현재 HOLD다. 이번에 스킬을 연결하거나 HOLD를 해제하지 않았다.

AI-SAFETY-04: 공문 자동 후보화·기존 업무 등록 개선. AI-SAFETY-05: ChatGPT Rust 최종 URL/body/account attestation 및 기존 5건 회귀 복구. 공통 authority 전면 재설계는 필요하지 않다. 실제 API 및 전체 통합/출시는 별도 승인 대상으로 유지한다.
