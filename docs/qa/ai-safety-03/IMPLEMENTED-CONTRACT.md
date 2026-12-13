# 실제 구현 계약 / 설계 조정

기준: a76ebcd112ca6b81128f8052d4cecffddf343e01. 03A 문서는 설계 참고이며 신규 실행 증거가 아니다.

## 단일 authority

기존 AiSafetyAuthority Entry Map과 prepare/approve/request/consume/finish/cancel을 유지했다. prepareOperation은 operation policy를 같은 Map에 기록한다. LOW는 Main의 실제 context 등록과 내용 검사를 통과하면 policy-user-request로 승인된다. MEDIUM은 같은 authority의 native-review를 거친다. 120초 TTL, owner/frame/connection generation, URL/body, Provider/model, 단일 소비, AbortSignal과 available을 유지했다. 별도 LOW 승인 Map이 없다. lowContexts 및 BrowserWindow records는 권한/수명주기 기록이며 전송 승인 발급자가 아니다.

## 최소 권한 작성 context

Main이 독립 sandboxed BrowserWindow/session을 생성한다. frozen writer bridge에는 status/execute/cancel/deliver/close/dirty만 있다. 파일/공문/학생자료/clipboard/일반 invoke/parent AI proxy는 없다. 부모는 공개 baseline hash/revision과 kind, topicId, expectedProvider만 보낸다. 원문·제목·사용자 prompt는 자동 prefill하지 않는다. 실제 WebContents/mainFrame과 등록 generation으로 검증한다. 사용자 직접 입력은 검사한다. navigation/opener/download/permission/network 차단, 제한된 CSP를 적용한다.

생성 결과는 Main에 보관되고 사용자가 전달 버튼을 누른 때만 부모로 반환된다. 사용자가 선택/적용/저장하기 전에는 기존 원고·자산·Task/Calendar를 수정하지 않는다. 독립 dirty 닫기 확인과 부모 종료 투표를 연결했다. 한 창의 종료 투표가 다른 창 dirty flag를 지우지 않는다.

## 복구와 제한

- 일반 작성, Newsletter 원고/주제 재생성, 무참조 교육 이미지: 기존 builder/parser/편집/후보자산 저장 재사용.
- 기존 privileged generic signature/channel/result 유지: 항상 MEDIUM, native Main review. tool 이름 또는 LOW 문자열로 승격 불가.
- 기존 공문 create/revision/summary/OCR 추출 텍스트: 기존 전송본 편집/검사 후 MEDIUM. 원문 개인정보 검증 불확실 시 차단, 로컬 경로 유지.
- 기존 bounded 공문 operation은 별도로 그대로 유지한다.
- Purchase 및 참조 이미지: 검증 가능한 이미지 개인정보 검사 계약 부재. 사용자 확인만으로 안전성을 보증할 수 없어 원본 전송 HOLD. 로컬 OCR/crop/상품명 입력 안내. R09/R11의 정상 이미지 전송은 미복구이며 완료로 세지 않는다.
- ChatGPT generate/Record 외부 초안 gate 유지. AI-SAFETY-05 후속. 별도 Record API adapter 없음.
- family-letter 독립 엔진 없음. 일반 안내문 작성의 실제 지원 범위만 제공.

## 전송/응답

기존 Provider body builder의 실제 fetch 직전 immutable URL/body를 authority에 결합하고 승인 소비 후 그대로 전송한다. native 검토 시간은 Provider 네트워크 timeout과 분리한다. 모델/계정 변경과 취소 후 늦은 응답은 버린다. 일반 prose는 검토 대상이며 근거가 검증된 사실로 표시하지 않는다. Newsletter JSON과 이미지 응답은 기존 validator를 사용한다. 자동 재시도/자동 Provider 전환/코드 실행/자동 저장을 추가하지 않았다.

## D02 및 로그

code/stage/requestId/reason을 유지한다. approvalSource와 operation/risk/version은 내용 없는 Main metadata다. 원문/payload/credential/승인 token은 일반 로그에 기록하지 않는다. 기존 AiVault, 인증, Task/Event Store, 문서 출력 및 업데이트 정책을 교체하지 않았다.

## 한계

LOW 검사는 개인정보 부재 증명이 아니다. 라벨 없는 개인 식별정보 및 문맥상 건강정보 미탐 가능성이 있다. 명확한 민감 패턴은 거부하지만 자유문장 전체를 의미적으로 검증하는 새 엔진은 없다. 모호한 민감 입력은 지원을 확대하지 않고 수정/로컬 대체를 안내한다. 자동 비식별화 완전성, 이미지 개인정보 보호, 실제 Provider 응답 품질/비용, Windows/Tauri 전체 운영은 검증하지 않았다.
