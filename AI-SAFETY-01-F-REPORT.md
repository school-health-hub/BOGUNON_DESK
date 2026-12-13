# AI-SAFETY-01-F — 독립 Source 보존 및 읽기 전용 비교

2026-12-13 KST. **작업 판정: 독립 원격 보존 PASS / Source·개인정보·증거 비교 완료 / 통합 기준 제안 C안.** 실제 제품 통합, 안전 계약 확대, 제품 코드 개선, SUDARI AI4종 연결은 수행하지 않았다. 제품 전체 AI 안전성의 기존 PARTIAL 판정은 유지한다.

## 1. 승인 기준 및 전체 SHA

| 구분 | 전체 SHA |
|---|---|
| 공통 승인 Base | `99ed065f0c10de6381968906ed9be42034d18681` |
| A 제품 Source | `d8528c979f44d3af8cd3b29735a861ac8ff15dd8` |
| A 비교·보호 대상 원격 HEAD | `9a5027530c191efee0bbee1afb56de3a08e6202d` |
| B 제품 Source | `c2bd1bc68468d2835b22730968eb3a53300654d1` |
| B 기존 최종 로컬·원본 증거 HEAD | `a03609b5b4dcba545f647afcc1da161b217d0efe` |
| 최초 독립 보존 원격 HEAD | `a03609b5b4dcba545f647afcc1da161b217d0efe` — 로컬 일치 |
| F 문서 commit 이후 최종 local/remote | [AI-SAFETY-01-F-DELIVERY.json](/workspace/AI-SAFETY-01-F-DELIVERY.json) 참조 |

신규 보존 브랜치: [feature/common-ai-safety-bounded-proof](https://github.com/school-health-hub/BOGUNON_DESK/tree/feature/common-ai-safety-bounded-proof). 원본 A는 [feature/common-ai-safety](https://github.com/school-health-hub/BOGUNON_DESK/tree/feature/common-ai-safety)이며 변경하지 않았다.

## 2. Storage Guardian 및 착수 상태

AGENTS.md와 BUILD-STORAGE 지침 확인. Cloud Linux에서 약28GiB free/RAM 약16GiB available, swap0. Windows F: 지침 N/A. TypeScript/전체 build/GUI QA를 불필요하게 반복하지 않았고 운영 계정·실제 API·실제 학교 공문·학생정보는 사용하지 않았다. 이번 비교용 순수 함수14조건에 한정해 작은 로컬 transpile을 수행했다. 소스/캐시/기존 QA 증거/기존 bundle 삭제 없음. [PREFLIGHT](docs/qa/ai-safety-01-f/PREFLIGHT.json).

착수 HEAD는 a03609b, working tree clean. Base→B 제품 Source→원본 증거 HEAD ancestry 확인. 원격 bounded-proof는 없었고 A=9a502753, 안정화=b5f69e8c41e3396204b9f104aa5e168a382a141d, SUDARI=f0a084b3590e771e0e7f53a9a71c0c15a2629cb5, beta18=9a2654921c6a383b72addf2b55be6b31b1326534를 기록했다.

## 3. Git bundle 실제 복원

기존 `/workspace/AI-SAFETY-01-local.bundle`을 verify했다. 별도 bare 저장소 `/workspace/scratch/ai-safety-01-f-bundle-restore`에 승인 Base를 공급한 뒤 bundle의 원본 branch ref를 별도 restored-bounded-proof ref로 fetch했다. 실제 복원 HEAD=a03609b, tree ID가 원본 a03609b tree와 동일, `git fsck --full` exit0. 단순 파일 존재 확인이 아니라 실제 Git 복원 검증이다. Base 객체가 필요한 incremental bundle이라는 점도 기록한다.

[BUNDLE-RESTORE.json](docs/qa/ai-safety-01-f/BUNDLE-RESTORE.json), [실행 로그](docs/qa/ai-safety-01-f/BUNDLE-RESTORE.txt). 원본 bundle은 원격 보존 후에도 유지한다. 기존 승인 브랜치에 bundle을 덮어씌우지 않았다.

## 4. 원격 보존 절차와 보호

기존 로컬 HEAD a03609b에서 새 로컬 bounded-proof checkout을 만든 뒤 `git push -u origin HEAD:refs/heads/feature/common-ai-safety-bounded-proof`로 일반 push했다. 신규 ref 생성 후 실제 원격 재조회에서 a03609b 일치를 확인했다. merge/cherry-pick/reset/force push/기존 원격 덮어쓰기 없음. 제품 코드·기존 검증 기준·원본 QA 자료를 수정하지 않았다.

[PRESERVATION.json](docs/qa/ai-safety-01-f/PRESERVATION.json)에 초기 보존과 A/안정화/SUDARI/beta18 before/after HEAD 일치를 기록했다. 이후 F 비교 문서만 별도 commit하여 같은 bounded-proof 원격에 일반 push한다. 최종 재조회 결과와 clean은 별도 DELIVERY에 기록하며 commit 자기 자신의 SHA를 미리 문서에 추정하지 않는다.

기존 AI-SAFETY-01 보고서의 원격 HOLD는 당시 동시 변경을 기록한 역사적 증거로 유지했다. **이번 추가 승인으로 B의 별도 원격 보존은 해소**되었으며, A에 실제 통합되었다는 뜻은 아니다.

## 5. 실제 Source 비교 결과

[AI-SAFETY-IMPLEMENTATION-COMPARISON.md](AI-SAFETY-IMPLEMENTATION-COMPARISON.md)에 요구된 계약·지원 범위·증거·통합 대안 전체를 비교했다. [SOURCE-COMPARISON.json](docs/qa/ai-safety-01-f/SOURCE-COMPARISON.json), [변경 파일 비교표](docs/qa/ai-safety-01-f/CHANGED-FILES-COMPARISON.md), [직접 충돌](docs/qa/ai-safety-01-f/DIRECT-CONFLICTS.txt), A/B 전체 변경 파일·commit 목록을 보존한다.

- 두 Source의 공통 ancestor는 승인 Base다. A Source→A 증거 HEAD, B Source→B 증거 HEAD의 제품 파일 변경0 확인.
- A는 운영7+테스트1 파일, B는 운영13+테스트2 파일 변경. 문서·QA script·이미지는 별도로 구분.
- 직접 충돌은 `main/ai-service.ts`, `renderer/official-document/OfficialAiWorkflow.tsx` 두 개. 오류 schema, 승인 authority, 마스킹·검토 UI/IPC의 의미상 충돌도 존재.
- A는 기존 공문 API/ChatGPT generate 전체에 안전 gate를 연결하고 Main available/AbortSignal 및 실제 Rose 확인 창을 재사용.
- B는 별도 safety operation/IPC와 고정 공용 문법·실제 최종 URL/body binding, 기존 공문 JSON parser의 근거/날짜 검증을 사용. 일반 legacy 경로와 ChatGPT 안전 operation은 미적용.

동일 역할의 CommonAiSafety와 AiSafetyRequests를 함께 병합하면 이중 승인·이중 마스킹·중복 소비·오류 계약 분화 위험이 있다. 파일 충돌 해결만으로 통합 완료를 판단할 수 없다.

## 6. 개인정보 범위 특별 판정

**B는 일반 공문 전체의 개인정보 제거 검증이 아니라, 일반 공문 전송 자체를 제한하는 방식**이다. 업무는 ‘보건교육 자료 제출/연수 결과 보고/교육 일정 안내’ 중 하나, 선택 항목은 절대 제출기한·고정 제출방법·고정 준비자료다. 다른 문장/지원하지 않는 라벨/중복/불확실 형식/첨부/이미지는 차단한다. 인식한 이름·교직원/학생·건강·복합 식별 라벨의 값 전체를 제거한 후에도 남은 텍스트가 제한 문법을 충족해야 한다.

실제 학교 공문의 문단/기관/제출처/다양한 업무/표·붙임은 대부분 직접 처리할 수 없다. 사용자 재작성·의미 손실, CRLF/정규화/날짜 형식 제약이 있다. 이러한 제한을 편의성을 이유로 완화하지 않았다. 일반 공문 익명화나 개인정보 전체 탐지/재식별 방지 보증으로 표현하지 않는다.

A는 기존 Record Helper 마스킹을 재사용하여 자유 입력 범위가 넓지만, 패턴으로 안전성을 확정할 수 없다. 이번 실제 준비 함수14조건 비교에서 가상 교직원/건강상태 marker가 남는 경우를 확인했다. 실재 사람/정보는 사용하지 않았으며 일반적인 미탐률이나 실제 유출을 측정한 결과가 아니다. [PRIVACY-PROBES.json](docs/qa/ai-safety-01-f/PRIVACY-PROBES.json).

## 7. 검증 증거 판정

| 항목 | A | B |
|---|---|---|
| 원본 집중 증거 | 68/68 PASS, safety47+API9+ChatGPT12 | 70/70 PASS, safety69+preload1 |
| 원본 확대 회귀 | 126/130, 실패4는 Base 재현 | 100/107, 실패7은 Base 재현 |
| 보조 증거 | Base summary3개+workflow1개 실패 확인 | D01 2/2, 관련 회귀31/31 |
| Host | 두 대표 크기 각각 PASS, 실제 Linux Rose Main 확인 창 | 보안+두 대표 크기 3/3 PASS, native review 결정 port 주입 |
| 실제 Main/Preload | handler/Service/production preload 사용 | handler/Service/production preload 사용 |
| 합성 응답 | fetch/ChatGPT runner seam | fetch OpenAI/Gemini, Host synthetic OpenAI |
| 실제 AI/외부 업무 프로그램 | 원본 Host0 기록 | 원본 Host0 기록 |
| full production Main/Windows | NOT RUN | NOT RUN |
| 전체 제품 AI | PARTIAL | PARTIAL |

[EVIDENCE-AUDIT.json](docs/qa/ai-safety-01-f/EVIDENCE-AUDIT.json)에서 실제 JSON의 suite 구성·실패 이름과 source hash를 검토했다. A source hash8개 및 B productFiles hash15개가 실제 Source blob과 일치했다. A final-focused와 final-safety의 common-safety 검사 수는46/47로 run별 시점이 달라 동일 실행으로 합산하지 않는다. 처음 Base loading 실패와 후속 별도 workflow 재현도 구분한다.

이번 F에서는 기존 전체 unit/Host/Windows suite를 재실행하지 않았다. 14조건은 개인정보 준비 함수만 비교한 새 읽기 전용 probe이며 기존 68/70에 더하지 않는다. 신규 제품 회귀는 이번 제품 무변경 범위에서 관찰하지 않았고 신규 제품 회귀 suite 실행은 NOT RUN이다. 기존 테스트를 삭제·기대값 완화하지 않았다.

## 8. 통합 기준 제안

**C안 추천: 별도 통합 설계 필요.** B의 제한 정책·최종 payload 결합·구조화 근거/날짜 검증을 최소 안전 조건으로 검토하고, A의 기존 진입점/실제 Main 확인 창/available·abort/ChatGPT 경계 재사용을 설계 참고로 삼는다. 단일 authority, operation별 정책, owner/account/lifecycle, 오류 schema, 사용자 검토·저장 경로를 먼저 합의해야 한다.

A 단독은 최종 body 전체 결합·일반 문장 개인정보 잔존·prose 근거 검증을 보완해야 한다. B 단독은 폭넓은 업무 지원이 없고 Main 종료 준비 gate/native 확인 창 수명·legacy 구분을 보완해야 한다. D처럼 기존 성과를 전면 폐기할 근거는 없으며 둘의 범위를 혼동하지 않는 통합 설계가 우선이다. 각 대안10개 평가 기준은 비교 보고서 표에 기록했다.

## 9. 미검증·발견 한계와 후속 승인

A의 prompt digest와 실제 최종 Provider body 결합은 다르다. B native review AbortSignal/production available 연결은 미구현이며, legacy API는 새 안전 계약 밖이다. 이 차이는 수정하지 않았다. 실제 API 품질·비용·운영 인증·학교 문서·학생정보·이미지 안전성·Windows 제품은 NOT RUN/HOLD 유지.

SUDARI AI4종은 계속 HOLD다. 두 common authority를 자동 결합하지 않고 통합 설계방의 신규 승인 Source/정책·범위 지정 후 후속 연결해야 한다. 수다리/안정화/beta18/main 브랜치 변경, 제품 코드 추가 개선, 실제 통합/Release/업데이트는 수행하지 않았다.

## 10. 제출

- [비교 보고서](AI-SAFETY-IMPLEMENTATION-COMPARISON.md)
- [증거 폴더](docs/qa/ai-safety-01-f/)
- [최종 DELIVERY receipt](/workspace/AI-SAFETY-01-F-DELIVERY.json)
- [F 보고서·보존/비교 증거 ZIP](/workspace/AI-SAFETY-01-F-evidence.zip)
- 원본 [Git bundle](/workspace/AI-SAFETY-01-local.bundle), [기존 구현·검증 ZIP](/workspace/AI-SAFETY-01-evidence.zip) 유지

F 문서 commit 이후 최종 원격 HEAD·보호 브랜치·working tree를 다시 조회한 결과를 DELIVERY에 기록한다. 원본 Source와 원본 증거 commit은 a03609b로 독립 원격 보존되었으며 F 문서만 후속 commit이다.
