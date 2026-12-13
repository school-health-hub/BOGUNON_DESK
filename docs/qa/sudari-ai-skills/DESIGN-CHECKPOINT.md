# SKILL-05A 연결 설계 checkpoint

2026-12-13 KST. 승인 Base 83d46371ac96ccaca2e92c49c612c6fd988b51bf 유지.

실제 소스 조사 후 결정: 기존 개인정보 검사만으로는 마스킹 검증 완료를 증명할 수 없다. 따라서 외부 AI 전송은 이번 연결에서 HOLD. 이 checkpoint 파일은 초기 안전 구현 후 기록되었으며 별도 사전 승인 완료 증거가 아니다. 사용자의 사전 승인 범위 내 안전 부분만 구현한다.

- Registry/Manifest: electron-p0/main/skills/registry.ts, skill-protocol.ts. 고정 ID, on-demand, discard-late-results.
- Permission Gate/IPC: main/skills/ipc.ts, main/policy.ts. 실제 sender/frame 확인, 단일 사용·owner 결합 grant.
- Execution Manager: main/skills/engine.ts. available/stop, enabled, expiry, cancel, metadata-only history. AI 네트워크 권한 없음.
- 공문작업실: renderer/P0App.tsx의 OfficialDocumentWorkspace/renderAiWorkflow. 기안 create/revision/summary, apply 후 기존 수정·저장·ODT 계약. 신규 UI/엔진으로 대체하지 않는다.
- 공문 캡처/OCR: renderer/official-document/OfficialQuickCapture.tsx, OfficialImageInput.tsx → main/official-images.ts, purchase-image-ocr.ts. 사용자 가림 적용 및 로컬 OCR. 문서 전체 자동 첨부 없음. 로컬 스킬은 사용자가 확인한 텍스트만 직접 선택해 입력한다. 자동 OCR 연결 NOT IMPLEMENTED.
- 문서 텍스트/파일: main/official-document-files.ts와 src/official-document의 기존 계약. 로컬 검토에 파일 권한을 추가하지 않는다.
- 개인정보: main/ai-privacy.ts, src/official-document/privacyGuard.ts, OfficialDocumentAiConfirmation.tsx. 패턴 검사는 보조이며 모든 개인정보를 탐지하지 못한다고 명시. 마스킹 검증 완료 토큰/증명 없음. 이 경로를 검증된 마스킹으로 주장하지 않는다.
- Provider/API: main/ai-service.ts, ai-vault.ts, ai-network.ts. 기존 OpenAI/Gemini 자격증명과 네트워크 계층; status는 로컬, connect/restore는 모델 조회 가능하여 이번 실행 금지. generate는 request {tool,prompt}, native reviewSend 후 네트워크. 새 Provider/인증/AI 네트워크 계층 없음.
- ChatGPT: main/chatgpt-service.ts, preload/protocol의 기존 계정 경로. 운영 연결·실제 호출 NOT RUN.
- 응답: 일반 AI {text}, 이미지 official JSON parseOfficialImageAnalysis. 이미지 schema는 evidence 포함 여부를 검사하나 업무 의미·제출처·방법 전부를 보증하지 않음. AI 날짜·근거 강화는 공통 schema/엔진 충돌 가능성이 있어 HOLD.
- 업무: LocalTaskComposer → LocalWorkspaceProvider → production tasks IPC → LocalTaskStore. 기존 승인/수정/저장 및 revision 사용. 새 DB 없음. 제목만 전달, 마감일 자동 주입 없음.
- 일정: LocalEventStore 및 LocalCalendarProvider; Workspace adapter의 한국 날짜 정책 유지. 신규 일정 쓰기 및 엔진 없음.
- 종료/업데이트: main.mts SkillEngine.available/stop 및 renderer useUpdateWorkGuard 재사용. 로컬 원문 존재 시 작업 보호.
- 가정통신문: src/official-document의 입력/문서 분류 경로 재사용 후보이나 이번 수다리 연결에서 검증된 전용 생성 계약 미확인. 지원 대기. 기존 기안 생성은 지원하지만 수다리 AI 호출 연결은 마스킹 계약 HOLD.

## 승인 구현

1. 기존 3개 스킬 유지. 기존 설정을 엄격한 기존 3-ID 형태에 한해서만 8-ID 형태로 마이그레이션.
2. AI 4개 ID는 aiRequired=true/supported=false/permission=none, Main prepare/setEnabled 거부. 메뉴는 지원 대기를 명시하며 상태만 표시.
3. sudari.document-review: 비AI 로컬 핵심정리. Main 단일 사용 grant로 전용 화면 개방. 기존 summaryExtractor/날짜 parser 그대로 재사용. 원문 근거·날짜 상태, 사용자 단일 후보 선택. 기존 task-draft IPC 경로로 제목 전달. 원문·응답·파일 경로 기록 없음.
4. 전용 실행 Dialog에서 결과 표시. 일반 환경설정에서는 결과를 쌓지 않도록 실행 버튼은 전용 Dialog로 연결.

## 충돌 조사

원격 integration/beta18-sudari-newsletter = 9a2654921c6a383b72addf2b55be6b31b1326534.
원격 fix/beta18-stabilization = bc5e1bce5c5217b9b39de5bdcfbf491cb92c5ea4 (제시된 35199273에서 이동).
기존 Skill Engine 원격 = 승인 Base. 07c3142 → Base의 제품 소스 차이 없음; QA 자료와 QA 설정만 추가.
안정화와의 주요 공통 변경 후보: main.mts, ai-service.ts, chatgpt-service.ts, ai-network.ts, protocol.ts, OfficialAiWorkflow.tsx, imageAnalysis.ts, SummaryTaskReview.tsx. 이번 구현은 이 공통 AI 파일들을 수정하지 않는다. Skill Engine/Registry/SkillPanel/Sudari는 안정화 대비 차이가 있으므로 통합 시 수동 계약 확인 필요. 통합 merge 하지 않는다.

## HOLD / 추가 승인 요구

검증 가능한 마스킹 및 Provider·모델·목적·전송 내용·실행 요청 결합 승인 계약을 공통 AI 엔진에 추가/재사용하는 변경. 이후 기존 최종 네트워크 경계 fixture 주입으로 실제 AI IPC/승인/응답 schema/취소를 검증. 이 승인 전 AI 스킬을 활성화하지 않는다.
