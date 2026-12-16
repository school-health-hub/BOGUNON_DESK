# DESK22-G1 통합 준비 인계

판정은 PARTIAL이다. 원격 main은 `9b557fb10bef32ff986dddcba3abf8fad01d2d06`이고 공개 태그 v2.0.0-beta.24는 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`이다. beta.25 단일 승인 SHA는 확인되지 않았다.

| 단계 | 제품 checkpoint | QA checkpoint |
|---|---|---|
| B2 | 66c685086f74a0587381ed43c60a66ca835d6006 | 91ae48fdb2e88ca13cc18e0cc59d00946220a79e |
| C1 | 2e063dfdc70c884b81b1e626b31cccf4278f9e4f | 773fe3f6552bba88e5d58ee8b5cd512a7b06fa91 |
| C2 | 9baaca56da0f5b0653371aab2fa4f22dbd368b03 | eee028f65dbcc7aca95ecde909b18b0f8a26afd4 |
| C3 | 35031957b9a45c49ae04181667616b2e0d8a2215 | 98be07e7d8b7bb2d77bc0f3511099720e99b2d4f |
| C4 | 2253e095e90fc2006d7fe0fa8ed4be242b8b985b | c317947142a1ffaa19dc86e452c1ead59df71347 |
| C5 | 3c2ff2753d3b59de7784c4b39d32511fe0ead83f | 49d166ccd670063edf68d446fedc2fc5cc359cfe |
| C6 | c63aa6545dfe8f63fe76f77d2215f2be75c49bad | 91e3b34c3ce480025f6191b7c8d553dce80510c4 |

C2 제품에는 선행 checkpoint `d3c3c1ff8fb79317a54f4fb252824c3aeacbb381`도 포함된다. QA checkpoint는 증거 재현 기준으로 사용한다. 선택 이식은 승인 SHA에서 B2 service → C1 grant·Main/IPC/preload → C2/C3 공문 → C4 일반 작성 → C5 소식지 → C6 수다리 순이다. 각 제품 checkpoint의 실제 diff를 확인하고 중간 수정도 함께 검토한다.

| 병렬 후보 | beta.24 이후 변경 경로 교집합 및 확인 사항 |
|---|---|
| fix/beta25-dialog-electron (`99d2d924`) | main/main.mts, preload/preload.cts, renderer/bridge.d.ts. sender 검증과 dialog 수명주기 우선 확인 |
| fix/beta25-dialog-ux (`d957ddee`) | package.json, package-lock.json. 의존성 및 modal 동작 확인 |
| fix/beta25-update-ux (`e9d5b6d6`) | .gitignore, package.json. build script와 업데이트 동작 확인 |
| fix/beta25-inventory-entry (`d025ff04`), fix/beta25-newsletter-consent (`76f22a06`), fix/beta25-sudari-menu (`6eae715d`) | 직접 경로 교집합 없음. launcher와 consent는 실제 동작 검증 필요 |
| qa/beta25-baseline-compare-02 (`d739bec6`) | QA 비교 참조 |

Main의 공통 flag는 packaged 실행에서 닫히며 비패키지 격리 QA와 명시적 opt-in이 함께 필요하다. flag off는 lazy factory를 막는다. 엔진 unavailable은 문서 경로에 국한되며 공문 ODT, 기존 작성·소식지·수다리 기능은 기존 경로를 사용한다. 공문은 읽기·생성·사본 편집, 나머지 세 consumer는 create-only다. 짧은 단회 grant는 sender/frame/consumer/operation에 결속하고 job은 발급 owner만 조회·취소한다.

승인 SHA가 생기면 동일 Windows runner에서 baseline과 통합 후보의 원본 JSON을 수집하고 파일·테스트 identity로 신규 실패를 판별한다. 먼저 Main/Test/Renderer TS와 production build, focused 66개를 실행한다. 이어 flag off/unavailable, C2–C6 실제 UI, AI 동의, 원본 SHA와 no-clobber, 다른 consumer의 grant/job 거부, 취소·timeout 및 process cleanup을 확인한다. PNG/PDF는 R2 결과를 별도 반영한다.

이번 트랙은 소스 조사다. 신규 Run·Artifact는 없다. 선행 C6 Run 49795715783과 Artifact 16999860979 (SHA-256 76988f31aefd85e2ec3a97b73bea93c7f871f1cc59db832b4b81f0169e091c1b)는 기존 실패 77, pending 5, 신규 0을 기록했다. 통합 SHA의 회귀는 NOT RUN이다.
