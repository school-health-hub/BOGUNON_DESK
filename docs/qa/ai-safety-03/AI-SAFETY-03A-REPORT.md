# AI-SAFETY-03A 기능 복구 설계 완료 보고

2026-12-13 UTC. **03A 설계 제출 완료 / 설계 검토 대기 / 03B 구현 HOLD.** 제품 코드·브랜치·commit·push 변경 없음. 이번 단계의 제품 기능 복구·새 자동검수·실제 AI 실행은 NOT RUN이다.

## 개발 방향과 추천

Safety by Design, Usability by Default / AI When Needed를 반영했다. 02의 기존 AiSafetyAuthority를 유지하고 policy adapter/operation registry로 확장한다. 단일 승인 state/lifecycle을 새로 작성하거나 위험별 authority를 만들지 않는다. 기능 복구와 안전 검증을 동시에 완료해야 하며, 새 보안 테스트 통과만으로 기존 정상 업무 실패를 허용하지 않는다.

후속 Base는 **a76ebcd112ca6b81128f8052d4cecffddf343e01**을 추천한다. 제품 Source **3e05b49ef1c4633d924b0114ed470ac70395efe1**과 제품 내용은 동일하고 기존 합성 QA Host·회귀·native Rose 증거를 함께 재사용할 수 있기 때문이다. 원본 증거는 새 검수 PASS로 복사하지 않는다. branch 후보 **feature/common-ai-safety-function-recovery**는 로컬·원격에 생성하지 않았다.

추천 복구 구조는 typed operation + Main context 권한 분리 + 기존 generic 호환 adapter의 조합이다. privileged 공유 Renderer에는 기존 원문 접근 권한이 있으므로 tool/LOW 문자열만으로 무확인 전송 권한을 주지 않는다. 일반 작성 입력부만 최소 권한 context로 분리하고 기존 패널 디자인을 재사용한다. 기존 shared generic method는 검사·필요 승인 가능한 MEDIUM 호환 경로로 복구한다. 모든 기능을 B의 네 줄 문법에 맞추지 않으며 전체 free endpoint를 무보호로 열지도 않는다.

## 실제 기능 조사 결과

14개 조사 항목으로 요청한13종 및 별도Tauri 경로를 정리했다. 실제 UI/Preload/IPC/Service/Provider payload/응답·저장/제한 원인을 기능별로 기록했다. Base99→Source3e05의 실제 변경과 불변 blob을 비교했다.

- 공문 create/revision/summary와 OCR 텍스트 분석, 기존 결과의 업무·일정 검토 경로가 존재한다. 로컬 처리·기존 저장은 유지된다.
- 보건소식지 structured 원고·재생성 및 무참조/참조 이미지 Provider 경로가 존재한다. 02에서 Main Service blanket gate 때문에 실제 AI 생성이 제한됐다.
- Finder의 AiAssistant 생성은 제한됐지만 별도 YouTube Data API 검색은 AI 생성과 다르며 해당 gate의 차단 대상이 아니다. 검색·보관함은 회귀 보호 대상이다.
- Purchase는 실제 PNG bytes/text prompt를 API 또는 ChatGPT에 보내는 경로다. 제품 사진과 식별 문서·얼굴이 섞인 사진을 모두 LOW로 취급하지 않는다.
- Record의 Electron 외부 AI 초안은 현재 ChatGPT generateRecord에 연결되어 있다. API Provider 초안 adapter가 이미 있다고 기록하지 않았다.
- AiAssistant는 자유 입력 단일 요청/응답 및 복사를 지원한다. 독립 다중 턴 일반 대화·history 엔진은 확인되지 않았다.
- 가정통신문 문구/안내문 template은 있으나 독립 family-letter AI UI/IPC/engine은 확인되지 않았다. 범용 안내문 생성 가능성과 전용 기능 완성을 구분했다.
- Tauri AI는 별도 Rust host 경로로서 Electron 단일 authority가 자동 적용되지 않는다. 이번 복구 설계의 초기 적용 범위와 별도로 기록했다.

## 위험 정책과 정상 사용

LOW는 개인정보 징후 없는 일반 문서/보건교육/원고/무참조 교육 이미지 등이다. 기존 자연어·Provider·계정을 유지하고 실제 사용자 요청 버튼 외 반복 Main Rose를 생략하는 정책을 제안한다. Main 권한·내용 검사·최종 payload 결합·단일 소비는 그대로 적용한다. 일반 건강교육 용어를 개인의 건강상태로 오인해 일괄 차단하지 않는다.

MEDIUM은 일반 공문·내부자료·참조 파일·구매 이미지·개인 기록 가능성이 있는 입력이다. 기존 검사/비식별화/로컬 OCR·전송본 편집을 재사용하여 최소화→재검사→필요한 Main Rose를 거친다. 일반 자연어 지원을 설계하되 검사 불확실 개인정보는 승인만으로 강제 전송하지 않는다.

HIGH는 user payload의 secret/인증정보·부적절한 식별 학생건강 원문·권한 위조·cap 재사용·Provider/account/payload 변조·임의 실행이다. 해당 요청을 차단하고 로컬 대체/입력 수정의 구체적 해결을 제공한다. 정당한 기존 Provider 인증 transport를 차단하는 정책은 아니다.

LOW 위험 분류도 자유 문장의 개인정보 부재를 완전히 증명하지 못한다. context 분리는 자동 원문 유입/공유 권한 우회를 줄이지만 수동 붙여넣기·라벨 없는 이름 미탐을 없애지 못한다. 이 잔여 위험과 실제 승격 조건을03B 검토에서 명시적으로 승인해야 한다. 현재02 유한문법의 검증 보증과 LOW 위험 기반 허용을 동일하다고 표현하지 않는다. 모든 자연어를 일괄 차단하는 것을 최종 구조로 삼지도 않는다.

## 안전 관리 책임

| 체계 | 실제 확인과 책임 |
| --- | --- |
| Storage Guardian | AGENTS/scripts/BUILD-STORAGE 확인, 디스크/RAM/경로·소스·캐시·증거 보호 |
| School Security Guardian | 동일 명칭의 독립 정책 파일은 검색 범위에서 확인되지 않음. 실제 기존 scan-product.mjs는 제품 내 QA/합성 marker 유입·패키지 경계 검사, school09-native-security.py는 Windows PG/Auth/SQL 보안 범위다. 일반 문서 익명화 도구로 해석하지 않음. 후속 공식 정책 위치 확인·기존 검사 재사용, 중복 프레임워크 생성 금지 |
| Common AI Safety | 실제 operation 위험/최소화/검토·승인/권한·최종payload/응답·취소·진단. 기존 authority 하나 |
| Health Data Guard | 온라인 보건실 학생건강정보 전용 책임. 동일 명칭 구현/정식 정책은 이번 Source에서 확인 안 됨. 보건교육·일반 작성에 일괄 적용하지 않되 실제 보호대상 데이터가 있으면 적절한 보호 적용 |

기존 검사를 이번에 실행하지 않았다. 명칭이 확인되지 않은 외부 정책까지 적용 PASS를 주장하지 않는다. 자세한 범위는 evidence/GUARDIAN-SCOPE.json에 보존했다.

## 회귀16건과 복구 완료 조건

기존 Base 동일 재현4건, API 정확 목록 호환성1건, 새 생성 제한11건을 분리했다. 11건은 API관련6/ChatGPT관련5로 나뉜다. 각 테스트의 정확한 이름·파일·원래 동작·현재 gate·사용자 기능·복구 단계·함께 검증할 안전 조건을 별도 분석했다. Base의 확대54/54가02에서43/54로 된 사실을 유지한다.

API6건과 새 API목록1건은03 관련 기능 단계에서 복구해야 한다. ChatGPT5건은05의 wire/account 검증과 함께 실제 동작을 복구하기 전까지 미해결이다. 다른 검증된 API 기능을 그때까지 불필요하게 막지 않는다. 새 API 목록은 기존caller/고정channel/시그니처·freeze·sandbox·권한·실제업무 동작을 검증하고 공개 계약을 승인한 뒤에만 갱신한다. 오래된 기대라는 이유로 자동 PASS 처리하지 않는다. 이번에는 테스트를 변경하지 않았다.

후속 acceptance는 LOW 정상 생성/추가Rose0, MEDIUM 정상 전송본 검토, HIGH 차단 및 공통D01/D02/실제저장/취소를 함께 요구한다. 모든48개 계획 항목은 NOT RUN이다. 기존 A/B/02 숫자를 새 결과로 합산하지 않았다.

## 구현 순서·제품 영향·후속 경계

공통 policy adapter·권한 분리 → 일반 뉴스레터 텍스트 → Finder/기존 일반 작성 → 무참조 교육 이미지 → 일반 문서/공문 → Purchase → 비식별 Record 순서를 추천한다. API/회귀 호환성은 각 단계 gate에 포함한다. 일반 문서 자동 업무 후보화 심화는04, ChatGPT Rust 최종 전송·계정 결합은05다. LOW 입력부의 최소 분리가 예상보다 크면 검증 가능한 MEDIUM 기능을 독립 복구하면서 해당LOW 작업의 범위만 재검토한다.

예상 변경은 authority의 정책 고정 부분/타입, operation registry, Main context·preload/IPC, 기존 Service dispatch 및 최종 Provider builder adapter, 기존 입력 패널·dirty/상태 안내, 기능별 테스트다. DB·Provider·인증·새분석엔진·전면UI·authority 재작성은 계획하지 않는다.

수다리는06에서 검증된 operation부터 개별 연결을 승인받는다. summary/tasks/draft/family-letter 각각 실제지원·안전계약 범위를 확인하고 다른미완료기능을 불필요한 선행조건으로 두지 않는다. Skill Gate는 외부전송승인을 대신하지 않는다. 이번에 스킬 연결/HOLD 해제를 하지 않았다.

## 보호·자원·제출 판정

실제 원격: A9a502753…, B5e2ed1f…, 02a76ebcd…, SUDARIf0a084b…, 안정화b5f69e8…, beta9a265492…, mainb44c6c6…를 조사했다. 후속 branch는 없었다. 두 기존 checkout은 clean이며 종료 시 원격/HEAD/status를 다시 확인한다. 승인Base 및 Source ancestry와 Source→final의 제품불변을 확인했다. 원본bundle/ZIP은 변경하지 않았다.

Cloud Linux 시작 시 디스크 여유 약28GiB, available RAM 약16.6GiB. 이번 단계 빌드·의존성설치·캐시삭제·기존QA재실행·Electron 실행·실제/합성AI호출은 모두0이다. 제출문서·근거복사본은 /workspace/AI-SAFETY-03A에만 저장한다. preflight/final protection/resource/hash와 문서검사는 evidence에 보존한다.

판정: 03A 설계 작성 COMPLETE(승인 대기), 기능복구 구현 HOLD, 기능검수 NOT RUN, LOW 일반문장 미탐 보증 없음, ChatGPT05 HOLD, SUDARI 연결별도승인, 전체제품AI안전성 PARTIAL 유지, 원격문서보존 N/A(금지된commit/push없음), Windows NOT RUN.

**전체 통합 설계방에 Base a76ebcd…, 제안 branch, 단일 authority의 policy 확장 및 최소context 분리·위험정책을 검토한 뒤 별도03B 구현 승인을 요청한다. 승인 전 제품 변경은 진행하지 않는다.**

## 문서 목록

- [위험 정책](AI-SAFETY-03-RISK-POLICY.md)
- [실제 기능 목록](AI-SAFETY-03-FUNCTION-INVENTORY.md)
- [기능별 복구](AI-SAFETY-03-FUNCTION-RECOVERY-PLAN.md)
- [권한·authority 확장](AI-SAFETY-03-CAPABILITY-DESIGN.md)
- [legacy 대안 비교](AI-SAFETY-03-LEGACY-RECOVERY.md)
- [회귀16건](AI-SAFETY-03-REGRESSION-ANALYSIS.md)
- [사용자 경험](AI-SAFETY-03-UX-PROTECTION.md)
- [정상 업무+안전 검수](AI-SAFETY-03-ACCEPTANCE-MATRIX.md)
- [Base·브랜치](AI-SAFETY-03-BASE-AND-BRANCH-PROPOSAL.md)
- [구현 순서](AI-SAFETY-03-IMPLEMENTATION-PLAN.md)
- [후속 연결](AI-SAFETY-03-SUDARI-HANDOFF.md)
