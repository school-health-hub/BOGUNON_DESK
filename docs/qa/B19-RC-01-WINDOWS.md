# beta.19 Windows RC01 설치 및 수동 검수

## 설치 파일 받기

[암호화 RC Artifact](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49186383963/artifacts/16707075877)를 승인된 검수 계정으로 받는다. 이 ZIP 안의 `candidates.zip.bogc`에 NSIS와 Portable이 함께 있다. 기존 비공개 전달 경로로 암호를 받은 검수자만 격리된 Windows 계정에서 복원한다. Artifact 만료는 2027-01-13 09:45:49 KST다. 원본 Artifact ZIP의 SHA-256은 `1668a85935c4a5fda0a6b0addc04ed90b145f9d204cb832c48a1bf20ec9e4c12`이다.

압축을 푼 뒤 저장소 루트에서 아래 명령을 사용한다. 기존 승인 암호는 검수 세션의 `BOGUNON_GOOGLE_PRODUCT_ARTIFACT_PASSPHRASE`에 보안 입력 방식으로 제공한다. `$envelope`는 내려받은 Artifact를 푼 실제 폴더로 설정한다. 비어 있는 격리 작업 폴더를 사용한다.

```powershell
$hash = ((Get-Content (Join-Path $envelope 'ENCRYPTED-SHA256SUMS.txt') -Raw).Trim() -split '\s+')[0]
node scripts/qa/google-oauth-stream-decrypt-01.mjs (Join-Path $envelope 'candidates.zip.bogc') .\candidates.zip "--expected-sha256=$hash"
if ($LASTEXITCODE -ne 0) { throw '암호화 파일 인증 실패' }
Expand-Archive .\candidates.zip .\rc01-files
Get-FileHash .\rc01-files\*.exe -Algorithm SHA256
```

| 파일 | 바이트 | SHA-256 |
|---|---:|---|
| BOGUNON-DESK-Setup-2.0.0-beta.19-x64.exe | 223772199 | 7B448EA94342F02E2727EE1FA2A6F59F58DC4EF4E7FBE600919D57FFFBA6D2E3 |
| BOGUNON-DESK-2.0.0-beta.19-win-x64.exe | 204605172 | 59F8990458F4811D06E540CE40A6956369305AE0568C8EF0519402CD4ACE39FD |

두 실행본의 Authenticode 상태는 NotSigned다. 업데이트 매니페스트를 서명하거나 송출하지 않았다. 기존 내장 공개키는 패키지 검사에서 대조했다. 조직 정책이 실행을 차단하면 차단 내용을 기록하고 종료한다.

## 실제 업무 확인

1. 기존 설치본이 없는 오프라인 VM 스냅샷 또는 격리된 시험 PC를 사용한다. Windows 로컬 GUI는 C: 10 GiB, F: 30 GiB, 가용 RAM 4 GiB 이상에서 시작한다. NSIS와 Portable은 별개 스냅샷에서 검사한다. 사용자 PC의 기존 프로그램이나 자료를 제거하지 않는다.
2. 초기 설정을 마치고 합성 일정·할 일·메모 각 1개와 수다리 알림·위치 설정을 기록한다. 앱이 제공하는 종료 메뉴로 나간 뒤 다시 열어 값과 글자 표시를 확인한다. Google Calendar와 BOGUNON은 연결 화면까지만 확인한다. DESK17은 비활성으로 둔다.
3. 수다리 기본 화면의 빠른 업무 4개와 내부 스크롤 0을 확인한다. 360×456 CSS px 기준과 실제 디스플레이 배율을 구분한다. 100%·125%·150% OS DPI, 가장자리·작업표시줄·두 번째 모니터에서 Dock 가림과 LOW 한글 표시를 캡처한다. 전체 스킬 7종과 HOLD 2종, 실행 기록 분리를 확인한다.
4. 수다리와 독립 LOW 작성창에 서로 다른 합성 문장을 입력한다. 종료를 거절하고 두 입력을 확인한다. 한 창만 승인한 후 다른 창에서 거절하는 경우를 반복한다. 저장 중 종료·신규 요청 차단·늦은 응답 폐기·업데이트 실패 복원은 승인된 격리 실패 주입 경로에서만 재현하고, 해당 경로가 없으면 NOT RUN으로 기록한다.
5. 공문·소식지·품의·Finder·Inventory·Finance·생활기록부 화면을 연다. 소식지는 합성 프로젝트와 원본 Scene 사본을 사용한다. PNG 두 버전을 등록하고 첫 버전 복원·승인 후 PNG와 PDF를 열어 출력물 및 원본 Scene 상태를 확인한다.

## beta.18로 복귀

검수 전 VM 스냅샷을 복원하는 방법이 우선이다. beta.18 기존 환경은 별도 보존한다. 별도 검수 PC에서 되돌려야 한다면 먼저 앱을 정상 종료하고 RC 프로필과 검수 출력 사본을 보존한다. 승인된 기존 beta.18 설치본과 **beta.18 시점의 프로필 백업**을 격리 경로에 복원한다. beta.19 프로필로 직접 다운그레이드하는 호환성은 미검증이다. 백업이 없으면 운영 프로필에 덮어쓰지 말고 중지한다.

## 제작 및 검수 기록

| 항목 | 기록 |
|---|---|
| RC 브랜치 | release/beta19-rc01 |
| 통합 기준 | ffbe1addd2c64b4c5d580d03404727e88602a415 |
| 동결 제품 | 3bdc5cf39193b5ea5f2d33f925ed4942fe7c8152 |
| 패키징 Source · 설치본 내장 SHA | 7fd3ddc6b2f87a73712c63d7e87dedc4e63c1356 |
| 제작 워크플로 Source | bce64a21dadea6ebfa83900573ac33d298a33ff4 |
| 제작 환경 | GitHub-hosted windows-2025, Node 24, 잠금 파일 의존성, Electron production build 1회, electron-builder x64 NSIS 및 Portable |
| 제품 변경 범위 | electron-p0/package.json 버전 및 electron-p0/builder.json 런타임 프로토콜 포함 목록 |
| 제작 결과 | 두 파일 제작·패키지 내용 검사·암호화 보존 성공. 창 닫기 후 10초 내 프로세스 종료 확인 실패로 제작 워크플로 전체는 failure |
| 설치 및 재실행 | 별도 Windows runner에서 SHA가 같은 NSIS를 설치. production Main·Preload·Renderer 실행 및 재시작 PASS. 앱 버전 및 내장 Source 확인. 검수 프로세스 정리 후 잔여 0 |
| 자료 보존 | 설치본의 IPC로 저장한 합성 일정·할 일·메모·Finance·위젯·화면 설정·Dock이 재시작 후 모두 일치. Windows safeStorage로 암호화한 합성값 복호화 성공. 운영 계정 이전은 미검수 |
| 소식지 | 설치본 ASAR의 저장 모듈에서 합성 이미지 2개 등록, 첫 버전 복원·승인. 출력 PNG 507바이트는 첫 이미지와 동일. PDF 1,111바이트는 파서에서 1쪽 확인 |
| Windows 수동 확인 필요 | Portable 직접 실행, 사용자 메뉴를 통한 정상 종료, 기존 beta.18 프로필에서의 업그레이드, 수다리·LOW·다중 창 D01/D02/C01, 실제 OS 배율별 배치, 복수 모니터, Dock 높이, 한글 글리프, 소식지 GUI·Scene 및 저장 대화상자, 계정 연결 화면 |
| HOLD | 실제 AI, 운영 계정·DB, 모바일 운영 활성화, 운영 NSIS 업데이트, 공개 Release |

설치·재시작 검수는 단일 모니터 1024×768, 작업 영역 1024×720, OS 배율 100%에서 수행했다. 실제 설치본을 Playwright로 실행하고 합성 프로필에 온보딩 완료 값을 미리 설정했다. 초기 설정 마법사는 별도 새 프로필에서 확인했다. 사용자 메뉴 종료는 미확인이다. 기존 통합 단계 결과는 별도 근거로 유지한다.

[제작 로그](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49186383963) · [설치 및 재시작 로그](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49187255665) · [실제 설치 화면 및 소식지 PNG/PDF](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49187255665/artifacts/16706248957)

설치 검수 Artifact 16706248957은 2027-01-13 09:49:00 KST에 만료된다. 같은 복호화 도구와 기존 승인 암호를 사용하되 입력 파일은 qa.zip.bogc다. 설치 및 재시작 화면은 installed-seed.png, installed-restart.png다. 소식지 출력의 SHA-256은 PNG bbffa9a30a3de9b3cd275a25040970341d04b8210b6923d579636cab1de3878b, PDF 23b441b3c299da6d22f715796acbca0df258a43d20f51d7d10b0b39846421428이다.

## 첫 실행에서 확인할 항목

초기 검사에서는 시작 안내 화면을 캡처하고 다음 버튼 세 번과 시작 버튼을 눌렀다. 수다리는 새 프로필에서 기본 비활성이어서 메뉴 표시를 초기 설정 성공 조건으로 사용한 검사는 유효하지 않다. 수동 검수 시 바탕화면의 **수다리 설정 → 수다리 사용**을 먼저 선택한다.

[첫 실행 실제 화면 Artifact 16707172263](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49187939876/artifacts/16707172263)는 2027-01-13 09:54:46 KST까지 제공된다. 암호화된 qa.zip.bogc 안에 onboarding.png가 있다.

새 프로필의 후속 검사에서 4단계 안내 완료 후 실제 Desktop Palette 렌더링을 확인했다(PASS). 온보딩 완료 화면과 바탕화면 화면을 보존했다. [Windows 바탕화면 및 초기 설정 캡처](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49188430613/artifacts/16707182639) · 만료 2027-01-13 09:59:11 KST.

수다리 사용을 선택한 뒤 저장된 설정을 확인한 최종 검사에서 기본 패널은 **360×456 CSS px, 내부 스크롤 0**, 빠른 업무는 **오늘의 업무·문서 작성·공문 정리·할 일 등록** 4개였다. 실제 설치본에서 온보딩 및 컴팩트 패널 PASS. [최종 Windows 수다리 캡처와 측정값](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49188654353/artifacts/16706734234) · 만료 2027-01-13 10:01:33 KST.

## 기존 업무 도구 화면

실제 설치본의 Dock에서 업무 도구를 열어 공문작업실, 보건소식지 제작소, 교육영상 찾기, 물품관리, MY FINANCE, 생활기록부 도우미의 화면 표시와 내부 텍스트를 확인했다. 6개 화면 캡처와 개별 결과 JSON을 보존했다. 이 실행의 검수 프로세스가 제한 시간 안에 끝나지 않아 작업 전체 결과는 timeout이다. 개별 화면 표시 결과만 사용한다. [업무 도구 실화면 Artifact 16707467424](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49188329403/artifacts/16707467424) · 만료 2027-01-13 10:02:24 KST.

## 검수 판정

검수 실행본 제작 및 암호화 전달 완료. 실제 Windows 전체 제품 수락은 보류한다. 새 Windows 검사와 기존 Linux Host 검사는 합산하지 않는다. 미검수 항목은 위 수동 절차로 인계한다. 현재 사용자 PC의 활성 체크아웃은 선행 3커밋과 src-tauri/Cargo.toml 수정 상태를 유지한다.

실제 Windows에서 확인한 배율은 100% 한 조건이다. 125%·150% OS 배율과 다중 모니터는 단일 가상 디스플레이 runner에서 NOT RUN이다. 설치본에는 전송 지연, 저장 지연, 업데이트 실패를 주입하는 검수 전용 경로를 추가하지 않았다. 저장 중 종료·늦은 응답·업데이트 실패 복원은 기존 C01 근거와 별도로 Windows에서 NOT RUN이다. 수다리 및 LOW 두 창의 미저장 입력과 종료 취소는 Windows 수동 검수 항목이다. 사용자 메뉴를 통한 정상 종료와 자동화 프로세스 정리 결과는 별도로 판정한다.

품의 도우미는 독립 검수에서 실제 대화상자의 접근성 이름을 기준으로 다시 열고 닫았다. 화면 표시 PASS, 작업 전체 success. [품의 도우미 실행 화면 Artifact 16706749914](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49189070458/artifacts/16706749914) · 만료 2027-01-13 10:04:52 KST.
