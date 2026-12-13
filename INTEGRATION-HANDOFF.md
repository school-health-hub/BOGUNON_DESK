# SUDARI UX 01B/C 통합 인계

승인 Base `bf6516c1fc46feebec199ad10c840b19d95c6f42` → 제품 Source `71efc5e229ea480e78ba2799b27af1b272fe2416`. 신규 `feature/sudari-compact-assistant`에서만 구현했다. 최종 QA/report HEAD는 이 파일을 포함한 GitHub commit 및 전달 메시지에서 확인한다.

B안360×456,4그룹,로컬 업무 찾기(방식1),전체 목록/이력/설정 분리. Registry·Gate·Router·Authority·Preload·Provider·Store·9PNG는 보호했다. LOW prompt 자동 전달 없음. 사용자 직접 작성·검토·최종 저장 유지.

## 통합 전 확인

1. 제품2커밋과QA commit을 구분하여 의미 단위 검토. 기계적 전체 브랜치 merge는 별도 통합 승인 범위에서만.
2. 직접 충돌: Sudari.tsx / sudari.css / placement.ts / SkillPanel.tsx. 기본4그룹·입력 메모리·historyOnly를 최신 화면 계약과 조정.
3. C01: WorkExitCoordinator·UpdateWorkGuard·RendererExitGuard, 다른 창 dirty·저장 중·업데이트 준비·writer 취소·늦은 결과를 실제 통합Source에서 검증. 최신 C01 전체를 이번 branch에 이식하지 않았음.
4. 기존 Task 회귀3건은 Base 재현. 두 UI 단일selector와 완료label 계약의 현행 의도를 안정화 담당과 확인. 기대값 무조건 수정 금지.
5. Windows DPI·다중 monitor·실제 taskbar·운영 업데이트 종료 NOT RUN. Linux Electron 페이지zoom과 혼동 금지.
6. 실제 Provider·계정·AI 품질·비용 NOT RUN. 실제 학생자료 사용 금지·외부AI 활성화 범위 별도 유지.
7. 미래 스킬은 전체 목록에 추가하고 기본4버튼/360px 크기를 늘리지 않음. 256px미만·유효높이280px미만 fallback 추가 검토.

검수: 신규34/집중73 PASS, 확장191/194(3 Base 재현), 실제 Host 기존3 + 최종compact/배치3 PASS. 자세한 시점/동일성은 보고서 참조. 출시·통합·외부도구·HOLD 스킬 활성화는 승인하지 않음.
