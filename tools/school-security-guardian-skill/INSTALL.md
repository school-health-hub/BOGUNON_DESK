# School Security Guardian 사용 안내 · SECURITY-04B-3

개발자가 요청한 변경만 읽고 개선을 권고한다. 자동 실행이나 빌드 차단은 없다. Skill은 지침 6개 파일로 구성되며 검사 실행에는 별도 Guardian v1.1.0이 필요하다.

## 1. 환경 선택

환경 | 확인한 범위 | 선택 방법
---|---|---
Linux Cloud · Codex CLI 0.172.0-alpha.2 | 04B에서 임시 프로젝트의 목록·명시 호출·비명시 제외·제거 확인. 별도 Linux Node 24.22.3 CLI 검사 확인 | 작업 전용 임시 프로젝트에서 시작
Codex 공유 Cloud | 04B-2에서 경로로 지침을 제공한 모델 행동 10/10. 설치형 자동 주입은 미확인 | 세션이 허용하면 설치 없이 지침 경로를 명시
Linux 사용자 PC·WSL2 | 사용자별 설치와 해당 PC의 엔진 실행 미시험 | Linux 내부의 실제 디렉터리에서 경로·권한·목록 확인
Windows 네이티브·macOS | 사용자별 Skill 탐색 미시험. 엔진 cli.mjs는 Linux 전용 | 지침 검토 가능 여부는 목록으로 확인. 로컬 엔진은 UNSUPPORTED, 실행은 NOT RUN
관리형 웹·앱 | 로컬 폴더 공유·설치 지원 미확인 | 해당 환경에 패키지가 전달되고 읽기 허용된 경우에만 경로 지정

04B-3 패키지의 실제 설치와 모델 재시험은 하지 않았다. [Codex Skills 안내](https://developers.openai.com/codex/skills/)에서 사용하는 클라이언트의 지원 범위를 확인한다.

## 2. 사용자 PC에 수동 설치

1. ZIP SHA-256을 대조한다. Linux는 `sha256sum bogunon-school-security-guardian.zip`, macOS는 `shasum -a 256 bogunon-school-security-guardian.zip`, PowerShell은 `Get-FileHash .\bogunon-school-security-guardian.zip -Algorithm SHA256`을 사용한다.

   `8acc36ed4fb8ae19e93152a899eefe249fd1860d0afda8c9eb3267e7ff4632f9`

2. 새 빈 임시 폴더에 푼다. 최상위 폴더 하나에 SKILL.md, agents/openai.yaml, references의 profiles.md·run.md·report.md·engine.sha256만 있어야 한다. 별도 제공한 package.sha256을 압축 해제 상위 폴더에서 대조한다. 링크, 예상 외 파일, 해시 불일치가 있으면 설치하지 않는다.
3. 한 가지 위치만 선택한다. 사용자 범위는 `$HOME/.agents/skills/`이며 Windows의 후보는 `%USERPROFILE%\.agents\skills\`다. 사용자 전체에 노출하고 싶지 않으면 제품 저장소 밖의 전용 임시 Git 프로젝트에서 `.agents/skills/`를 사용한다. Codex 목록과 대상 위치에 동명 항목이 있거나 경로가 링크면 중단하고 기존 항목을 확인한다.
4. 선택한 위치에 **새 하위 폴더** `bogunon-school-security-guardian`을 만들고 검증한 내용만 복사한다. SKILL.md가 이 폴더 바로 아래 있어야 한다. 병합·덮어쓰기·사용자 설정 변경은 하지 않는다.
5. 해당 폴더가 검색되는 프로젝트에서 새 Codex 세션을 열고 `/skills` 또는 `$` 선택 목록에서 이름과 출처를 확인한다. 누락되면 경로 중첩과 클라이언트 지원을 확인한다. 자동 호출 설정을 켜지 않는다.

## 3. Cloud와 엔진 연결

Cloud에서는 위 전용 프로젝트 방식 또는 설치 없는 경로 제공 방식을 택한다. 경로 제공 시 “첨부한 bogunon-school-security-guardian/SKILL.md와 references를 읽고 아래 요청에 적용해 주세요”라고 지정한다. 경로 지정은 설치형 호출 검증과 구분한다. 사용자 PC의 파일이 Cloud에 자동 공유된다고 가정하지 않는다.

[승인 엔진 원본](https://github.com/school-health-hub/BOGUNON_DESK/tree/33b14a1290aaea6b4fc00dcecc17cfdb16ad5a1e/tools/school-security-guardian)의 신뢰된 읽기 전용 사본을 사용한다. 검사 대상 변경에서 엔진을 가져오지 않는다. Linux와 Node 24, 링크 없는 절대 경로를 확인한다. 아래에서 실제 경로로 바꾸고 각 단계가 성공해야 다음으로 진행한다.

```sh
SKILL_DIR=/approved/skills/bogunon-school-security-guardian
ENGINE_DIR=/approved/tools/school-security-guardian
NODE_BIN=/approved/node/bin/node
"$NODE_BIN" --version
(cd "$ENGINE_DIR" && sha256sum --check "$SKILL_DIR/references/engine.sha256" && grep -Fx "export const version = '1.1.0'" registry.mjs)
```

6개 실행 파일과 스키마가 모두 OK여야 한다. 경로나 버전을 확인할 수 없으면 검사만 NOT RUN으로 두고 설계 검토와 일반 업무를 계속한다. 자동 다운로드·복구를 시도하지 않는다. 실행 인자, 파일 제한과 보고서 검증은 [실행 계약](bogunon-school-security-guardian/references/run.md)을 따른다. 최초 실행은 합성 자료로 시작한다. 실제 운영 자료·인증정보를 넣지 않는다.

## 4. 명시 호출과 범위

> $bogunon-school-security-guardian DESK 내보내기 IPC 변경만 검토해 주세요. Source는 <SHA>, 승인 입력은 <합성 루트>의 main.js, 출력은 <별도 빈 폴더>, 엔진은 <승인 경로>, Node는 <절대 경로>입니다. 기존 근거 <보고서 ID>의 재사용 가능성을 먼저 확인하고 위험과 미검증 범위를 알려 주세요.

제품과 입력을 실제 요청에 맞게 바꾼다. 기존 근거가 없으면 해당 문장을 생략한다. 같은 Source·작업본·경계·순서·내용·규칙·옵션·목적·승인 범위와 온전한 보고서가 확인되면 재사용한다. 변경된 단위와 관련 경계만 다시 본다. 색상·문구·문서만 바꾸면 생략한다.

[제품 선택표](bogunon-school-security-guardian/references/profiles.md)에서 DESK desk, SUDARI sudari, 모바일 mobile, SIGNAGE signage, 온라인 보건실 clinic, 교직원 교육센터 education, 공식 홈페이지 website 중 하나씩 선택한다. 실제 사용하는 ipc·firebase·supabase·web·update만 추가한다. Health Data Guard는 clinic에서 확인한 기능에만 적용한다. DESK와 SUDARI의 첨부 보호는 유지한다.

Storage Guardian에 디스크·RAM·작업 경로 확인을 요청하고 확보된 범위만 이 Skill에 전달한다. Common AI Safety가 실행 시 마스킹·승인·응답 검증을 담당한다. 별도 승인 단계를 추가하지 않는다. 핵심 규칙 미실행·미지원은 종합 PASS와 분리한다. 확인된 위험 동작만 보류하도록 권고한다. 법령 검증은 REVIEW_REQUIRED다.

## 5. 업데이트와 제거

설치 위치와 해시를 외부 기록에 남긴다. 업데이트는 새 버전을 별도 검증한 뒤, 기존 설치가 기록과 일치할 때만 기존 폴더를 검색 경로 밖의 새 백업 위치로 옮기고 새 폴더를 설치한다. 목록 인식에 실패하면 신규 폴더만 분리하고 기존 폴더를 빈 원래 위치에 복원한다. 엔진 해시가 달라지면 별도 승인본을 확인한다.

제거는 직접 추가한 폴더의 경로·해시를 확인하고 해당 폴더만 검색 경로 밖으로 옮긴다. 새 세션에서 목록 제외와 다른 Skill 유지를 확인한다. 변경된 파일이 있으면 보존한다. 상위 skills 디렉터리, 설정, 기존 엔진과 보고서는 삭제하지 않는다.
