# SUDARI-SKILL-06A 통합 인계

범위: feature/sudari-ai-operation-bridge / Base e3d191d03ae243faa79ea310e0bcb75d5f13d863 / 제품 ddf224d16da02d3104ef24d02fa8a9fefe95bdc3. 전체 beta.19 통합·출시 승인 아님.

## 필수 보존 계약

- Main의 기존 AiService instance를 그대로 SkillOperationRouter에 주입한다. 별도 AiSafetyAuthority/Provider/인증을 생성하지 않는다.
- `assist.text`: Skill Gate 이후에도 기존 openLowWriter({kind:'text'})만 사용. parent prompt/source/clipboard/file/context를 옵션에 추가하지 않는다. actual Main-created child owner/frame/generation/kind가 LOW의 근거이며 skill 이름은 근거가 아니다.
- `common.official-summary-v1`: 기존 prepareSafe/approveSafe/executeSafe/cancelSafe. 기존 public vocab/date/input/payload 검증·Main 승인·120초·일회성 소비를 유지한다. 심화 공문 업무 후보화는 미포함.
- p0:skills:*는 기존 고정 Gate API, p0:skill-operations:*는 open/prepare/approve/execute/cancel만. production Main/Palette preload에 동일 frozen named methods. generic invoke/토큰 발급/AI Key/HTTP 인터페이스 추가 금지.
- Slot state/history는 기존 SettingsStore skills.json. old 3/8-ID 설정의 명시 flags/history 보존, 고정 9-ID 확장. 기존 false HOLD/user-disabled 값을 임의로 true로 바꾸지 않는다.
- Task/Calendar Store는 현재 Base를 유지한다. LocalTaskComposer에 beforeSave/onSaved(taskId)/onSaveError를 의미 단위로 반영한다. AI 결과 자체로 저장하지 않는다.
- Sudari PNG 9종과 CSS/배치/rules 원본 보존. 메뉴/설정 slot/검토 영역 외 전면 재설계 없음.

## 충돌 목록

| 파일 | 의미상 검토 |
|---|---|
| electron-p0/main/main.mts | 단일 engine/router composition, 기존 authorizeCalendarSender, availability, quit stop/flush |
| electron-p0/preload/preload.cts 및 palette-preload.cts | 기존 최소 권한 그대로, fixed Skill/Operation bridge만 additive |
| electron-p0/main/low-writer.ts | Main-only cancellation handle callback 추가. input whitelist/context/capability/authority 변경 없음 |
| electron-p0/renderer/official-document/SafeOfficialSummary.tsx | 선택 bridge와 그 UI 문구만 추가. 기본 기존 경로 유지 |
| electron-p0/renderer/local-tasks/LocalTaskComposer.tsx | 기존 D01/저장·취소·revision 보호를 유지하고 callback만 결합 |
| electron-p0/renderer/SurfaceSettings.tsx 및 palette/sudari/Sudari.tsx | 기존 메뉴/캐릭터/설정 보존, 이미 있는 다른 branch 변경을 덮지 않기 |
| main/skills 및 renderer/skills/skill-protocol | 기존 f0a084b 계열과 같은 경로. 새 engine로 병렬 설치하지 않기 |

## C01 후속 검수

최신 C01을 이번 Base에 가져오지 않았다. WorkExitCoordinator/UpdateWorkGuard/RendererExitGuard 최신 계약과 비교해 다음을 결합한다.

1. 새 실행 availability를 실제 종료/업데이트 준비 상태와 연결한다. dirty 승인 중 새 AI 실행 금지.
2. Main/Palette의 실제 owner/frame/URL allowlist만 허용한다. 모든 BrowserWindow를 무조건 trusted로 등록하지 않는다.
3. 기존 LOW child dirty 확인을 앱/업데이트 종료 승인에 포함한다. cancel 거부 시 child 입력과 active run 유지.
4. writer가 닫히면 context revoke·Provider abort·late discard·history 정리. engine metadata 실패로 다른 업무 flush를 중단하지 않기.
5. detached Palette/hidden Main, 다른 실제 업무 window의 dirty/저장 중 상태, 앱 종료 및 업데이트 취소·승인 조합을 Windows 또는 승인된 full Host에서 실행한다.

현재 검수는 product factories/production Palette 및 LOW preload를 사용한 Linux Host이며 전체 production main.mts 부팅/Windows 제품을 대신하지 않는다. 같은 parent의 별도 업무 영역 dirty 보존을 다른 운영 window 전체 종료 PASS로 확대하지 않는다.

## 검수 근거와 남은 사항

- 집중 140/140 PASS. 관련 현재 회귀 70/72 PASS, 2건 e3d191d archive에서 동일 재현. 기대값 변경 없음.
- 실제 Host 3/3 PASS. 두 parent viewport 900×680 / 1280×800. LOW 작성 네 문안, bounded 승인/거부/만료, context/권한/중복/취소/dirty/늦은 응답, 비AI 조회/일정/로컬 검토/기존 사용자 저장.
- AI phase 자동 저장0. 이후 사용자가 기존 Task 저장을 누른 시점의 별도 write1. 실행 이력은 metadata만.
- 실제 AI API0/외부 프로그램0. 합성 계정과 fetch만 사용. 실제 품질/비용/운영 인증/Windows는 NOT RUN.
- 라벨 없는 가상 복약 문장 MISS 및 기호 문장 FALSE_POSITIVE 유지. 개인정보 탐지 개선으로 오인하지 않기.
- HOLD: 공문 심화 후보화, Purchase 원본/참조 이미지, 생활기록부 외부 AI, ChatGPT Rust, 이음오피스. 일반 가정통신문 발송·결재·문서 자동 저장 없음.

독립 branch만 일반 push한다. 통합 담당자가 후속 승인 범위를 정한 뒤 필요한 의미 단위만 반영한다. 보호 branch reset/덮어쓰기/기계적 merge/force push는 하지 않는다.
