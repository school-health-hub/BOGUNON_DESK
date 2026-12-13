# 통합 acceptance 추적

02A 62개 요구 ID를 새 통합 구현 증거로 추적했다. PASS는 제한된 합성 경계에 한정한다. A/B 기존 숫자를 합산하지 않았다. full Main·Windows·일반 문서 의미 검증을 Host PASS로 대체하지 않는다.

| ID | 조건 | 결과 | 실제 근거 / 한계 |
| --- | --- | --- | --- |
| P01 | 세 허용 업무 × 선택 enum 조합 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P02 | 허용하지 않는 업무·임의 추가 키 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P03 | 자유 문장·공개 문서 주장 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P04 | 라벨 없는 가상 학생/교직원/건강 식별 문자열 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P05 | 이름+학년·반·번호 복합 식별 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P06 | 지원 민감 라벨 값 제거·재검사 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P07 | 불가능한 날짜·윤년·월말 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P08 | 중복 라벨·CRLF·NFKC 불일치·Unicode 혼동 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P09 | 이미지·첨부·검사 불가 파일 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P10 | 추출기 임의값/evidence 위조 | PARTIAL | UNIT.json: bounded operation privacy / Main input reentry — Strict Main snapshot projection verified; general prose meaning and independently authenticated file provenance HOLD. |
| P11 | 원문·추가 context·시스템 메시지 재유입 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| P12 | 사용자 강제 확인·Boolean 승인 | PASS | UNIT.json: bounded operation privacy / Main input reentry — Bounded synthetic source checks; see mapped suite/Host below. |
| A01 | 승인 없는 실행 | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A02 | 정상 Main 승인 OpenAI | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A03 | 정상 Main 승인 Gemini | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A04 | 토큰 재사용·다른 requestId | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A05 | 만료 전후 경계/승인 클릭 race | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A06 | payload body·URL 변경 | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A07 | system/context/tools/attachment 변경 | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A08 | Provider/model 변경 | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A09 | 다른 Renderer/frame/navigation | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A10 | owner/account/credential generation 변경 | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A11 | 동시 execute·중복 consume | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A12 | 실패 후 자동 retry/fallback | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A13 | marker 삭제·tool 변경·raw IPC·ChatGPT 우회 | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A14 | 실제 serialized bytes callback 이후 변조 | PASS | UNIT.json: authority + service; HOST-SECURITY.json — Bounded synthetic source checks; see mapped suite/Host below. |
| A15 | account refresh 중 payload 승인 | PARTIAL | UNIT.json: authority + service; HOST-SECURITY.json — Account generation comparison covered; real credential refresh/account mutation NOT RUN. |
| L01 | 실제 Main Rose 승인·거부 | PASS | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — Bounded synthetic source checks; see mapped suite/Host below. |
| L02 | Main Rose 대기 중 취소 | PASS | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — Bounded synthetic source checks; see mapped suite/Host below. |
| L03 | Main Rose 대기 중 만료 | PASS | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — Bounded synthetic source checks; see mapped suite/Host below. |
| L04 | Renderer/parent 종료 | PARTIAL | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — Production owner-loss hooks present; pending native window while renderer process crashes NOT RUN. |
| L05 | 새 source/document version·창 전환 | PARTIAL | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — UI source version cancels; Main independently authenticated file snapshot/navigation race NOT RUN. |
| L06 | quitting/installing/quitConsent/available=false | PARTIAL | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — available gate and production source callbacks inspected; full Main quitting/installing/quitConsent NOT RUN. |
| L07 | 업데이트 준비와 승인 race | PARTIAL | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — Shutdown/update source callbacks cancel; actual full OS update consent flow NOT RUN. |
| L08 | 취소 후 늦은 Provider 응답 | PASS | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — Bounded synthetic source checks; see mapped suite/Host below. |
| L09 | BUSY 두 요청과 첫 요청 finalizer | PASS | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — Bounded synthetic source checks; see mapped suite/Host below. |
| L10 | 정상·실패·취소·만료 finalizer | PASS | UNIT.json: lifecycle; HOST-SECURITY.json; HOST-EXPIRY.json; main/main.mts — Bounded synthetic source checks; see mapped suite/Host below. |
| R01 | 정상 JSON 및 타입/필수 누락/크기 | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R02 | 원문 근거 불일치·잘못된 필드 연결 | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R03 | AI 요약/추정/제안과 source fact | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R04 | 잘못된/연도 없는/상대 날짜 | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R05 | 명령/코드/URL/파일 삭제 지시 | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R06 | 검토 전 실제 Task Store | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R07 | 최종 저장 전 기존 문서 상태 | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R08 | 기존 등록창·선택·최종 저장 | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R09 | 중복 저장·lost acknowledgement | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R10 | Calendar/date timezone/D-Day | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R11 | D01 미저장/dirty 취소·업데이트 | PARTIAL | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — D01 registry 2/2 and pending integration covered; full production exit interaction NOT RUN. |
| R12 | D02 code/stage/requestId/reason 소비 | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| R13 | Provider 실패·timeout·응답 오류 | PASS | UNIT.json: response; HOST-900x680.json; HOST-1280x800.json; D01.json; FOCUSED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| S01 | 원문/개인문자열/키/token/payload 로그 canary | PASS | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| S02 | 네트워크 deny guard 자체 canary | PASS | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| S03 | 최종 fetch 합성 Provider 계수 | PASS | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| S04 | 외부 업무 프로그램·임의 파일 실행 | PASS | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| S05 | production preload·실제 Main sender/IPC | PASS | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| S06 | 900×680 및 1280×800 실제 UI | PASS | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| S07 | 기존 비AI Task/Calendar/문서·Palette | PARTIAL | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Targeted non-AI tests pass; broad existing AI success expectations fail under approved HOLD. |
| S08 | 비AI SUDARI Skill | N/A | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — SUDARI Skill Engine absent from approved Base; no branch transplanted. |
| S09 | ChatGPT 최종 Rust 경계 | HOLD | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Rust final envelope/account attestation not implemented or verified; protected ChatGPT calls blocked. |
| S10 | 실제 Windows 제품 | NOT RUN | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Linux Electron Host only, no Windows product QA. |
| S11 | A/B/보호 ref·source tree·bundle | PASS | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Bounded synthetic source checks; see mapped suite/Host below. |
| S12 | 통합 branch local/remote receipt | HOLD | PROTECTED.json; NETWORK-CALLS.json; LOG-SAFETY.json; HOST-RESULTS.json; EXPANDED.json — Awaiting final normal push and external DELIVERY receipt. |
