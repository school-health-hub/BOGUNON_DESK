# BOGUNON School Security Guardian · SECURITY-03
개발 검토용 독립 도구 v1.0.0. 제품 런타임, 네트워크, 셸, MCP, AI, DB 연결이 없다. 사용자 업무나 검사 입력을 실행하지 않는다. 이 단계는 합성 시험용이다. 실제 제품·운영 자료 검사는 승인 범위 밖이다.

## 사용 계약

Linux Cloud의 Node 24에서 모듈 경로를 작업 디렉터리로 사용한다. npm 설치가 필요 없다. 재검증은 `node verify.mjs`로 실행한다. 고정 입력 해시를 확인하고 두 차례 관측을 비교하며 임시 합성 파일만 생성·제거한다. 검사 CLI는 아래와 같이 사전에 승인한 합성 입력 전용 디렉터리와 별도 출력 디렉터리를 각각 절대 경로로 받는다.

```sh
node cli.mjs desk /tmp/approved-input /tmp/approved-output '{"tech":["ipc","update"]}' nested/probe.js
node cli.mjs clinic /tmp/approved-input /tmp/other-output '{"tech":[],"features":["visit","medication"]}' sample.txt
```

- 인자 순서는 제품, 입력 루트, 출력 루트, 선택 JSON, 파일 상대 경로 목록이다. 호출자는 신뢰된 검토자다. 입력 내용으로 루트·파일 목록·옵션을 만들지 않는다. 임의 사용자의 경로를 받는 서버로 노출하지 않는다. 전용의 안정된 일반 파일 시스템을 사용하고 중첩 마운트·바인드 별칭을 허용하지 않는다.
- 자동 순회·glob·환경 변수·외부 규칙 로딩이 없다. 절대 하위 경로, 점 경로, 숨김 경로, 심볼릭 링크, 하드링크 파일, 특수 파일과 잘못된 UTF-8을 거부한다. Linux에서 O_NOFOLLOW와 디렉터리 FD를 사용한다. Windows에서 CLI는 실행을 거부한다. 파일명은 문자·숫자·밑줄·하이픈·내부 점만 허용한다. js/ts 및 c/m·JSX 변형, HTML, JSON, TXT, rules, SQL을 텍스트로 읽는다. 파서나 DB 권한 시뮬레이터는 없다.
- 최대 32개, 파일당 128 KiB, 4,096줄, 줄당 UTF-16 코드 단위 2,048개. 빈 목록·중복 파일 인자·읽기 실패는 결과 무효로 종료한다. NUL 또는 줄 제한 초과는 파일별 미실행·미지원으로 보고하고 부분 검사에서 무탐지를 PASS로 올리지 않는다.
- 유일한 쓰기는 입력 트리와 분리한 기존 디렉터리 아래 새 guardian.json이다. 배타적 생성, 권한 0600, 덮어쓰기 금지. 종료 0은 보고서 생성 완료다. BLOCK도 0이다. 2는 입력·출력 실패 또는 불완전 검사다. 실패 시 부분 파일을 승인 근거로 사용하지 않는다. stderr에는 고정 문구만 보낸다.
- [결과 schema](report.schema.json)와 [예시](evidence/example.json)를 참조한다. 파일 번호는 인자 순서 1부터, 줄 번호는 1부터다. 경로·파일명·원문·일부 키도 기록하지 않는다. 규칙별 전체 건수와 최대 16개 위치, 고정 사유 코드와 [REDACTED]만 남긴다. 입력 목록과 번호 연결은 검토자가 로컬에서 유지한다.

## 고정 Registry와 적용

[registry.mjs](registry.mjs)의 버전·ID·method·scope가 기준이다. 동적 플러그인은 없다. [engine.mjs](engine.mjs)의 scan은 메모리 입력에 한정된다. 옵션을 생략한 기술 또는 clinic 기능은 NOT RUN이다. 빈 배열은 해당 검토 단위에서 적용 항목 없음을 검토자가 확인했다는 뜻이다. 명시한 목록 밖은 N/A다. 알 수 없는 제품·기술·기능, 다른 제품의 건강 확장 요청은 거부한다.

ID | 확인하는 단서 | 남는 검토
---|---|---
privacy | 일반 식별자, 연락처, 입력 필드, 민감 문구와 처리 위치 | 목적·최소 수집·첨부와 이미지 실제 내용
secret | 키·토큰·개인키·문자열 연결, 공개용 키 구별 | 서버 키 실효 권한, 임의 변수 연결, Firebase 설정 제한
storage | 저장·로그 호출과 표식 동시 출현, 임시 경로 | 키 관리, 실제 암호문·백업·권한
access | 역할·학교·계정 및 정책 단서 | 실제 접근 허용과 거부
transfer | 요청, form, 웹훅, 수신처와 본문 | 승인·리디렉션·동적 목적지
policy | 공식 출처 후보·조문·확인일·시행일·대상·검증 상태 | 전 항목 REVIEW_REQUIRED, 강제 차단 없음
ai | 호출 위치에서 필요성·마스킹·승인·범위·응답·업무 승인·로그 보호 호출명 확인 | 명칭만으로 연결을 증명하지 않음
product | 프로파일별 기능·권한 검토 지점 | 실제 구현·사용 여부와 계약 증빙

기술 선택은 ipc(Main·Preload·Renderer·sender·입력·파일), firebase(Auth·Firestore), supabase(Auth·RLS), web(클라이언트·서버), update(매니페스트·게시자·설치본)다. 기술별 호출·선언 단서를 발견하면 검토로 보낸다. 발견하지 못해도 연결·권한 증명은 NOT RUN이다. 동일 줄 문자열 및 간단한 호출·리터럴 모양을 본다. AST, 호출 그래프, 환경 설정 대조, 동적 실행이나 실제 권한 증명은 미지원이다. 행 간 데이터 흐름·인코딩·중첩 구문·다중 행 주석과 템플릿에서 누락 또는 과잉 경고가 가능하다. 같은 줄의 무관한 데이터와 호출이 만나도 차단될 수 있다.

제품 | 명시할 기술과 적용 근거
---|---
desk | 승인된 Electron 경로에서 ipc·update, 실제 웹·계정 기술만 추가. 공문·첨부·파일·Google OAuth·로컬 저장·AI 확인
sudari | Registry·Manifest·도구·파일 권한과 사용자 실행 승인, AI 연결
mobile | 계정과 일정·할 일, 동기화 중복·충돌·삭제 복구, 실제 사용 시 supabase
signage | 장치 등록·해지, 관리자·학교별 송출, 이미지 공개 범위
clinic | 교직원·학교·관리자 경계, 확인된 보건 데이터별 선택 규칙
education | 교직원·서명·연수·출석·제출물과 학교별 관리자 권한
website | 관리자, 다운로드 경로와 무결성, 외부 서비스·방침 관리

health.visit, exam, diagnosis, medication, protection, infection, care, linkage는 clinic에만 허용한다. 방문·검사·질환·투약·요보호·감염병·상담/응급·조합 식별을 각각 확인한다. 저장·로그·외부 전송은 활성 표식과 공통 처리 규칙을 결합한다. 동시 출현은 기술 검토 조건이며 실제 유출 증거가 아니다. 학생 식별자와 보호자 연락처는 공통 개인정보 영역이다. 다른 제품에는 전용 규칙이 N/A다. DESK·SUDARI의 공문·이미지·첨부 보호는 그대로 유지한다. teacher_only 완화는 없다.

## 결과 해석

BLOCK(정의된 금지 패턴) > REVIEW_REQUIRED(추가 확인) > NOT RUN(미실행) > UNSUPPORTED(미지원) > PASS(해당 범위 무탐지) > N/A(비대상). PASS와 미실행·미지원이 섞이면 최소 REVIEW_REQUIRED로 올린다. technical은 정책을 제외한 집계다. files의 PASS는 입력 처리 완료다. 범용 연결 규칙이 미확인으로 남으므로 단순 무탐지는 전체 PASS로 승격되지 않는다. 법령·지침은 별도 검토하며 법률 판단이나 배포 승인으로 쓰지 않는다.

## 책임과 재사용

Storage Guardian은 자원·빌드 경로·증거 보전, 이 모듈은 개발 단계 적용성·검토 신호·권한 증거, Common AI Safety는 AI When Needed·마스킹·최종 범위 및 전송 승인·응답 검증·업무 실행 승인·로그 제외를 담당한다. 이 모듈은 런타임 안전 기능을 복제하지 않는다.

privacy.mjs는 같은 저장소의 Apache-2.0 기반 Record Helper 검사 함수를 타입과 UI 안내만 제외하고 재사용했다. 계정 공개 키 구분과 발신자 검토는 기존 계약을 참고했다. 실제 계정·제품 모듈은 불러오지 않는다. BRT-cloud/school-vibe-guard-mcp 7098813bf1f8f077e03eabb89a6ee40fe2dfb912의 특정 주소, 분할 리터럴, 동적 필드 시험 결과만 참고했다. 외부 MIT 코드·규칙 파일·정책 문구를 복제하지 않았다. 별도 재사용 시 MIT 전문·저작권 표시와 제3자 자료 권한을 확인해야 한다. Python·MCP 의존성은 없다.

[검증 기록 및 한계](evidence/REPORT.md)
