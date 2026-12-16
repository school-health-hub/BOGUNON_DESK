# DESK22-G2 선택 이식 실행 인계

판정 PARTIAL. GitHub ref 재조회에서 beta.25 공식 태그나 승인 단일 SHA는 확인되지 않았다. 설계방 승인 기록은 이 작업공간에서 독립 확인할 수 없으므로 통합 기준 SHA 입력은 보류한다. 제품 C6 c63aa6545dfe8f63fe76f77d2215f2be75c49bad, QA 91e3b34c3ce480025f6191b7c8d553dce80510c4. Windows 신규 실행은 NOT RUN. 기존 Run 49795715783과 Artifact 16999860979 (sha256:76988f31aefd85e2ec3a97b73bea93c7f871f1cc59db832b4b81f0169e091c1b)는 focused 66개, Windows UI 5개, 기존 실패 77개, pending 5개, 신규 회귀 0개를 기록했다.

## 적용 순서와 경계

아래 파일 목록은 각 커밋 부모 대비 diff다. B2까지는 B 구현과 B1 hardening에 의존하며 66c6850 자체는 Windows 테스트 fixture 변경이다. C2에는 최초 연결과 충돌 처리, C3에는 구조화 검토와 실제 엔진 표 보정, C5에는 최초 생성과 완료 후 focus 복귀가 모두 필요하다. 제품·테스트가 섞인 커밋은 파일과 hunk를 검토하고 제품+대응 테스트를 별개 커밋으로 남긴다. 기존 workflows, e2e 전용 후속, 결과 보고서는 독립 QA 브랜치에 보존한다. 이전 각 QA SHA는 G1 인계 표를 참조한다.

교집합 위험은 beta25-dialog-electron 99d2d924의 Main 등록, preload 채널, renderer bridge다. sender 검증과 dialog 소유자를 유지하며 중복 채널을 검사한다. dialog-ux d957ddee는 package 파일과 공통 dialog 동작을 확인한다. newsletter-consent 76f22a06은 AI 승인 흐름, sudari-menu 6eae715d는 launcher 접근·복귀 동작의 의미 충돌을 확인한다. manifest와 packaged 차단 설정을 승인 SHA의 빌드 설정과 대조한다.

Main 공통 flag는 packaged에서 비활성이고 명시적 격리 QA opt-in이 필요하다. 초기화는 지연되며 엔진 미사용·누락·변조가 기존 ODT, 일반 작성, 소식지 PNG/PDF 및 수다리 AI 동의 흐름을 막지 않는지 확인한다. 공문은 읽기·생성·사본 편집 권한, 일반 작성·소식지·수다리는 create-only 권한이다. sender/frame/consumer/operation, 단회 60초 grant, owner 전용 상태·취소, no-clobber를 구분해 확인한다.

## Windows 통합 전후 비교와 롤백

1. 승인 SHA 자체를 Windows에서 Main/Test/Renderer 타입 검사, production build, 원본 전체 회귀 JSON으로 기록한다. 런타임·패키지 잠금·OS·시간 제한·합성 fixture를 고정한다.
2. 별도 통합 후보에서 B2/C1 경계를 적용하고 flag off/unavailable, sender·preload·IPC, grant 교차 접근, 손상 manifest, 원본 SHA·no-clobber와 process cleanup을 확인한다.
3. C2/C3 공문과 ODT → C4 일반 작성 → C5 HWPX와 PNG/PDF → C6 수다리 실 UI를 순차 확인한다. 각 단계에 취소·focus 복귀·AI 동의 회귀를 연결한다.
4. 동일 Windows 조건에서 focused 66과 전체 회귀를 다시 실행하고 파일·테스트 identity별로 기존/신규/해결/pending을 분류한다. R3와 S2 위험을 별도 gate에 반영한다.
5. 단계별 커밋·Workflow run·artifact를 보존한다. 실패하면 직전 통과 SHA에서 새 격리 후보를 만들거나 공유 브랜치에 역순 revert를 적용한다. flag는 off 상태로 유지한다. 기존 이력을 재작성하거나 main에 통합하지 않는다.

## 제품 및 관련 테스트 변경 경로

```text
commit bc0ebc3faa229e5ece7d5d084579ccbae4eaa56a feat(electron): add isolated document processing service

M	.gitignore
A	electron-p0/document-engine-protocol.ts
A	electron-p0/main/document-engine/contracts.ts
A	electron-p0/main/document-engine/document-engine.test.ts
A	electron-p0/main/document-engine/ipc.ts
A	electron-p0/main/document-engine/manifest.ts
A	electron-p0/main/document-engine/path-policy.ts
A	electron-p0/main/document-engine/process.ts
A	electron-p0/main/document-engine/service.ts
A	electron-p0/main/document-engine/zip-policy.ts
A	electron-p0/resources/document-engine/manifest.json
A	electron-p0/resources/document-engine/package-contract.json
A	scripts/desk22/stage-document-engine.mjs
A	scripts/desk22/stage-document-engine.ps1
commit d07b123b02d2248ca6586160b1cb293969426bfb fix(document-engine): harden ownership integrity and staging

M	electron-p0/document-engine-protocol.ts
M	electron-p0/main/document-engine/document-engine.test.ts
M	electron-p0/main/document-engine/ipc.ts
M	electron-p0/main/document-engine/manifest.ts
M	electron-p0/main/document-engine/path-policy.ts
M	electron-p0/main/document-engine/process.ts
M	electron-p0/main/document-engine/service.ts
A	electron-p0/main/document-engine/staging.test.ts
A	electron-p0/main/document-engine/windows-runtime-harness.ts
M	electron-p0/resources/document-engine/manifest.json
M	scripts/desk22/stage-document-engine.mjs
M	scripts/desk22/stage-document-engine.ps1
M	scripts/desk22/windows-document-engine-qa.ps1
commit 66c685086f74a0587381ed43c60a66ca835d6006 test(document-engine): use physical fixture root on Windows

M	electron-p0/main/document-engine/document-engine.test.ts
commit 2e063dfdc70c884b81b1e626b31cccf4278f9e4f feat(document-engine): add gated product adapter

A	electron-p0/main/document-engine/feature-config.ts
A	electron-p0/main/document-engine/grant-store.ts
A	electron-p0/main/document-engine/product-adapter.test.ts
A	electron-p0/main/document-engine/product-adapter.ts
A	electron-p0/main/document-engine/product-ipc.ts
M	electron-p0/main/main.mts
M	electron-p0/preload/preload.cts
A	electron-p0/product-document-protocol.ts
M	electron-p0/renderer/bridge.d.ts
commit d3c3c1ff8fb79317a54f4fb252824c3aeacbb381 feat(official-document): connect guarded HWPX workflow

A	electron-p0/tests/official-document-hwpx-ui.test.tsx
A	electron-p0/tests/official-document-hwpx.test.ts
M	src/official-document/OfficialDocumentWorkspace.tsx
A	src/official-document/officialDocumentHwpx.ts
commit 9baaca56da0f5b0653371aab2fa4f22dbd368b03 fix(document-engine): report output collisions safely

M	electron-p0/main/document-engine/product-ipc.ts
commit c752827a7da3de67c083722e6ae62d6185b7e401 feat(official-document): add accessible structured review

M	electron-p0/main/document-engine/process.ts
A	src/official-document/OfficialDocumentReview.tsx
M	src/official-document/OfficialDocumentWorkspace.tsx
A	src/official-document/documentReview.ts
M	src/official-document/official-document.css
commit 35031957b9a45c49ae04181667616b2e0d8a2215 fix(official-document): reflect actual engine table output

M	src/official-document/OfficialDocumentReview.tsx
M	src/official-document/documentReview.ts
commit 2253e095e90fc2006d7fe0fa8ed4be242b8b985b feat(document-engine): add general writer HWPX export

M	electron-p0/e2e/document-engine-c1.e2e.ts
M	electron-p0/main/document-engine/grant-store.ts
M	electron-p0/main/document-engine/product-adapter.test.ts
M	electron-p0/main/document-engine/product-adapter.ts
M	electron-p0/main/low-writer.ts
M	electron-p0/main/main.mts
M	electron-p0/preload/low-writer-preload.cts
M	electron-p0/product-document-protocol.ts
A	electron-p0/tests/general-writer-hwpx.test.ts
M	electron-p0/tests/official-document-hwpx-ui.test.tsx
M	electron-p0/tests/official-document-hwpx.test.ts
M	src/official-document/officialDocumentHwpx.ts
commit 48000bc98094d3cbab91ddb82f648693c0860237 feat(document-engine): add newsletter HWPX manuscript export

M	electron-p0/main/document-engine/product-adapter.ts
M	electron-p0/main/main.mts
M	electron-p0/preload/low-writer-preload.cts
M	electron-p0/product-document-protocol.ts
M	electron-p0/renderer/adapters/NewsletterOutputControls.tsx
A	src/newsletter/newsletterHwpx.ts
M	src/official-document/officialDocumentHwpx.ts
commit 3c2ff2753d3b59de7784c4b39d32511fe0ead83f fix(newsletter): restore focus after HWPX completion

M	electron-p0/renderer/adapters/NewsletterOutputControls.tsx
commit c63aa6545dfe8f63fe76f77d2215f2be75c49bad feat(document-engine): connect Sudari reviewed HWPX export

M	electron-p0/main/document-engine/product-adapter.ts
M	electron-p0/main/document-engine/product-ipc.ts
M	electron-p0/main/low-writer.ts
M	electron-p0/main/main.mts
M	electron-p0/main/sudari-assistant-html.ts
A	electron-p0/preload/sudari-writer-preload.cts
```
