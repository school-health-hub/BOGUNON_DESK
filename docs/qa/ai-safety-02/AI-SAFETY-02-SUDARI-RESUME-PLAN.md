# SUDARI 후속 연결 계획

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

현재 4종 HOLD는 유지한다. Base에 없는 Registry/Skill Engine을 이번 설계·검수용으로 이식하지 않는다. 원본 `feature/sudari-ai-skills`와 `SUDARI-SKILL-05A-B.md`는 읽기 전용 참고다.

| 스킬 | 공통 operation 연결 제안 | 개별 재개 조건 |
| --- | --- | --- |
| sudari.official-summary | common.official-summary-v1 제한 정책 | authority/legacy/Provider/Host 검증 후 별도 승인; 일반 공문 전체 지원 표시 금지 |
| sudari.official-tasks | 검증된 요약 항목의 기존 업무 검토 연결, 독립 tasks 정책은 후속 | 근거·날짜·사용자 선택·중복 저장 검수, 자동 등록 0 |
| sudari.official-draft | 향후 official draft operation | 자유 입력 전송 정책·문서 검토·ODT 계약 별도 승인 |
| sudari.family-letter | 향후 family letter operation | 대상/목적/건강 문맥 정책 및 기존 엔진 지원 확인·별도 승인 |

연결 순서는 공통 authority 확정 → 요약 한 스킬 개별 검증 → 업무 등록 도움 → 기안 → 가정통신문이다. 요약 승인으로 나머지 스킬을 일괄 활성화하지 않는다.

Skill Permission Gate는 enable/권한/등록·실행 허용을 판단한다. 통과해도 공통 Main authority에서 전송 후보 검사·실제 preview·Main 승인·최종 경계 검증을 모두 거쳐야 한다. Skill manifest는 AI 필요/지원 상태를 표시하되 승인 token을 만들지 않는다. 스킬 실행 ID와 공통 requestId는 content-free correlation만 연결한다.

수다리는 기존 Provider/AiVault/공통 정책/UI 경로를 호출하고 별도 AI 네트워크·인증·마스킹·승인 authority를 만들지 않는다. 알림/출근/앱 시작/설정 이벤트 AI 호출 0을 유지한다. Skill 기록에는 원문/응답/학생정보/민감 제목/파일 경로/token을 남기지 않는다. 비AI 오늘 업무·로컬 등록·기존 알림·캐릭터·Palette는 유지한다. 실제 연결/HOLD 해제는 이번 단계 수행하지 않는다.
