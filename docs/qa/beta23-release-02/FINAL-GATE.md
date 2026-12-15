# BETA23-RELEASE-02 · 최초 공식 출시 게이트

beta.23을 최초 일반 사용자 대상 공식판으로 지정했다. 이전 개발 릴리스는 보존했고 홈페이지 공식 다운로드 후보에서 제외했다. 기존 Windows 수락 검수, 격리 업데이트 및 SUDARI 설치 동의 결과를 재사용했다. Local Computer Use 지원 건 #68135는 별도다.

- [beta.23 원본 EXE 두 개와 서명 파일이 있는 비공개 초안](https://github.com/school-health-hub/BOGUNON_DESK/releases/tag/untagged-fa798db2a8ec9d9da430). 초안 상태, 제품 Source `bb1a9cc373c1ed1be5f80d8396653d15173f0586`, NSIS·Portable·매니페스트의 GitHub SHA-256 일치를 다시 확인했다. Packaging SHA `d7479f912340c3a4981f614cf4075b579a99195a`.
- [홈페이지 준비 커밋](https://github.com/school-health-hub/BOGUNON_DESK_WEB/commit/2d24797f42f7780b1bc123c9072e6844a0d292ad). 기존 실제 beta.23 사진 16장의 SHA-256을 검증했다. 다운로드, 변경 내역, 사용 설명서, 개인정보처리방침, 이용 안내와 지원 경로를 유지했다. 설치 안내에 Authenticode 미서명, SmartScreen, 기관 정책, SHA-256과 별도 Ed25519 업데이트 검증을 명시했다. 홈페이지 테스트 16개와 JSX 확인 10개를 통과했다.
- 사진을 옮기는 데 사용한 별도 [비공개 사진 전달 초안](https://github.com/school-health-hub/BOGUNON_DESK/releases/tag/untagged-2e4a56b781c9aba31a71)은 내부 자료로 보관한다.

## 서명 만료와 운영 계약

공식 신규 설치 경로는 beta.23의 정확한 immutable Release URL, 두 파일의 크기, 승인 SHA-256과 GitHub 자산 digest를 확인한다. 설치 링크는 운영 매니페스트의 시계와 독립적으로 유지된다. 게시 전에는 개발판과 초안의 파일을 숨긴다.

beta.23 내장 업데이터는 현재 버전보다 높은 공개 immutable 태그의 같은 Release에서 매니페스트를 읽는다. beta.23 설치 사용자는 beta.23 자체 매니페스트가 만료된 뒤에도 후속 버전의 정상 서명 매니페스트를 발견한다. 현재 제품에서 서버 설정만으로 이미 공개한 immutable 태그의 매니페스트를 교체하거나 다른 위치에서 읽게 할 수 없다. schema 2 유효기간 검증과 SHA-256, Ed25519 검증을 유지했다.

출시 직전에는 유효기간 잔여분을 확인한다. 게시가 늦어져 현재 서명본이 만료되면 기존 EXE를 그대로 두고 비공개 초안의 매니페스트만 기존 승인 키로 재발급할 수 있다. 공개 후에는 해당 태그를 고정한다. 다음 실질 제품 릴리스마다 게시 직전에 서명하고, 만료 14일 및 7일 전에 자동 업데이트 가용 기간을 점검하는 운영 일정을 인계한다. 다음 실질 릴리스가 아직 없으면 만료한 타깃을 위해 버전 번호나 실행 파일을 다시 만들 필요가 없다. 단, 해당 버전보다 뒤처진 설치본은 그 타깃 만료 이후 다음 유효 릴리스가 나오기 전까지 해당 버전으로 앱 내 업데이트를 할 수 없다. beta.23의 공식 설치 파일은 계속 제공한다.

**미충족 조건**은 같은 후속 버전을 만료 이후에도 무중단으로 앱 내 업데이트 후보로 유지하는 것이다. 해당 조건이 필수라면 이후 실질 제품 릴리스에서 갱신 가능한 서명 피드를 채택하는 별도 승인이 필요하다. 기존 beta.23 실행본으로 이 조건을 구현할 수 없다.

## 실제 자동 검증

기존 서명된 초안 매니페스트를 제품 검증기로 읽었다. 서명 만료 직전 수락, **2027-01-14 18:44:29 KST** 만료 경계 거부, beta.23 설치 앱의 동일 버전 매니페스트 조회 생략, 만료 시각의 홈페이지 설치형·Portable 유지가 PASS다. 변경 없는 제품 UpdateService가 같은 시각에 새 서명의 더 높은 버전을 발견하는 흐름은 격리 합성 서명으로 PASS다. 실제 운영 후속 버전은 생성하지 않았다.

## 최종 공개 승인 조건

- GitHub 설정에서 immutable 게시 활성화를 확인한다. 설정 API의 응답은 HTTP 403이었다. 기존 immutable 릴리스는 확인했으며 새 릴리스 설정의 증거로 대체하지 않았다.
- Vercel 프로젝트 `bogunon-desk-web`과 등록 도메인 `bogunon-desk-web.vercel.app`을 확인했다. 조회 시 `live=false`이며 최근 READY 배포는 Preview였다. 공식 Production 도메인으로 이 주소를 채택하는지 출시 승인에서 확정한다.
- 연속 수행 순서는 승인 홈페이지 Production 반영, 공식 초안 공개 및 업데이트 카탈로그 활성화, 비로그인 실제 파일 다운로드·전체 해시·서명·홈페이지 링크 자동 검증이다. 기존 수다리 수락 증거와 제품 서명 계약을 이용한다. 공개 후 읽기 전용 검사는 `scripts/qa/beta23-release-gate.mjs public <공식 HTTPS /download URL>`을 사용한다.

공개 Release, 운영 업데이트 및 홈페이지 Production 반영은 HOLD다.
