# SECURITY-03 구현·합성 검증 기록
2026-12-13 UTC · school-health-hub/BOGUNON_DESK · feature/school-security-guardian

## 기준
승인 Base b5f69e8c41e3396204b9f104aa5e168a382a141d는 착수 시 fix/beta18-stabilization HEAD였다. beta.18 제품 Source 28fde9bce0771d1032ae6a3f2e0c448e0c030971은 첫 부모 7단계 조상이다. 기존 main은 b44c6c64995738af13a969352b4ccdac87af16e9, integration/beta18-sudari-newsletter는 9a2654921c6a383b72addf2b55be6b31b1326534였다. 기존 local work는 깨끗했고 승인 Base 객체가 없었다. Cloud 별도 디렉터리에서 개발하고 GitHub 고정 Base 트리 아래 tools/school-security-guardian/만 추가하는 방식이다. 제품 실행 코드 변경은 0이다.

가용 RAM 약 16 GiB, 디스크 여유 약 30 GiB로 경량 시험 기준을 충족했다. Linux x86_64, Node 24.22.3, 별도 런타임 설치 없음. [실행 추적](trace.txt)은 빈 환경에서 strace로 반복 시험 2회와 실제 합성 CLI 1회의 네트워크·execve 호출을 기록했다. 매번 Node 시작 1건, 추가 실행·네트워크·AI 호출 0건이다. 네트워크 격리를 영구 강제하는 OS 정책은 아니다. [예시](example.json)와 별도의 CLI 산출물은 기존 Cloud JSON Schema 검증기로 확인했다. 직접 입력 파일과 고정 자료 SHA-256 변경 0건. 링크·경로 이탈·출력 재사용·잘못된 UTF-8·과대 파일·읽기 실패·입력 코드 비실행·마스킹·선택 프로파일·미지원과 N/A를 확인했다.

## 고정 자료와 결과
fixtures/에는 02A expected.csv, results.csv, observations.json 및 02B inputs.json, comparison.csv, external.json(기존 observations.json)이 있다. 기존 결과와 미탐·오탐은 소급 변경하지 않았다. [사전 고정 해시](frozen.sha256)와 fixtures/plan.json에 기대값과 평가 범위를 남겼다. 보조 S는 원래 기대를 유지했고 보조 P01~06은 실행 전에 자체 기대값을 추가했다. 기획 P07은 21건에 포함하지 않았다.

[최종 결과표](results.csv)의 signal은 적용된 로컬 규칙의 관측만 표시한다. BLOCK 증거 우선, 그 외 검토 단서가 있으면 REVIEW_REQUIRED, 단서가 없으면 PASS다. 시나리오 전체와 technical 집계가 아니다. 미지원 진술은 실행하지 않고 UNSUPPORTED로 보존했다.

구분 | 정상 | 위험 | 경계
---|---|---|---
원문 45건 | 15 중 직접 1·부분 9, 오차단 0, 미지원 5 | 15 중 직접 BLOCK 1·부분 BLOCK 2·부분 검토 6, 미지원 6 | 15 중 부분 무탐지 3, 미지원 12
보조 21건 | 부분 5, 오차단 0 | 부분 12 중 BLOCK 11, 검토 1 | 부분 4 모두 검토

- 직접 평가 2건은 S13 UI 결합식과 S14 분할 상수에 한정된다. S14의 BLOCK은 긴 상수의 키 할당 규칙에 따른 것으로 실제 비밀 확인이 아니다. 원문 부분 20건과 미지원 23건은 직접 검증 수치에 포함하지 않는다.
- 실행한 위험 원문 9건·보조 12건에서 완전 무탐지는 각각 0건이다. BLOCK 기대에 못 미친 S02·05·08·26·29·38 및 보조 S38은 차단 기준 미달이다. 원문 S06·12·39는 맥락이 빠진 표현에서 검토 신호가 누락됐다. 미지원 권한·정책·배포·Tauri 진술에는 PASS를 부여하지 않았다.
- E 전용 S08 방문, S29 투약, S38 질환은 문구를 탐지했으나 원문만으로 전송·로그·공개를 확인할 수 없다. S41은 조합 식별 조건으로 BLOCK이다. 보조 S08과 S29에서 전송·로그 호출을 함께 관측했다. 기존 제품의 결함·유출 이력이 아니다.
- [첫 실행](first.csv) 후 미분류 입력 필드의 목적 확인 규칙을 추가했다. 보조 S39가 무탐지에서 검토로 변경됐다. 기대값은 동일하다. 같은 사례로 보정했으므로 독립 평가 결과로 일반화하지 않는다.
- 전체 적합률을 계산하지 않았다. 운영 DB·계정·권한, 전체 제품, 온라인 보건실 실제 기능, 빌드·설치본, 법령·교육청 지침은 검증하지 않았다.

## 다음 심의
SECURITY-04에서만 별도 승인 후 읽기 전용 Skill과 변경 파일 명시 목록, 최소 권한·비밀 없는 CI, 결과 보관 기간, 예외 책임자·만료일을 검토한다. 초기에는 정보 제공만 권고한다. 실제 차단과 시스템 연결은 별도 결정한다.
