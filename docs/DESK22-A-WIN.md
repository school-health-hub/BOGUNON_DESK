# DESK22-A-WIN — Windows 기술 검증

상태: **완료 / 종합 PARTIAL 유지**. 이 문서는 제품 통합 승인이 아니라 Windows 전용 기술 검증 결과다.

최종 증거는 [GitHub Actions run 49676632203](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49676632203)이다. 실행 SHA는 `c40bb333733c06d8df1e9832efc8df140e8fb2d3`, 성공 시간은 1분 42초다. 14일 evidence artifact의 ID는 `16943557348`, 업로드 ZIP SHA-256은 `95cb6e02840a6e7455819ee648f3aa09fecfa181f093bfd8733919c11fa7a3c0`이다.

## 제품 기준선 정정

DESK22-A-WIN-02 승인에 따라 현재 제품 기준선은 공개 `v2.0.0-beta.24`, source `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`이다. 실제 제품은 `electron-p0/`이고 `electron-p0/builder.json`으로 Electron Portable·NSIS x64를 패키징한다. 저장소 루트의 구형 Tauri `package.json`과 `src-tauri/`는 현재 공개 제품 아키텍처의 근거로 사용하지 않는다.

아래의 이전 “BOGUNON DESK는 Tauri이므로 Electron 재사용 불가” 판단과 Rust/Tauri adapter 계획은 철회한다. 최종 정정 검증 증거는 [GitHub Actions run 49678449460](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49678449460)이다. 실행 SHA `4fade101cdf8d1534d703afb6a746f8e33d44c8b`, artifact ID `16945360258`, artifact SHA-256 `72c72cd76c8a18bbe653a37d368f85e5ad21529f4c58947a8ebfcb5803231483`다.

## 고정 입력

- 공식 저장소: `pblsketch/ieumoffice`
- 공식 릴리스: `v0.14.2`
- 고정 소스 커밋: `bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91`
- Windows 설치 파일: `IeumOffice-Setup-0.14.2.exe`
- 설치 파일 SHA-256: `f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487`

GitHub 릴리스 API의 asset digest와 실제 내려받은 파일 전체의 SHA-256이 모두 위 값과 일치해야 실행한다. 태그가 다른 커밋을 가리켜도 즉시 중단한다.

## 검증 경계

수동 실행 전용 workflow `.github/workflows/desk22-a-win.yml`은 검토한 QA 커밋의 40자리 SHA가 현재 실행 SHA와 일치할 때만 `windows-latest`에서 돈다. 합성 Markdown과 실행 중 생성한 HWP/HWPX/PDF만 사용하며 결과물은 14일 보관 evidence artifact로만 올린다.

제품 소스, 공개 beta, 운영 DB, 홈페이지, 공식 Release, updater는 변경하지 않는다. 한컴오피스 자동화 환경이 없으면 교차 호환성은 `NOT RUN`이다.

## 판정 원칙

- `PASS`: 해당 Windows runner에서 실제 실행해 확인했다.
- `LIMITATION`: 기능은 실행됐거나 조사됐지만 배포 승인에 영향을 주는 제약이 있다.
- `FAIL`: 실제 실행이 요구사항을 만족하지 못했다.
- `NOT RUN`: 지원 선언과 실제 검증을 분리하기 위해 실행하지 않은 항목이다.

Authenticode가 유효하지 않아도 사실을 보존하기 위해 전체 하네스는 계속 진행하지만 결과는 `LIMITATION`으로 남긴다. HWP/HWPX 생성·읽기·사본 편집·원본 해시·손상 거부·허용 루트·오프라인 처리 같은 핵심 검증 실패는 workflow 자체를 실패시킨다.

## 방식 비교 기준

| 방식 | 이번 검증에서 측정하는 값 | 통합 전제 |
| --- | --- | --- |
| A. 공식 Windows 설치판 CLI | installer와 설치 트리 전체 크기, CLI 존재 및 동작 | 사용자 PC에 이음오피스 전체 설치 필요 |
| B. 고정 Source headless CLI | 고정 소스와 빌드 계약, CLI/의존 파일 목록 | 별도 재배포·라이선스·Windows 빌드 재현 승인이 필요 |
| C. Electron 런타임 재사용 | beta.24의 실제 Electron 실행 파일로 CLI·WASM subset 실행 | Node/Electron/ABI, 오프라인 실행, Portable·NSIS 리소스 배치를 실제 검증해야 함 |

설치판 CLI는 `IeumOffice.exe`를 `ELECTRON_RUN_AS_NODE=1`로 실행한다. 따라서 A의 기능 검증과 C의 기술 근거가 겹치지만, A는 전체 프로그램 설치 방식이고 C는 런타임과 핵심 payload만 분리 재사용할 수 있는지의 판단이다. Linux CLI 용량은 Windows 크기 근거로 사용하지 않는다.

## 실제 Windows 결과

| 항목 | 판정 | 실제 결과 |
| --- | --- | --- |
| 공식 Release와 고정 Source | PASS | `v0.14.2`, 태그 커밋 `bf5ebf…`; 태그와 asset metadata를 API로 재확인 |
| 설치 파일 전체 SHA-256 | PASS | `f5a19210…e5a487`, 292,485,126 bytes |
| Authenticode | LIMITATION | `NotSigned` |
| 공식 설치판 CLI | PASS | `resources/cli/genoffice.cjs`를 설치된 `IeumOffice.exe`의 Node mode로 실행, `ieumoffice 0.14.2` |
| HWP/HWPX 생성 | PASS | 한글·공백 경로에서 HWP 13,824 bytes, HWPX 8,554 bytes 생성 |
| 재열기·한글·표 | PASS | 제목, 본문, `흐르는 물에 30초`, `보건실` 표 셀을 두 형식에서 재확인 |
| HWPX 사본 편집 | PASS | `보건실` → `학교 보건실`, 편집본 재열기 성공 |
| 원본 무결성 | PASS | 전후 SHA-256 `e88aa224…a8ced8` 유지; 편집본은 `f86c8ed1…c5a6d` |
| 손상 문서 거부 | PASS | 잘린 HWPX를 exit code 2로 거부 |
| 허용 경로 밖 접근 차단 | PASS | `GENOFFICE_ALLOWED_ROOTS` 밖 파일을 exit code 2로 거부 |
| 오프라인 로컬 처리 | PASS | `IeumOffice.exe` outbound firewall block 상태에서 편집 HWPX 재열기 성공 |
| HWPX → PDF | PASS | 추가 오피스 renderer 없이 숨은 이음오피스 renderer로 33,370-byte PDF 생성; SHA-256 `a69c695a…93aeac` |
| 콘솔 창 비노출 | PASS | 직접 실행에 `CreateNoWindow=true`, hidden window style 사용 |
| timeout·프로세스 정리 | PASS | 모든 실행에 deadline 적용, 초과 시 `Kill(entireProcessTree=true)` |
| 한컴오피스 교차 호환 | NOT RUN | 승인된 자동화 환경 없음 |
| DOCX/XLSX/PPTX | NOT RUN | 공식 지원 선언만 확인; 이번 단계에서 실제 실행하지 않음 |

생성 HWP/HWPX/PDF 자체는 임시 runner에서만 존재했고 제품이나 Release에 포함하지 않았다. evidence에는 release/tag 원문, Authenticode 결과, 전체 설치 파일 SHA-256 manifest, 크기, CLI audit와 판정 JSON이 들어 있다.

## 실제 크기와 방식별 판단

| 방식 | Windows에서 확인한 실제 크기 | 장점 | 제한·판정 |
| --- | ---: | --- | --- |
| A. 공식 설치판 CLI | installer 278.94 MiB; 설치 후 1,079.53 MiB / 5,908 files | 공식 패키지 그대로이며 HWP/HWPX와 PDF까지 실제 성공 | 전체 GUI 중복 설치, unsigned installer; 기본 통합 방향에 맞지 않아 우선 제외 |
| B. 고정 Source headless CLI | 공식 Windows 독립 artifact 없음; 따라서 실제 배포 크기 `NOT RUN` | 필요한 핵심만 선별할 가능성 | Windows 재현 빌드, 재배포 고지, 네이티브/WASM/font 의존성 확정 전에는 크기나 배포 가능성을 PASS로 볼 수 없음 |
| C. 제품 Electron 재사용 | CLI 41.07 MiB / 1,493 files + WASM 35.43 MiB / 7 files = 실제 증분 76.50 MiB | beta.24의 기존 Electron을 재사용하므로 별도 Electron/Node 없음; 초기 HWPX 범위 실제 PASS | 재배포 BOM·고지와 subset 축소가 남음; PDF renderer는 포함하지 않음 |

위 수치는 서로 겹칠 수 있는 구성요소를 분리 측정한 값이며 단순 합계를 완전한 최소 번들 크기로 주장하지 않는다. 특히 B는 Windows 패키지를 실제 만들지 않았으므로 Linux CLI 27 MiB를 대입하지 않는다.

## 권장 통합 구조

최종 권장은 **C: beta.24 Electron Main 공통 문서 처리 서비스가 제품의 기존 Electron/Node runtime으로 고정 CLI·WASM subset을 별도 프로세스 실행하는 방식**이다. 서비스는 허용 root, 명령 allowlist, 사본 우선 쓰기, 원본 해시, deadline, process-tree 종료, JSON 결과 계약을 한곳에서 강제하고 수다리 AI·공문 작업실·보건소식지·일반 문서 작성이 같은 API를 사용한다.

다만 실행 backend는 다음 승인 전까지 연결하지 않는다.

1. C를 초기 HWP/HWPX 범위의 우선 방식으로 확정한다. beta.24 Electron `45.2.1`, Node `24.22.1`, modules ABI `150`에서 이음오피스 `0.14.2` CLI를 실제 실행했다.
2. 이음오피스 자체는 Electron `43.8.10`, Node `24.22.1`, modules ABI `148`이지만 초기 subset에는 `.node` addon이 없고 WASM/JS 경로여서 ABI 차이와 무관하게 실제 PASS했다.
3. A는 별도 설치를 요구하지 않는 선택적 fallback 후보로만 남기고 자동 설치·필수 설치로 만들지 않는다.
4. B는 별도 Node/Electron runtime을 다시 넣는 중복이므로 초기 선택에서 제외한다. 향후 공식 독립 Windows artifact가 제공될 때만 재평가한다.

### DESK22-A-WIN-02 실제 결과

- beta.24 Portable 전체 SHA-256과 source commit을 고정하고 내부 앱을 추출해 시험했다.
- beta.24 실제 `BOGUNON DESK.exe`를 `ELECTRON_RUN_AS_NODE=1`로 실행해 `ieumoffice 0.14.2`를 확인했다.
- HWP·HWPX 읽기와 HWPX 생성·사본 편집·원본 SHA-256 보존이 모두 PASS했다.
- 제품 실행 파일 outbound 차단 상태에서도 로컬 HWPX 읽기가 PASS했고 `GENOFFICE_ALLOWED_ROOTS`를 유지했다.
- 콘솔은 `CreateNoWindow=true`, hidden window style로 실행했다.
- Portable 원본은 195.55 MiB, unpacked 제품은 566.32 MiB였다. subset 추가 후 642.81 MiB, 실제 증분은 76.50 MiB다.
- subset은 `extraResources`의 일반 파일 배치만 사용하므로 Portable에서 실제 PASS했고 동일 builder 설정의 NSIS에도 같은 배치가 가능하다.
- PDF renderer와 DOCX/XLSX/PPTX는 `NOT RUN`이다.

## 라이선스와 보안 제한

- 소스 저장소 최상위 라이선스는 Apache-2.0이고 `NOTICE`와 다수의 제3자 고지를 포함한다. 이것만으로 실제 Windows subset의 재배포 승인이 끝난 것은 아니다.
- 설치 트리에는 1,493-file CLI payload, 7개 shared WASM, 폰트·Electron/Node 계열 의존성이 있다. 실제 포함 파일별 SPDX/BOM과 폰트 고지 보존 여부를 DESK22-B 배포 판단 전에 확정해야 한다.
- 초기 C subset 자체에는 `.node` addon이 없었다. beta.24에 이미 포함된 `chatgpt_main.node`와 기타 제품 sidecar는 문서 처리 child에 로드하거나 전달하지 않는다.
- Apache-2.0 최상위 `LICENSE`·`NOTICE`, `LICENSE-UNICODE.txt`, `vendor/rhwp-core/LICENSE`와 `THIRD_PARTY_LICENSES.md`, subset `node_modules`의 license 파일을 제품 고지에 합치는 작업이 필요하다. 이번 실행 성공은 재배포 고지 완료를 뜻하지 않는다.
- 공식 Windows installer는 Authenticode `NotSigned`다. 다운로드 SHA-256과 고정 GitHub provenance는 확인했지만 코드 서명 신뢰를 대신하지 않는다.
- HWPX → PDF는 독립 CLI만으로 끝나는 순수 엔진 경로가 아니라 설치된 앱의 숨은 renderer를 사용한다. 따라서 PDF까지 필요한 경량 번들은 renderer 모듈과 Electron 자원을 추가로 요구한다.
- Actions의 checkout/upload-artifact 고정 SHA는 유지했으나 runner는 Node 20 action을 Node 24로 강제 실행한다는 deprecation warning을 냈다. 검증 결과에는 영향이 없었지만 다음 갱신 때 action SHA를 재검토한다.

## DESK22-B 예상 변경 범위

승인될 경우에만 다음 신규 영역이 필요하다.

- Electron Main의 `DocumentProcessingService`: renderer에는 제한된 IPC 계약만 제공한다.
- child는 `process.execPath`를 `ELECTRON_RUN_AS_NODE=1`, `shell:false`, `windowsHide:true`, stdin 없음으로 실행한다.
- 허용 명령은 초기 단계에서 `hwp read`, Markdown/고정 명세 → `hwpx` 생성, `hwp apply --out <copy>`만 둔다. `open`, `mcp`, `search`, `image`, `media`, URL·AI·PDF 명령은 노출하지 않는다.
- Main이 정한 작업 폴더만 `GENOFFICE_ALLOWED_ROOTS`로 넘기고 renderer 입력 경로를 그대로 신뢰하지 않는다.
- 원본 SHA-256을 실행 전후 확인하고 in-place 편집을 금지한다. 임시 파일 → 검증 → rename 순서를 사용한다.
- stdout/stderr 크기, 실행 시간, 동시 작업 수를 제한하고 취소·종료 때 전체 process tree를 끝낸다. 사용자 환경의 token·proxy·AI 설정은 child 환경에서 제거한다.
- `resources/document-engine/cli`, `resources/document-engine/wasm`, 고지/BOM을 `extraResources`로 넣고 Portable·NSIS 계약 테스트에서 존재·해시·실행을 검사한다.
- capability probe, 합성 HWPX fixture, 한글·공백 경로, 오프라인, 손상 거부, 허용 root, console 비노출 회귀 테스트를 둔다. 기존 DESK22-A-WIN 문서 기능 검수는 반복하지 않는다.
- 기존 UI·AI 안전 계약·공문 저장 계약은 호출부만 연결하고 의미를 바꾸지 않는다.

제품 bundle, NSIS/Portable, updater, beta 후보, 운영 DB와 홈페이지는 DESK22-B 범위가 아니며 계속 HOLD다.

## 후속 단계 경계

DESK22-B 공통 서비스, DESK22-C 기능 연계, DESK22-D 패키징은 계속 HOLD다. evidence의 실제 수치와 제한사항을 검토한 뒤 별도 승인을 받아야 한다.
