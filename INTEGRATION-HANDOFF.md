# SUDARI-UX-02 통합 인계

판정: **PARTIAL — 독립 구현/합성 Linux Electron 검수 완료, Native/실제 AI/통합 HOLD**

- Base: fa48787c59628cdc9383c8002dbe614e435b3523
- 제품 Source: 1c1216e230f2e7a756c6604db452cc0ceb3c4c60
- Branch: feature/sudari-practical-assistant
- QA/report commit은 본 파일을 포함하는 후속 커밋이다. 최종 SHA는 최종 인계 응답/해당 GitHub commit에서 확인한다.

## 통합 대상

기존 LOW context에 최초 직접 입력하는 실무형 비서, 고정 Skill Gate launcher, 컴팩트 Rose UI·입력/결과 lifecycle·on-demand 기존 알림 projection·기존 AI 설정 바로가기. 신규 AI 권한이나 prompt 전달 bridge는 없다. 메타 실행 이력은 창 준비 결과이며 대화 내용 저장소가 아니다.

## 검증

TypeScript PASS, 관련 집중173/173, 최종 신규21/21(중복 포함), C01 4/4, Electron9/9 및 최종 영향2/2·캡처1/1 재검증. 실제 AI/외부 업무 프로그램/알림 AI/자동 업무 저장0. 원문/clipboard 자동 주입 차단, frame·navigation allowlist·중복·취소/late-response·generation mismatch·dirty veto 검증. 합성 Provider이며 Windows Native는 NOT RUN.

## 충돌 주의

main.mts, low-writer.ts, desktop-surface-controller.ts, production/preload·protocol, P0App/SurfaceSettings, Sudari.tsx/rules.ts, scripts/electron-p0/build.mjs. 새 projection CJS는 build 단계에서 만들며 builder main/** 포함을 유지한다. main startup에서 Renderer rules JS 직접 import로 되돌리지 않는다. launcher 완료를 실제 AI 완료로 해석하지 않는다.

## 보호 계약

AiSafetyAuthority/AI services/Skill Engine/Gate/Task·Event Store/C01 core/PNG9/패키징·업데이트·서명 설정은 Source 바이트 보존. parent는 입력을 넣지 못한다. LOW/MEDIUM 기존 분류/민감자료 차단 유지. 인증 generation 변경 시 자동 재바인딩 금지. 해당 초안 자동 이전은 HOLD. 원래 기능과 보조 메뉴를 삭제하지 않는다.

## 후속 Windows 검수

기존 RC/보호 ref를 유지하며 별도 승인 환경에서만 검수한다. 100~200% DPI·taskbar/Dock·다중 모니터·패널 anchor·Rose native caption/drag/키보드·닫기·비서/다른 업무창 동시 dirty·종료/업데이트 보호를 확인한다. Cloud page zoom 결과를 Windows DPI PASS로 간주하지 않는다. 실제 API/운영 자료·계정/모바일/외부 도구/신규 패키징/Release/통합은 미승인이다.

보고서: SUDARI-UX-02-REPORT.md. 전체 변경 목록: docs/qa/sudari-ux-02/CHANGED-FILES.txt. 실제 화면: gallery.html. 증거 ZIP은 gallery 상대 폴더를 유지한다.
