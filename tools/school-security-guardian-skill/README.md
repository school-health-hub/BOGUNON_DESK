# SECURITY-04A · 개발용 Skill 패키지
2026-12-13 UTC · Advisory Mode · 명시 호출 전용

원격 작업 브랜치는 feature/school-security-guardian-skill, 승인 Base는 33b14a1290aaea6b4fc00dcecc17cfdb16ad5a1e다. 저장소에 보관하는 비활성 패키지다. 사용자·전역 설치, 자동 호출, 제품·CI·기존 Guardian 변경은 수행하지 않았다.

## 구성
패키지 루트는 [bogunon-school-security-guardian](bogunon-school-security-guardian/SKILL.md)이다. ZIP에는 아래 6개 파일만 포함한다. 이 문서와 검증 도구는 패키지 외부에 둔다.

- SKILL.md에 실행 조건, 제외 조건, 범위 선택과 책임을 정의했다.
- agents/openai.yaml에 표시명과 기본 요청 예시를 지정하고 policy.allow_implicit_invocation을 false로 설정했다.
- references/profiles.md에 제품 7개, 기술 5개와 온라인 보건실 전용 Health Data Guard 선택 조건을 담았다.
- references/run.md와 references/engine.sha256에 읽기 전용 실행, 근거 재사용 및 엔진 무결성 계약을 담았다.
- references/report.md에 간결한 판정·위치·개선 권고·미확인 사항 전달 형식을 담았다.

기존 tools/school-security-guardian/ v1.1.0을 별도 신뢰 경로에서 호출한다. 엔진과 실행 래퍼를 복제하지 않았다. Linux Cloud와 Node 24 실행 환경이 필요하다. 설치된 엔진이 없어도 변경 분류와 설계 검토는 가능하다. 실행은 NOT RUN으로 기록한다. 정책은 REVIEW_REQUIRED다.

## 운영 결정 예시
요청 | 권고 동작
---|---
색상·문구·일반 안내문만 수정 | 검사를 생략하고 종료
같은 UI의 첨부 전송 대상 변경 | 수신자·본문·승인 경계만 검토
프로파일 미확정 신규 서비스 설계 | 처리 범위와 증거를 제안하고 CLI 실행 보류
이전 검토와 Source·내용·목록·옵션·목적·엔진·규칙·보고서 근거가 모두 일치 | 근거를 인용하고 재실행 생략
같은 HEAD에서 미커밋 입력 변경 | 기존 보고서 재사용 제외, 관련 변경만 확인
위험 동작이 확인된 PR | 해당 동작만 보류 권고, 해결 방향과 재확인 범위 제시

위 결정은 자연어 지침이다. 자동 변경 감시·캐시·차단 로직이 없다. Storage Guardian은 자원과 경로, School Security Guardian은 개발 검토, Common AI Safety는 실제 요청·응답·업무 실행 안전을 맡는다.

## 공식 지침과 검증
[OpenAI skill-creator](https://github.com/openai/skills/tree/main/skills/.system/skill-creator)의 작성 절차 및 [Codex의 명시 호출 정책](https://github.com/openai/codex/blob/main/codex-rs/skills/src/assets/samples/skill-creator/references/openai_yaml.md)을 참고했다. 공개 GitHub 조회와 브랜치 기록은 합성 시험과 분리했다. 공식 도구와 참고 자료는 배포물에 포함하지 않았다.

자료 | 확인한 Git blob
---|---
작성 지침 | 72bc0b97e7a6476254a9d5c424c9971748402ec3
init_skill.py | f90703eca8159a21a9684ed1df974c702d92f814
generate_openai_yaml.py | 1a9d784f8704999daf55a2b9036094949d9af3f8
quick_validate.py | 0547b4041a5f58fa19892079a114a1df98286406
Codex openai_yaml.md | 90f9e8e863dff501c0125e2ead20c1dd6c3028d5

init_skill.py로 초기화하고 quick_validate.py로 검증했다. [파일별 해시](validation/package.sha256), [추가 검사](validation/check.py), [결과](validation/results.txt), [네트워크 추적](validation/network.txt)을 보존했다. ZIP SHA-256은 a1b46971d8526e57476ea0e6ae13c02301126168d543917b2d382c74ea1d85b2다.

검증 환경은 Linux x86_64, Node 24.22.3, 가용 RAM 약 16 GiB, 디스크 약 30 GiB였다. 검증 전용 Python·PyYAML·jsonschema는 Cloud에 있던 도구다. 패키지 의존성으로 추가하지 않았다. 신뢰된 고정 체크아웃의 이 문서 위치에서 `sha256sum -c validation/package.sha256`과 `python3 -IB validation/check.py`로 추가 검사를 재현할 수 있다. 검증 스크립트는 CLI 파일 6개와 스키마를 먼저 대조한다. 검사 대상 PR이 제공한 검증 스크립트나 해시를 신뢰하지 않는다.

- 메타데이터·참조 링크·조건 문구·제외·재사용 규칙은 정적으로 확인했다. 실제 모델의 지침 준수, 호출 선택, 설치·제거 동작은 NOT RUN이다.
- 합성 CLI 11건 중 정상 보고서 9건은 LOW 2, MEDIUM 5, HIGH 2였다. HIGH 두 건은 합성 보건실 로그와 무조건 쓰기 허용 선언으로 둘 다 종료 0이었다. 업무나 배포를 중단시키지 않았다.
- DESK에 방문 전용 검사 요청, 상위 경로 이탈 2건은 종료 2, 보고서 0건이었다. 검사 대상 변경 0건이다. SUDARI의 정상 소식지와 첨부 AI 검토, DESK의 테마와 IPC를 구분했다.
- strace의 네트워크 호출 추적에서 외부 통신·AI 호출은 없었다. 부모 프로세스의 로컬 AF_UNIX 이름 서비스 연결 시도 2건은 ENOENT였다. 전체 시스템 네트워크 차단의 보증은 아니다.
- Guardian 기존 회귀 자료는 그대로 보존했다. 기존 원문 위험 9건의 차단 기대 미달, 경계 3건 누락, 미지원 23건, 보조 S38 하향과 42건 보정 표본 한계가 지속된다. 전수 재시험과 실제 제품 검사는 수행하지 않았다.

## 04B 별도 승인 후 설치·제거 시험
1. 사용자 PC나 전역 설정과 분리된 일회성 Codex 시험 저장소를 준비한다. 설치 전 탐색 목록과 설정을 기록하고 같은 이름이 이미 있으면 덮어쓰지 않는다.
2. ZIP 해시와 6개 파일을 확인하고 격리 저장소의 .agents/skills/bogunon-school-security-guardian/ 바로 아래 SKILL.md가 위치하도록 해당 폴더만 복사한다. 신뢰된 기존 엔진은 별도 읽기 전용 경로에 둔다. 필요하면 격리 세션만 다시 시작한다.
3. 명시 호출 예시로 `$bogunon-school-security-guardian 합성 IPC 변경만 검토해 주세요.`를 사용한다. 명시 호출, 비명시 일반 요청의 비활성, UI 생략, 설계 검토, 7개 프로파일, 재사용·무효화, HIGH 권고와 불완전 결과 처리를 확인한다. 실제 AI Provider 호출이나 운영 데이터 사용은 제외한다.
4. 제거 시 시험에서 추가한 폴더만 목록·해시 대조 후 분리한다. 기존 엔진과 다른 Skill은 보존한다. 새 세션에서 탐색 목록·설정이 기준과 같은지 확인하고 임시 검증 자료를 정리한다.

04C의 GitHub CI 권고 연계와 05의 실제 제품별 적용은 각각 별도 승인 대상이다.
