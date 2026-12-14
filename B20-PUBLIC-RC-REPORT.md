# B20-PUBLIC-RC · BOGUNON DESK 2.0

## 고정 입력

| 구분 | SHA / 값 |
|---|---|
| 공식 origin 반영 기준 | `feaee2d0c38807306049f6e9d0bec21b698ad9a6` |
| 내장 제품 Source | `43aa2470bcf2f5a4c1a0cf9213bd96a7cb8872f7` |
| 패키징 workflow SHA | `18aee04bc866ccb23f247ad699e25ecaf68b5b20` |
| 공개 후보 버전 | `2.0.0-beta.20` |
| 후보 브랜치 | `release/beta20-public-rc` |
| 보존 beta.19 HEAD | `2617dfff5055d052c173def6b86e5255b69bc123` |

제품 Source에서 기준 대비 수정한 파일은 `electron-p0/package.json` 한 개이며 버전만 변경했다. 제품 UI 명칭은 BOGUNON DESK 2.0이다. NSIS 인플레이스 호환을 위해 기존 설치 ID, 실행 파일 이름과 프로필 경로를 유지했다. 공식 origin 검증은 정확한 `https://app.bogunon.com`과 기존 Vercel 호환 규칙을 사용한다. 기존 운영 통신 주소, 리디렉션 거부, DESK17 기본 OFF 및 서명 공개키·업데이트 피드는 유지한다. 공식 호스트에서 API가 리디렉션 없이 직접 응답하기 전에는 운영 주소를 바꾸지 않는다. [공식 origin 기존 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49211960251) · [beta.19 보존 보고서](https://github.com/school-health-hub/BOGUNON_DESK/blob/2617dfff5055d052c173def6b86e5255b69bc123/B19-RELEASE-RC-REPORT.md)

[Windows 패키징](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49212658218) · [독립 다운로드 및 Windows 집중 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49212876020)

## 공개 및 운영 업데이트 순서

1. 암호화 후보에서 추출한 NSIS·Portable의 해시와 내장 Source를 고정한다. 기존 운영용 Ed25519 개인키는 승인된 보호 경로에서만 사용한다. 실제 NSIS의 해시·바이트 길이·정확한 beta.20 태그 URL을 manifest에 묶고, 기존 공개키로 로컬 검증한다. Authenticode 상태는 별도로 수락한다.
2. 동일 후보로 격리 Windows 자동 검수와 아래의 최소 실연동을 마친다. 운영 서명 manifest 초안과 후보 파일을 공개 카탈로그에 노출하지 않은 채 확인한다.
3. 별도 공개 승인을 받은 뒤 기존 카탈로그의 정확한 `v2.0.0-beta.20` 릴리스에 확인된 바이트와 서명 manifest를 게시한다. 제품이 조회하는 카탈로그에는 공개 시점에 처음 노출된다. 직후 승인된 시험용 이전 실행본으로 실제 자동 다운로드·해시 검증·설치·재실행과 자료 보존을 확인한다. 운영 카탈로그에 올리기 전의 검수 상태를 실제 공개 채널 전체 PASS로 기록하지 않는다.

## 최종 출시 체크리스트

- [x] 운영 주소, 기존 서명 공개키, 업데이트 검증 코드 및 DESK17 기본 OFF 유지
- [x] beta.1~beta.19보다 beta.20이 높고 동일 버전은 같음을 제품 비교 함수로 확인
- [ ] 운영 Ed25519 키로 생성한 beta.20 manifest와 공개 채널 실제 자동 업데이트
- [ ] 승인된 일반 Google 테스트 계정의 연결·동의, 합성 일정 한 건 조회·등록·수정·삭제, 재시작 후 연결 유지 및 연결 해제. 기존 BOGUNON 계정 상태와 Google 연결 상태도 함께 확인
- [ ] 비용·외부 전송 승인 후 동일 후보에서 개인정보 없는 메신저 문구 한 번 작성, 해당 응답을 바탕으로 문장 다듬기 한 번, 최종 결과 복사
- [ ] 최종 수락 후에만 공개 Release, 홈페이지 다운로드 및 운영 업데이트 진행

물리 다중 모니터, 실제 추가 DPI와 로그인 자동 시작은 직접 관측한 경우에만 기록한다. 실연동을 위해 다시 패키징하지 않는다.

## Windows 패키징 — PASS

Windows x64 NSIS와 Portable 한 세트를 생성했다. Guardian은 GitHub-hosted Windows에서 가용 RAM 4 GiB 및 디스크 여유 10 GiB를 요구했다. SheetJS 고정 잠금과 기존 native helper 다섯 개의 재사용·해시 검사가 통과했다. 공식 origin 관련 제품 집중 회귀 18개가 통과했다. 두 실행본에서 내장 Source, beta.20 버전, 승인 Google Desktop OAuth와 Scope, 수다리 projection CJS, DESK17 기본 OFF, 기존 업데이트 키를 각각 확인했다.

| 파일 | SHA-256 | Authenticode |
|---|---|---|
| BOGUNON-DESK-Setup-2.0.0-beta.20-x64.exe | `6D4261345F65171C3753D9871029F817EDCFE53BFBE0C4B239D35F17CCF989A6` | NotSigned |
| BOGUNON-DESK-2.0.0-beta.20-win-x64.exe | `251924A2EA5CE4B72A845AF1945D2F8C2339B2BBBBF667FAA7F6EB56F4938238` | NotSigned |

- [암호화 Artifact 16717917152](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49212658218/artifacts/16717917152) · **2027-01-13 13:35 KST** 만료
- GitHub Artifact 외부 ZIP SHA-256 `d1872c9ac71e2453fbdbdf2a656c92e4b03d10b00644c02c1a098c34860311d5`
- `candidates.zip.bogc` SHA-256 `1960BE1A9D84F74238562ECBF2CD986F91AA30C242D7E1868BFA1A249FB13CBF`
- 패키징 Runner에서 암호화와 인증 복호화를 수행해 복원 ZIP과 원본 ZIP의 SHA-256 일치를 확인했다. 이 Cloud의 직접 CLI 다운로드에는 저장소 서비스가 HTTP 403을 반환했다.

복원 시 Artifact의 `ENCRYPTED-SHA256SUMS.txt` 값을 `scripts/qa/google-oauth-stream-decrypt-01.mjs`의 `--expected-sha256`에 전달하고 기존 승인 암호를 보호된 환경에서 입력한다. 두 EXE는 `SHA256SUMS.txt`와 대조한다.

## 독립 Windows 검수 — PASS

GitHub Connector의 Artifact ZIP 다운로드가 성공했다. 별도 Windows Runner에서 같은 Artifact를 내려받아 암호문을 인증·복호화하고 각 EXE의 해시와 내장 Source 영수증을 대조했다.

| 범위 | 결과 |
|---|---|
| Portable | 실제 beta.20 실행, 버전·Source·프로필 확인, Palette 표시, 일반 Dashboard 미노출, DESK17 기본 OFF, 사용자 메뉴 정상 종료 및 잔여 프로세스 0 |
| 인플레이스 NSIS | 실제 beta.19 설치 경로에 beta.20을 설치하고 동일한 격리 프로필로 재실행. 일정·할 일·메모·Finance·위젯·외관·Dock·수다리 설정·DESK17 OFF·계정 상태 10개 비교 일치. 합성 DPAPI 복호화와 종료 후 잔여 프로세스 0 |
| 업데이트 모듈 | beta.1~beta.19에서 beta.20으로 버전 상승 가능. 정확한 beta.20 NSIS 크기·해시와 URL을 사용한 격리 Ed25519 manifest 수락. 운영 공개키로는 테스트 서명을 거부했으며, 변조 해시·잘못된 서명·다운그레이드 거부, 다운로드 및 종료 보호 검사 통과 |
| 실제 자동 다운로드·업데이트 | NOT RUN. 운영용 beta.20 Ed25519 manifest는 생성·게시하지 않았다. 실제 인플레이스 NSIS PASS를 운영 자동 업데이트 PASS로 계산하지 않는다 |
| 실제 Google 및 AI | NOT RUN. 승인 설정 내장 및 격리 상태를 확인했다. 테스트 계정 동의, 실제 Calendar CRUD 및 실제 AI 호출은 별도 승인 대기 |

Windows 관측 환경은 단일 1024×768 화면, 작업 영역 1024×720 및 100% OS 배율이다. 실제 계정 토큰 복원·사용, 물리 다중 모니터, 고배율 및 로그인 자동 시작은 미검수다. B19 제품 검수는 이전 범위에서 유효하며 이번 버전 변경 때문에 업무 도구 전수 검사를 반복하지 않았다. [Portable 화면·검수 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49212876020/artifacts/16717817698) · [NSIS 인플레이스 화면·보존 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49212876020/artifacts/16717672096)

**판정 — 공개 검수 후보 확정, 공개 출시 HOLD.** 설치 자산과 해시를 고정했다. 기존 beta.19 브랜치·Artifact를 보존했으며 운영 DB, 피드·카탈로그, 홈페이지, 공개 Release 및 실제 인증·AI 호출에 변경을 가하지 않았다.
