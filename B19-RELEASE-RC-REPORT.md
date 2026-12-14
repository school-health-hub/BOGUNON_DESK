# B19-RELEASE-RC

| 입력 | 고정 값 |
|---|---|
| 제품 Source | `582ffe319b3b03c6266d92c2128ec4ade6ad8f21` |
| 최종 통합 QA Source | `89de8311d373736c91ad45fe690c7cac295bdee1` |
| 인계 기준 HEAD | `37728d9476a19bbdc944dda8b4853b7e3cb9a4af` |
| Windows 패키징 workflow SHA | `0b815a905e0481d249750a31f0a7c5865e76356f` |
| AUTO-QA-01 | `03209da72e54764501bfcf6e83add732237a284a` |
| 원격 RC 브랜치 | `release/beta19-final-rc` |

제품 Source와 인계 기준 사이의 변경은 QA workflow, 합성 수다리 QA 코드 및 두 인계 문서다. 패키징 job은 별도 체크아웃에서 제품 Source를 고정했다. 기존 Guardian 기준인 가용 RAM 4 GiB 및 드라이브 여유 10 GiB, 잠금 의존성과 SheetJS 출처, 승인 native helper 다섯 개의 출처를 재사용했다. [패키징 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49209553777) · [통합 자동 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49208737595)

## 배포 버전과 업데이트

고정 소스의 제품 버전은 `2.0.0-beta.19`다. 기존 RC01과 내장 버전이 같으므로 비공개 검수에서는 Source와 EXE SHA-256으로 후보를 구분한다. 기존 업데이트 계약은 같은 SemVer를 현재 버전으로 처리한다. 기존 beta.19 시험 사용자에게 이 후보를 업데이트로 제공하는 배포에는 단조 증가하는 버전을 별도 확정해야 한다. 최초 공개 beta.19를 선택하는 경우에도 승인 후 한 개의 고정 해시 세트만 태그와 서명 manifest에 귀속한다. 공개 태그, 운영 피드 또는 인증서를 변경하지 않았다.

고정 배포 설정은 GitHub Release 카탈로그를 사용한다. 비공개 검수 Artifact는 제품이 조회하는 업데이트 채널과 분리되어 있다. 운영 카탈로그 발행, 제품 내장 피드 교체, 운영 서명키의 새로운 사용 경로를 만들지 않는다. Windows의 업데이트 모듈 검정, 실제 NSIS 인플레이스 설치 검정, 고정 제품의 자동 다운로드·업데이터 설치는 서로 별개로 판정한다.

## 승인 후 최소 실연동 범위

- 일반 Google 테스트 계정 한 개에서 동의와 읽기, 합성 일정 한 건의 생성·수정·삭제, 재시작 및 연결 해제를 한 세션에서 확인한다. BOGUNON 연결 상태와 토큰 보호를 함께 확인한다.
- 수다리는 별도 사용·비용 승인 후 개인정보 없는 메신저 문장 작성과 문장 다듬기를 각각 한 번 검정한다. 감사 증거에는 입력·응답의 개인정보와 인증값을 남기지 않는다.
- Windows 물리 다중 모니터, 로그인 자동 시작과 다른 실제 OS DPI는 직접 관측 전까지 미실행이다.

## 패키징 결과 — PASS

Windows x64 NSIS와 Portable을 한 번 생성했다. 각각에서 추출한 내장 ASAR, 빌드 SHA 및 버전, 승인 Google Desktop OAuth 설정과 Scope, 수다리 projection CJS, 기존 업무 도구 및 native helper, Ed25519 공개키를 대조했다. 암호화 후 인증 복호화로 복원한 ZIP이 원본과 동일했다. Cloud 로컬 CLI에서는 저장소 서비스의 HTTP 403으로 다운로드하지 못했다. 별도 GitHub Windows Runner의 다운로드·복원 판정은 아래 Windows 검수 결과에 기록한다.

- [최종 암호화 후보 Artifact 16716457837](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49209553777/artifacts/16716457837)
- GitHub 외부 ZIP SHA-256 `dd269debe03d2e94086dbd160986b12fd1be851098d99bcce50bf37b7b3cc954`
- 만료 2027-01-13 13:11 KST

| EXE | SHA-256 | Authenticode |
|---|---|---|
| BOGUNON-DESK-Setup-2.0.0-beta.19-x64.exe | `312282049E43444373978B7ECB5656741A2F50663D49D3D6B09F8F613ACA6F17` | NotSigned |
| BOGUNON-DESK-2.0.0-beta.19-win-x64.exe | `899B15CE03991155A2E3BC77725B17B668DBEF23B400CBFF4B6537DA8067FB3E` | NotSigned |

암호화 payload `candidates.zip.bogc`의 SHA-256은 `ECBF91E32E4762098F31AF11139F3DC5907E8DF893EEE4089EDCDDD9D5D79A53`이다. 별도 Windows Runner의 GitHub Artifact 다운로드, 인증 복호화, 두 EXE 영수증 대조는 PASS다. 이는 Cloud 로컬 HTTP 403과 별개다. [독립 다운로드 및 SHA·서명 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49210314542/job/151389135612)

최초 Windows 검사에서 실제 NSIS 설치·최초 안내 완료·Palette 표시, Portable 실행, 올바른 내장 Source와 격리 프로필을 확인했다. 정상·손상 PDF를 실제 설치본의 Record helper로 처리해 원본이 보존됐다. 서명 manifest·해시·변조 거부·종료 보호를 포함한 Windows 업데이트 모듈 검사도 통과했다. 최초 자동 검사에서 Chromium 문서 visibility를 사용한 숨김 검사는 타임아웃했다. 실제 HWND 확인으로 검수기를 수정했다. 이전 버전 호환 검사에는 누락된 QA 프로필 UUID를 추가했다. 이 작업은 제품 Source와 패키지 바이트를 변경하지 않았다.

## Windows 호환 및 검수 결과

| 범위 | 판정 | 확인 내용 |
|---|---|---|
| NSIS 신규 프로필 | PASS | 실제 설치, 시작 안내 완료, Palette 표출, 일반 HWND 숨김, 정상 종료 및 잔여 0 |
| Portable | PASS | 실제 실행·재실행, legacy window 모드에서 Palette 전환, 프리셋 4종 viewport 및 그리드, 위젯 프로필과 합성 메모·Wide 복원, 두 차례 정상 종료 및 잔여 0 |
| beta.18 → 최종 beta.19 인플레이스 NSIS | PASS | 승인된 beta.18에서 합성 프로필 생성 후 동일 설치 경로에 최종 NSIS 설치. 일정·할 일·메모·Finance·위젯·외관·Dock 해시 일치, 합성 DPAPI 복호화, Palette 전환, 잔여 0 |
| 생활기록부 | PARTIAL | 정상·손상 PDF의 실제 패키징 helper 검사는 PASS. 나머지 문서 형식의 Windows GUI 종단은 NOT RUN |
| 실제 자동 업데이트 | BLOCKED / 모듈 PASS | 동일 후보의 인플레이스 NSIS 설치는 PASS. 고정 제품은 운영 GitHub 카탈로그를 사용하므로, 현 승인 범위의 비공개 Artifact만으로 운영 공개키 서명의 manifest 수신부터 자동 설치까지 실행할 수 없다. 정상·잘못된 서명, 파일 무결성, 변조 및 종료 보호 모듈은 합성 채널로 확인했다 |
| 실제 Google Calendar·AI | NOT RUN | 승인 OAuth 설정 내장 검사는 PASS. 실계정 동의·일정 조작 및 유료 가능 호출은 별도 승인 대기 |

Native 검수의 관측 환경은 단일 1024×768 화면, 작업영역 1024×720, OS 100%다. Compact·Standard·Wide·Full에서 관측한 viewport 폭은 410·563·768·768 px이고, 그리드는 378·531·736·736 px다. 설정된 아이콘 보호 25%가 Full을 제한한다. 다른 실제 DPI, 물리 다중 모니터, 로그인 자동 시작은 확인하지 않았다.

[NSIS 첫 실행 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49210916927/artifacts/16716108353) · [Portable 실행 화면 및 측정](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49210916927/artifacts/16716812759) · [beta.18 인플레이스 및 7종 비교](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49211039731/artifacts/16717055489). GitHub Connector에서도 암호화 후보 ZIP 다운로드가 성공했다.

Palette 시작 실패의 실제 Windows 오류 대화상자에서 재시도 후 Palette 복구와 정상 종료, 별도 프로필에서 종료 선택 후 정상 종료를 확인했다. [Windows 실패 복구](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49211657105) · [복구 결과](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49211657105/artifacts/16717350603)

## 공식 앱 origin 호환성

추가 승인된 제품 변경은 `feaee2d0c38807306049f6e9d0bec21b698ad9a6`에 고정했다. 기존 패키지에는 이 변경이 들어 있지 않다. 운영 호스트가 307 리디렉션 중이라는 제공된 조사 결과를 반영해 운영 API, 기존 웹 열기 링크, redirect 거부 및 기본 OFF를 유지했다. 이번에는 패키지를 다시 만들지 않았다. [DESK17·DESK20 공동 인계](DESK17-DESK20-ORIGIN-HANDOFF.md)

## 최종 출시 판단

[설정·업무창 집중 Windows 재검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49212029388)가 PASS다. 실제 NSIS 실행본에서 내부 설정창과 공문작업실을 열고 닫았다. 독립 수다리 창의 연결 전 입력 차단, 중복 실행 반환, 첫 업무 창의 닫기 승인 뒤 두 번째 창의 취소에 따른 두 초안 보존, 정상 종료와 잔여 0개를 확인했다. [실행 캡처와 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49212029388/artifacts/16716324054)

- **PARTIAL** — 수다리의 실제 Windows 표시와 연결 전 경계는 PASS다. 결과 복사·취소·오류·재시도는 기존 합성 Electron 증거를 재사용한다. 최종 Windows 실행본의 실제 AI 응답은 미실행이다.
- **NOT RUN** — Windows 알림 영역 트레이 조작, 물리 다중 모니터, 다른 OS DPI, Windows 로그인 자동 시작, 별도 사람의 한글 글리프 판정. 실제 GUI 캡처는 Artifact에 보존했다.
- **BLOCKED** — 운영 카탈로그를 변경하지 않는 현재 조건에서 실제 제품의 자동 업데이트 종단과 같은 버전 RC01에서의 버전 강제 전환. 인플레이스 설치와 모듈은 위 판정을 따른다.
- **HOLD** — 이 두 EXE는 한 번 만든 암호화 검수 후보로 확정했다. 공개 전에는 동일 버전 사용자의 버전 이관 정책과 `NotSigned` 상태를 검토하고, 승인된 Google Calendar·AI 및 실제 자동 업데이트 잔여 항목을 판정한다. 공식 origin 추가분을 배포본에 포함하기로 결정하면 새 제품 SHA로 패키징해야 한다. 현재 운영은 기존 주소를 유지한다.

제품 출시 차단 결함을 이유로 기존 EXE를 교체하지 않았다. 검수기에서 수정한 항목은 Chromium visibility 대신 실제 HWND 조회, 설정 복귀의 실제 창 닫기, Windows PowerShell 호환성 및 호환 검수 프로필 UUID다. 공식 도메인 호환성은 별도 승인 범위의 제품 변경이다.
