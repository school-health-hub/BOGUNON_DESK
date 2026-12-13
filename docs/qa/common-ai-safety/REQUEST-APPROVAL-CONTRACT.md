# 요청 결합형 Main 승인

AiService의 AiSafetyRequests(Main 메모리 전용) → safetyPrepare/safetyApprove/safetyExecute/safetyCancel. production preload에는 이 네 고정 함수만 추가. owner/계정/Provider/모델/payload/목적을 Renderer가 승인 인자로 보내지 못한다. operation common.official-summary-v1, purpose 고정. legacy generate는 예약된 safety marker prompt를 거부한다. 기존 다른 legacy 기능을 전역 안전화한 것은 아니다.

prepare: 동일 owner의 이전 후보 폐기, 원본 검사와 마스킹/재검사, 현재 Provider/model/account generation 저장, request UUID 생성, 실제 URL+body SHA256, 첨부[]/정책 버전/목적 고정. 만료는 준비 후 120초. 타이머 unref로 만료 시 후보 삭제, 최대16개 보유. preview clone의 변조는 내부 record에 영향 없음.

approve: 검증된 WebContents+mainFrame owner와 현재 connection 확인. 기존 Main reviewSend→showRoseConfirmation에서 전체 최종 body·Provider/model·목적·첨부없음을 확인한다. 해당 함수는 본문을 잘라내지 않고 HTML escape/scroll로 표시한다. 실제 OS 창은 이번 Host에서 합성 결정 port로 주입했으므로 native UI 검수 NOT RUN. review 중 재준비/종료/connection 변경/만료면 승인을 발급하지 않는다. 승인시각 기록 후 randomUUID token 발급. token은 로그/디스크/실행 이력에 저장하지 않는다.

execute: 정확한 requestId+token만 허용. current owner/frame/Provider/model/account generation/TTL/승인시각/단일사용을 확인한다. 기존 generateAiText의 최종 payload 구성 직후 callback에서 실제 body를 대조하고 후보를 재검증한다. await 전 동기 소비 후 동일 body를 기존 aiJson→deps.fetch로 넘긴다. 병렬 duplicate는 한 번만 소비. BUSY 중복 실패가 실행중인 요청의 취소 권한을 지우지 않도록 별도 run owner identity를 둔다. 실패/완료/cancel/dispose/계정·모델 변경/관련 창 종료에서 파기. 재시도는 새 prepare와 승인 필요. 자동 Provider 전환/재시도 없음.

실행 기능 ID, 목적, 첨부는 operation 정책에 고정되어 있어 별도 값으로 변경할 수 없으며 추가 필드는 거부한다. approved exact payload에는 고정 분석 지시문도 포함. 인증 헤더는 기존 AiVault 연결만 사용하며 UI에 키를 보내지 않는다. 내부 승인 authority를 debug/운영 IPC로 노출하지 않는다. safetyMetadata는 pending/active 개수·Boolean만 반환하는 Main 내부 진단이다.
