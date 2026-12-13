# 단계별 구현·검수 및 원격 보존 계획

> AI-SAFETY-02A 설계 제출본 · 2026-12-13 UTC · 제안 계약이며 제품 구현 완료를 뜻하지 않습니다. 02B/02C HOLD.

## 현재 경계

02A는 문서와 읽기 전용 근거만 제출한다. 02B/02C, 브랜치 생성, 구현 push는 HOLD다. 실제 Provider 호출과 학교 자료는 후속 합성 검수에서도 금지다.

## 승인 후 작업 순서

1. 승인 Base/branch/공문 legacy 영향 및 shared Renderer 격리 범위를 확정한다. 단일 담당 Cloud worktree와 보호 ref를 기록한다.
2. Storage Guardian, RAM/disk/캐시·증거 경로·기존 bundle 확인. 기존 QA Host/의존성을 재사용하고 삭제·재설치하지 않는다.
3. Base에서 별도 branch/worktree를 승인 후 생성한다. A/B Source attribution을 기록하고 기계적 merge/cherry-pick 없이 함수별 채택 diff를 만든다.
4. B privacy/parser/response 순수 계약을 검토하고 단일 Main authority를 구현한다. 중복 CommonAiSafety/AiSafetyRequests Map은 운영하지 않는다.
5. OpenAI/Gemini final envelope adapter, 단일 소비, Main Rose/AbortSignal/available, D02 reason을 연결한다.
6. legacy routing 우회 차단을 선행 gate로 구현한다. 공유 권한 분리가 범위 초과하면 이 단계 HOLD하고 보호 완료 판정 금지.
7. 로컬 summary/OCR 후보에서 Main projection 검증, 전송 preview, 기존 result review/Task/문서 편집을 연결한다. 원문 자동 전송 없음.
8. Main → Renderer → test TypeScript 순서로 검사한다. 이어 순수 계약 → focused → 필요한 회귀를 순차 수행한다. 실패는 Base에서 동일 재현하고 기대값 변경 금지.
9. 최소 Electron Host 빌드만 수행한다. production preload/IPC/Main/service 실제 경계에서 합성 Provider를 주입하고 실제 네트워크 guard를 먼저 시험한다.
10. 실제 Main Rose 승인/거부/취소/만료와 900×680, 1280×800을 검수한다. 모듈/서비스 stub과 실제 native 창 검수를 구분한다. gallery 및 실패/NOT RUN도 보존한다.
11. 민감정보 로그 canary/cleanup/zero automatic save를 확인한다. 제품 Source commit과 QA/report commit을 구분한다.
12. 승인 신규 branch에만 일반 push. 원격 재조회, local/remote 일치, clean 및 보호 refs 확인. receipt로 최종 SHA를 기록하고 bundle을 유지한다.

## Gate와 산출물

정책/authority unit → Main/production preload → service wire boundary → real Rose lifecycle → review/store → regression/Host의 각 gate에 독립 PASS가 필요하다. 어느 필수 gate든 미검증이면 해당 적용 범위를 HOLD한다. 기존 PASS 숫자를 복사하지 않는다. ChatGPT는 최종 helper 결합 설계/승인이 별도 gate다.

예상 회귀 위험은 service busy/cancel 정리, 두 IPC schema 소비, shared Renderer 권한 분리, dirty aggregation, native child window abort, latest C01 종료 lease 및 기존 Task 중복 등록이다. packaging/OAuth/version/assets/update key는 변경 금지다. 전체 빌드/Windows packaging/운영 Release는 수행하지 않는다.

02B/02C 후속 증거는 사용자가 요구한 REPORT/DELIVERY/source/hash/changed files/adoption/call paths/policy/acceptance/typecheck/unit/focused/base/Host/native Rose/network/log/gallery/protected refs/resources/ZIP를 포함한다. 실제 Windows·운영 계정·실제 API 품질은 NOT RUN으로 남긴다.
