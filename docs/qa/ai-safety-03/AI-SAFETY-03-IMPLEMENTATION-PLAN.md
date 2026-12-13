# 단계별 구현·집중 검수 계획

> 03A 설계 제출 · 2026-12-13 UTC · 제품 구현·검수 결과가 아닌 후속 승인용 제안. 03B HOLD.

## 실행 순서 제안

1. 단일 authority의 기존 lifecycle을 유지한 policy adapter와 Main context 권한 분리부터 작은 단위로 구현한다. 기존 bounded 공문 정책을 먼저 회귀 보호한다.
2. 가장 빠른 복구는 기존 structured newsletter 텍스트: month/schoolType/brief·고정 응답 parser를 활용하고 새 일반 작성 입력부 LOW를 연결한다. 정상 생성·불필요한 Rose0·편집 적용을 동시에 검증한다.
3. Finder의 기존 비AI YouTube 검색을 보호하면서 일반 AiAssistant 작성과 기존 generic API 호환 adapter를 복구한다. 별도 다중 턴 챗봇은 만들지 않는다.
4. 무참조 교육 이미지 생성부터 복구한다. 참조 이미지·편집은 별도 MEDIUM 계약 검증 후 추가한다. image_generation tool 설정/이미지 결과 저장 계약을 유지한다.
5. 기존 공문 create/revision/summary·일반 안내문 생성의 입력별 LOW/MEDIUM 경로를 복구한다. 일반 자연어를 유지하고 개인정보 의심 시 전송본 최소화/검토를 제공한다. 자동 업무 후보화 심화는 04다.
6. Purchase 상품 이미지의 inspection/crop/참조 byte 결합·결과 review를 검증해 복구한다. 검사 불가 이미지 대신 로컬 OCR/상품명 텍스트를 제공한다.
7. Record의 비식별 예시·활동 메모 초안 정책을 검증한다. 현재 Electron 외부 실행은 ChatGPT에만 연결되어 있으므로 해당 transport 실제 복구는 05와 연계한다. 기존 API Provider용 adapter 추가는 재사용 가능 범위·응답 계약을 별도 승인받고 진행한다. 신규 Provider 구축이 아니다.
8. API 목록 호환성과 기존 회귀 복구는 마지막에만 미루지 않고 각 단계 완료 gate에 포함한다. API 관련6건과 신규 목록1건은 해당 단계에서 원래 기능을 복구해 검증한다. ChatGPT 관련5건은 05 완료 전 성공으로 바꾸지 않는다.

각 단계는 다른 미완료 기능에 불필요하게 종속하지 않는다. generic 재활성화 한 번에 모든 기능을 열지 않으며, 검증한 operation만 기능 상태를 복구한다. LOW 격리 구현이 지연돼도 검증된 MEDIUM 경로의 독립 복구를 진행하되 이를 최종 UX로 고착하지 않는다.

## 검증 순서·판정

Storage preflight → 변경 checkpoint → Main/Renderer/test typecheck → 순수 policy/permission 및 기존 기능 회귀 → 필요한 최소 빌드 → 실제 production preload/Main/service/최종 boundary 합성 Host → 실제 Main Rose가 필요한 경우 승인/거부/취소/만료 → 두 해상도 실제 UX/저장 → 실패 수정/재검수 → Source/QA 분리 commit/일반 push/receipt 순서다.

최종 네트워크를 deny하고 guard 자체 canary 및 합성 생성/catalog/차단/취소를 별도로 계수한다. API 실제 계정·학교 문서·실제 개인정보는 사용하지 않는다. 기존 테스트를 기능 복구 없이 기대값만 변경하지 않는다. 새 Source에서 기존 Base4 결함은 별도 재현/추적하고 신규 기능 호환 실패는 해당 기능 완료의 차단 사유로 둔다.

## 예상 변경 파일

- main/ai-safety/authority.ts, protocol.ts: 기존 state/lifecycle 유지, registry adapter/공통 prepared view만 확장.
- 기존 pure privacy/response 모듈: operation별 검사/응답 adapter, 이름·일반 교육 주제 오탐 검수. 새 독립 개인정보 시스템 금지.
- main/main.mts, preload/preload.cts, protocol.ts, policy.ts 인접 권한 코드: context role·typed channel·실제 sender/frame·feature 상태.
- main/ai-service.ts, ai-network.ts, newsletter-ai-text.ts, newsletter-ai-image.ts, ai-image-network.ts: block을 검증된 정책 dispatch로 대체, 기존 payload builder와 실제 bytes boundary 일원화.
- renderer/ai/AiTools.tsx, P0App.tsx, NewsletterAiProductionPanel, OfficialAiWorkflow, PurchaseAiControls, RecordHelperWorkspaceView: 기존 UI 재사용·입력부 권한 격리·결과 검토·dirty 보호.
- 기존 서비스/preload/이미지/권한/D01/D02 테스트와 기능별 합성 Host. 검토 승인 없는 버전/서명/OAuth/저장 DB 변경 없음.

주요 위험은 기존 권한과 분리 입력부의 parent proxy, account generation, 불필요한 확인창 잔존, 개인정보 검사 오탐/미탐, image tool/body의 late 변경, 두 context dirty 합계, legacy 호환 adapter가 LOW 권한으로 오인되는 경우다. 기능별 성공과 차단을 함께 acceptance gate로 둔다.
