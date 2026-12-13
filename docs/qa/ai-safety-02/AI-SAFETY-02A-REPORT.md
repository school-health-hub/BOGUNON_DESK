# AI-SAFETY-02A 완료 보고 및 검토 요청

2026-12-13 UTC. **02A 설계 제출 완료 / 설계 승인 대기 / 02B·02C HOLD.** 제품 코드·브랜치·원격을 변경하지 않았다.

## 핵심 제안

통합 구현 Base는 `99ed065f0c10de6381968906ed9be42034d18681`을 추천한다. 후보 브랜치는 `feature/common-ai-safety-integration`이지만 생성하지 않았다. A의 abort 가능한 Main Rose·available·실행 수명주기와 B의 유한 전송 정책·최종 URL/body 결합·구조화 응답 검증을 단일 Main authority로 재설계한다. A/B authority를 병행하거나 기계적 merge/cherry-pick하지 않는다.

B의 세 업무/선택 enum 및 명시 절대 날짜만 초기 외부 전송 대상으로 유지한다. 일반 공문은 로컬 추출과 업무 등록에 이용할 수 있지만 원문 전체 익명화 또는 자유 문장 외부 전송을 지원한다고 표현하지 않는다. 로컬 추출 후보는 Main snapshot/evidence와 허용 값으로 재검증해야 한다.

ChatGPT는 JS runner DTO가 아니라 Rust PlanTransport의 실제 최종 URL/body/account까지 결합을 입증해야 한다. 이 조건 전에는 안전 경로 HOLD다. legacy marker 제거 차단만으로 충분하지 않으며 공유 Renderer의 generic AI 권한 우회 해소는 필수 gate다. 권한 분리의 제품 영향 범위는 02B 착수 승인에서 확정해야 한다.

## 분리 판정

| 항목 | 현재 판정 | 의미 |
| --- | --- | --- |
| 02A 통합 설계 | PASS — 제출 완결성 / 검토 승인 대기 | 13종 문서·근거·계획 작성; 설계 채택 확정 아님 |
| 02B authority 구현 | HOLD | 미승인, 제품 변경 0 |
| 02C 통합 검수 | HOLD / NOT RUN | 통합 Source 없음 |
| 일반 공문 지원 | PARTIAL — 기존 로컬 처리 / 외부 일반 문장 HOLD | 제한된 projection만 설계 |
| ChatGPT 안전 적용 | HOLD | 최종 helper 경계 미검증 |
| 기타 기존 AI 경로 | PARTIAL | 기존 계약 유지, 새 정책 미적용 |
| 전체 제품 AI 안전성 | PARTIAL | 새 통합 구현/전체 경로 검수 없음 |
| SUDARI AI 연결 | HOLD | 4종 개별 후속 승인 유지 |
| 이번 설계의 독립 원격 보존 | N/A | 별도 제출 파일 방식, commit/push 미승인 |
| 실제 Windows 운영 검증 | NOT RUN | 설계 단계, Linux Source 조사만 |

## 조사 및 보존 증거

A 제품 `d8528c979f44d3af8cd3b29735a861ac8ff15dd8`, B 제품 `c2bd1bc68468d2835b22730968eb3a53300654d1`의 실제 변경 파일을 고정 SHA로 대조했다. 공통 merge-base는 승인 Base다. A/B 원본 검증과 F probe는 출처별로 구분했다. 기존 테스트를 재실행하거나 통과 개수를 합산하지 않았다. A native Main Rose와 B 합성 승인 port의 검수 한계도 구분했다.

시작/종료 원격 ref가 일치하며 A `9a5027530c191efee0bbee1afb56de3a08e6202d`, B `5e2ed1f933db0a0de2e34a524f3baf94a99341c3`, 안정화 `b5f69e8c41e3396204b9f104aa5e168a382a141d`, SUDARI `f0a084b3590e771e0e7f53a9a71c0c15a2629cb5`, beta.18 `9a2654921c6a383b72addf2b55be6b31b1326534`를 보호했다. 로컬은 B의 기존 HEAD 그대로 clean이다. bundle과 기존 ZIP은 삭제/교체하지 않았고 SHA256을 기록했다. 기존 F ZIP CRC 검사 정상; bundle 복원 검증은 기존 F BUNDLE-RESTORE 증거를 인용하며 이번 단계 재복원은 NOT RUN이다.

Storage Guardian: 시작 시 /workspace 여유 약28GiB, available RAM 약16.6GiB. 문서·Source 복사 및 Git 조회만 수행했다. 빌드/의존성 설치/Electron QA/실제 AI/합성 Provider/외부 업무 프로그램 실행은 모두 0이다. 최종 자원 원시 수치는 evidence/FINAL-CHECKS.json에 있다. 소스·캐시·QA·사용자 데이터 삭제 없음.

## 문서·검증 범위

[설계 진입점](AI-SAFETY-02A-DESIGN.md)에서 13종 문서에 접근한다. [Source 근거 색인](evidence/SOURCE-ANCHORS.md), [기존 비교 보고서](evidence/AI-SAFETY-IMPLEMENTATION-COMPARISON.md), [예정 acceptance](AI-SAFETY-02-ACCEPTANCE-MATRIX.md), [최종 보호 확인](evidence/FINAL-CHECKS.json)을 제공한다. 문서 존재·상대 링크를 확인했으며 이는 제품 테스트 PASS가 아니다. 새 실제 화면/Host 결과는 NOT RUN이며 기존 화면을 새 구현 증거로 재사용하지 않았다.

## 승인 요청

전체 통합 설계방에 02A 검토를 요청한다. 추천 Base, 단일 authority, 초기 B 정책, legacy 권한 분리의 영향 범위 및 ChatGPT HOLD를 검토한 후 **02B 구현과 신규 독립 브랜치 생성의 별도 승인**을 요청한다. 승인 전까지 구현·통합·push·SUDARI 연결·출시는 진행하지 않는다.
