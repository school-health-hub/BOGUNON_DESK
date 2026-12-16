# DESK22-G3 선택 이식 실행 패키지

판정 PARTIAL. C6 제품 `c63aa6545dfe8f63fe76f77d2215f2be75c49bad`, QA `91e3b34c3ce480025f6191b7c8d553dce80510c4`. 원격에 공식 beta.25 태그나 승인된 통합 SHA가 확인되지 않았다. G3의 신규 Windows 제품 실행과 회귀는 NOT RUN. C6 Run 49795715783의 77 기존 실패, 5 pending, 0 신규를 인수 검증의 참조치로 보존한다.

## 실행 절차

beta.24 임시 index 재현본을 C6 제품 트리와 비교했다. C3 대응 테스트·잠금파일, C5 단위 테스트, NSIS staging 추출 보정을 포함한 최종 목록은 명시적으로 제외한 QA·보고서 경로 이외 차이가 0이다. 적용 성공 판정은 이 재현 결과를 포함한다.

1. 승인 SHA를 확인한 뒤 `bash scripts/desk22/g3-port-preflight.sh FULL_SHA`를 실행한다. 임시 Git index에 B/B1/B2 → C1 → C2/C3 → C4 → C5 → C6 순으로 제품 및 대응 테스트 차이를 3-way 재현한다. 기존 index, 브랜치와 worktree는 보존된다. 보고서, workflow, E2E와 Windows QA 스크립트는 [G2 커밋 원장](DESK22-G2-COMMIT-LEDGER.md)에서 별도 선택한다.
2. 이번 정적 재현에서 beta.24, dialog-electron `99d2d924`, newsletter-consent `76f22a06`, sudari-menu `6eae715d`는 적용됐다. dialog-ux `d957ddee`는 최초 B 커밋의 `.gitignore` 충돌로 중단됐다. ignore에서 생성된 엔진 자산 보호 규칙과 dialog 후보 규칙을 모두 보존한 뒤 재실행한다. 개별 후보의 결과이며 병합 후보 전체의 충돌 여부는 승인 SHA에서 판정한다.
3. 승인 SHA에서 Main 등록/채널, preload의 좁은 namespace, renderer bridge, dialog owner와 종료를 함께 검토한다. dialog-electron의 겹치는 Main/preload/bridge는 텍스트 적용이 가능해도 sender, 창 소유권, 취소 및 focus 반환을 실행 확인해야 한다. Newsletter consent는 AI 승인과 로컬 HWPX 생성의 책임 경계를 확인한다. Sudari 메뉴는 진입과 기존 AI 동의 후 검토, 로컬 저장 handoff를 함께 실행한다.
4. 고정 Windows runner·Node·Electron·잠금파일·합성 원고를 사용한다. 기준/후보 타입 검사와 production build 이후 C1의 flag off·unavailable, 의존성 무결성, Main/preload/IPC sender/frame를 확인한다. 공문 읽기·생성·사본 편집과 일반 작성·보건소식지·수다리 create-only, 교차 job/grant 거부, 60초 단회 grant, 사용자 취소, SHA 보존, no-clobber를 순차 검증한다.
5. Windows 전체 비교는 원본 JSON을 보존하고 파일 경로와 테스트 identity로 기존 FAIL, Pending, 신규, 해결을 분리한다. 초기화·준비 실패는 환경 판정으로 남긴다. 기존 77 FAIL·5 Pending은 참조치이며 실제 신규 판정을 기준 SHA에서 재계산한다.
6. 단계를 통과할 때 SHA, QA SHA, 로그 및 Artifact digest를 기록한다. 실패하면 제품 flag 기본 off를 유지하고 다음 단계 적용을 중단한다. 새 격리 후보를 직전 통과 SHA에서 만들거나 공유 후보에는 해당 단계를 역순 revert한다. 실제 통합 브랜치 변경은 승인 후 별도 작업으로 진행한다.

### 실제 비교 위치 및 검증 순서

| 승인 후보 경계 | beta.24 기준 변경 위치 | 통합 시 검사 |
|---|---|---|
| dialog-electron | main.mts 665·672, preload.cts 171, bridge.d.ts 4행 부근 | Main 관리자 채널과 C1 document adapter 등록 수, preload namespace 충돌 및 같은 owner에서 dialog 취소·focus 반환 |
| newsletter-consent | ai-service.ts 94·143행 부근 | 외부 송신 승인 없이 AI 요청 0, 로컬 HWPX만 실행할 때 동일 조건에서 네트워크 호출 0, 폐기된 후보 재사용 거부 |
| Sudari 메뉴 | palette/sudari/Sudari.tsx·placement.ts·sudari.css 및 skills/SkillPanel.tsx | 메뉴 진입과 포커스 복귀, 별도 writer의 create-only 권한, 취소 후 원고 보존 |
| dialog-ux | .gitignore 충돌과 모달 CSS·의존성 | 기존 안전 기본 버튼, Escape, 설명 스크롤 포커스와 창 복귀, staging 리소스 비추적 |

고정 Windows에서 먼저 `npm ci`, manifest digest 검증 및 Main/Test/Renderer `tsc --noEmit`, `npm run electron:p0:build:internal`을 실행한다. 다음으로 C6 workflow의 66개 focused 명령과 ODT contract를 실행한 뒤 `official-document-c2.e2e.ts`, `official-document-c3.e2e.ts`, `general-writer-c4.e2e.ts`, `newsletter-c5.e2e.ts`, `sudari-c6.e2e.ts` 순으로 실제 UI를 검증한다. `windows-c1-comparison.ps1`을 승인된 비교 기준 SHA에 맞춰 검토하고 양쪽 원본 JSON을 보존한다. R4 controller 수정은 이 C6 재현 목록 외 별도 제품 후보이므로 승인 시 독립 patch로 검증한다.
