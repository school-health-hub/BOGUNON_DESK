# Source / 선별 반영 checkpoint

2026-12-13 KST. 승인 e3d191d 고정. 기존 A checkout feature/common-ai-safety 9a502753 clean 보존. 별도 /workspace/worktrees/sudari-ai-operation-bridge, feature/sudari-ai-operation-bridge 생성 및 chat 연결.

- d276add 제품 Source → e3d191d QA HEAD ancestry 확인; 차이는 QA/report뿐.
- Skill Engine 83d4637 및 AI Skills f0a084b와 공통 조상은 76d0b94. 이번 Base에는 main/skills와 skill-protocol이 없음.
- f0a084b에서 고정 Registry/Engine/Gate/metadata history, today adapter, DocumentReview/SkillPanel와 관련 검수를 파일 단위 선별. 전체 branch merge/cherry-pick 없음.
- 기존 Base의 Common AI Safety, LOW context, D01/D02를 보존. 기존 Sudari PNG/CSS/위치/알림은 그대로. 메뉴와 설정에만 기존 스킬 UI 연결을 선별.
- LocalTaskComposer는 필요한 beforeSave/onSaved(taskId)/onSaveError callback만 추가. Task/Calendar store는 복제·변경하지 않음.
- Operation bridge: LOW 3개 업무는 assist.text의 기존 openLowWriter({kind:'text'})만 호출. parent prompt/file/context 인자를 받지 않음. bounded는 common.official-summary-v1 기존 SafeOfficialSummary에 Gate-검증 adapter만 전달. Skill Gate와 공통 전송 승인은 독립.
- 직접 충돌: Base에 없는 신규 skills 파일은 없음. 의미상 충돌: Main IPC/종료, Preload named bridges, composer callback, Sudari menu, settings. 최신 안정화/C01 전체 이식 없음.
- Cloud Linux disk 약29GiB free, RAM 약16GiB available. worktree별 build/artifacts/profile 출력 사용, shared 기존 node_modules/Electron 재사용. Windows 작업 없음.
- 출처의 실제 최종 DELIVERY/ZIP은 저장소의 DELIVERY-POINTER가 다른 방 /workspace 경로를 가리켜 이 Cloud에는 없음. commit에 보존된 REPORT/SUMMARY/Host 자료를 읽고 새 Source에서 별도 검수. 과거 PASS 승계 없음.
