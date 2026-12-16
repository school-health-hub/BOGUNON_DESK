# DESK22-S4 보안·재배포 승인 자료

**PARTIAL.** 제품 기준 C6 `c63aa6545dfe8f63fe76f77d2215f2be75c49bad`, 참조 QA `91e3b34c3ce480025f6191b7c8d553dce80510c4`. 신규 제품 코드, Windows Run, 테스트 회귀 및 설치 산출물은 NOT RUN. 현재 단계는 기술 명세와 증거 검토다.

## 재배포 결정 자료

| 근거 | 확인 결과 | 승인 전에 필요한 자료 |
|---|---|---|
| [SPDX 49개 원장](DESK22-S3-LICENSE-EVIDENCE.tsv)과 staged 원본 | 상위 CLI subset 1개 Apache-2.0. 나머지 48개 NOASSERTION은 43개 공통+개별 고지, 3개 개별만, 1개 공통만, 1개 상위 고지 적용 후보으로 분류한다. 3개는 lru-cache 두 레코드와 undici이며, 1개는 saxes다. @genoffice/cli는 이 집계의 공통+개별 기준과 구별되는 상위 고지 적용 후보로 따로 검토한다. | 배포본의 각 물리 경로에 실제 포함된 고지와 소스 범위를 법무 및 공급자가 확인 |
| saxes 6.0.0 | npm 원본 manifest ISC, tarball SRI 일치, tar 목록에서 LICENSE/NOTICE 파일 없음. staged 집계 고지 26360행에 대응 | 공통 고지에 포함된 ISC 문구와 저작권자 보존 확인 |
| lru-cache 11.5.2 | dom-selector·cssstyle 아래 두 경로의 개별 BlueOak-1.0.0 파일이 동일 해시 | 경로별 BOM 연결을 유지하면서 고지 중복 표기 정책 결정 |
| undici 7.30.0 | 개별 라이선스 확보, 정확한 공통 이름·버전 헤더 미확보 | 실제 배포본의 개별 파일 유지와 고지 인덱스 보완 |
| @genoffice/cli 0.10.0 | 고정 IeumOffice 원본 패키지의 Apache-2.0 선언 및 상위 LICENSE/NOTICE 확인 | 번들 `cli/genoffice.cjs`에 포함된 정확한 의존성 및 수정 내역을 공급자가 명시하고 상위 고지 적용 범위를 확인 |
| hwp5/rhwp | 고정 원본 Git blob과 WASM 바이트가 일치. rhwp upstream SHA 및 패치 64개는 S3에 보존 | 독립 재빌드 및 바이너리 구성의 저작권·고지 검토 |
| PDFium | staged WASM이 공개 @embedpdf/pdfium 2.15.1 WASM과 일치. npm tarball SHA-256 `658a30188b4009ac6a41585fae1c0058d7b46552d6d193d72d1ad00bb078d3f6`. 공개 `v2.15.1`은 `176ec6daac51458c9e80733b9c92a66a3bc5e2d1`이나 패키지 metadata에 gitHead가 없고 해당 태그 트리에서 `packages/pdfium`이 확인되지 않았다. 엔진 runtime의 별도 libpdfium fetch 스크립트는 바이트 해시를 검사한다. | 해당 tarball 발행 commit, PDFium vendor commit·패치·toolchain과 빌드 산출물 digest를 공급자가 연결해야 한다. 현재 확인한 스크립트는 npm WASM의 원천 증명으로 쓰기 어렵다. |
| 폰트 | 엔진 폰트 0개는 S3 inventory. 앱 PretendardVariable.woff2와 OFL 문서 각각 SHA-256 `9599f12fd42fc0bce1cd50b47a0c022e108d7aa64dd0d1bb0ed44f3282d900b4`, `cc2582fa6dbd72ddfd229e709c0bae635f75a151ed1787adab9729a531b48a1f` 재확인 | 앱 내 파일·인라인·npm 폰트 경로를 배포 inventory에 포함하고 OFL 원문과 저작권 표시를 보존한다. 배포 파일 목록에서 QA 전용 TTF 제외를 확인한다. |

staged 개별 고지 46개 경로의 해시를 다시 확인했다. 재배포 승인 및 WASM 독립 재빌드는 미확정이다.

## Windows 보안 구현 명세

### Job Object

승인 후 구현 경계는 서명된 최소 launcher 또는 이미 승인된 native 경계에 한정한다. Main이 승인된 명령과 작업용 디렉터리를 결정한다. launcher는 상속 가능한 handle을 명시적 목록으로 제한하고 Node 모드 child를 `CREATE_SUSPENDED`로 만든다. Job에 `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`와 process 및 job memory hard cap, active-process cap을 설정하고 `AssignProcessToJobObject` 성공 후에만 resume한다. 할당 실패 시 정지 상태 child를 종료하고 해당 문서 기능을 unavailable로 돌린다. Job handle의 child 상속을 금지한다.

중첩 Job, 정책상 할당 실패, 압축된 고용량 문서, timeout/cancel 경합 및 Main 비정상 종료에서 PID·시작 시각과 Job active-process count를 함께 확인한다. 완료·취소·오류마다 사본과 작업 폴더를 정리한다. 정상 문서 코퍼스 및 허용 한도 경계에서 peak committed bytes, 동시 후손 수와 종료 완료 시간을 기록해 실제 hard-cap 정책값을 결정한다. 호환성 확인 없이 breakaway를 허용하지 않는다.

### Reparse 및 TOCTOU

Main grant의 canonical 경로를 상대 요청으로 변환하고 신뢰 root 및 부모 디렉터리를 handle로 열어 `FileAttributeTagInfo`, volume serial, `FileIdInfo`와 예상 접근 권한을 검사한다. 신뢰 root를 벗어나는 부모, 알려지지 않은 reparse tag, identity 변경을 거부한다. 입력은 검증한 동일 handle에서 job ACL 영역으로 복사하고 크기와 SHA를 제한·기록한다. 출력은 검증된 부모 handle 기준의 배타적 생성 및 replace 없는 최종 커밋을 요구한다. 중간 객체 교체에 강한 handle-relative API 또는 rename 방지 공유 모드의 실제 보장을 설계 검토한다.

합성 junction·symlink·미지원 tag·UNC·ADS, 부모 경로와 leaf의 검증/사용 사이 이름 교체, 파일 ID 재확인, 기존 출력 및 원본 바이트 보호를 동시에 검사한다. Windows 지원 범위에서 불가능한 tag는 미검증으로 기록한다.

### 앱 자체 outbound 격리

Child 전용 AppContainer에 네트워크 capability와 loopback 예외를 부여하지 않는 설계를 우선 검토한다. 읽기 전용 WASM·CLI와 job 전용 staging ACL을 분리하고 작업 종료 시 ACL 및 staging을 정리한다. Main과는 제한된 stdin/stdout 또는 별도 ACL IPC로만 통신한다. Electron Node 모드/WASM 초기화, 오프라인 HWP/HWPX 처리, DNS·외부 IPv4/IPv6·loopback 거부, IPC와 취소, 시작 실패 시 문서 기능 단독 unavailable을 실제 Windows에서 검증한다. Job Object의 역할은 프로세스와 자원 관리이며 runner firewall은 제품 outbound 차단의 증거 범위 밖이다.

## 패키징·서명 승인 Gate

기존 staged C6을 다시 검사해 **1,500개, 83,108,165 bytes**, 파일별 해시 불일치 0을 확인했다. manifest SHA-256은 `db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5`다. 승인 시 builder의 `win.extraResources`에 고정 목록만 넣고 설치 리소스의 `document-engine/` 경로에서 검증한다. 신구 엔진 리소스 이중 점유만 166,216,330 bytes이며 다운로드·설치 staging·롤백·기존 앱 파일 점유를 별도 가산한다. 설치 압축 크기, update delta, NSIS 및 Portable 실측은 NOT RUN.

승인된 패키지 QA에서 Authenticode 서버 인증서 체인과 RFC 3161 timestamp, 서명 이후 패키지 해시, 업데이트 manifest와 실제 payload 결속을 검증한다. NSIS 신규/업데이트·Portable 사용자 지정 경로, engine 삭제/손상, 서명 불일치·다운로드 중단·교체 실패 및 롤백에서 기존 사용자 데이터와 앱 실행을 확인한다. 설치 산출물에서 엔진과 앱의 개별/공통 고지 및 QA 폰트 제외를 점검한다. 원천 Windows installer 미서명 제한은 S3에서 이어진다.

## 만료 대상 증거

| 대상 | Run | Artifact | ZIP SHA-256 | UTC 만료 |
|---|---:|---:|---|---|
| B2 | 49709902671 | 16959216535 | `b38d685fb50a54a46056d74fe6f50eb0552ac89553d4763d9e262622a50fc328` | 2026-12-30 03:30:13 |
| C1 | 49726273997 | 16966613516 | `de221f39421f80ca83071b09b09c640ddc4475823b6c0ade339da7da56a1f470` | 2026-12-30 05:37:15 |

두 Cloud 임시 원본 ZIP의 해시를 현재 GitHub API와 비교했다. 두 ZIP CRC·경로 검사 통과, 일반 자격증명 패턴 검색 0건이며 로그 내 개인정보·환경 정보는 보존처 반출 승인 시 별도 검토한다. 연결 계정으로 school-health-hub 조직의 QA·artifact·evidence 저장소를 이름 기준 검색했으나 후보가 반환되지 않았다. 승인된 목적지는 확인되지 않았다. 후보는 조직 소유의 접근 감사 가능한 비공개 문서 저장소 또는 비공개 증거 저장소다. 사용자 또는 저장소 소유자가 목적지, 최소 ACL, 보존 기간 및 삭제 권한을 명시해야 한다. 승인 후 원본 ZIP 업로드 전후 SHA-256을 대조하고, 별도 승인 reader로 내려받아 CRC·복원 테스트 및 접근 기록을 남긴다. 공개 Release나 외부 저장소로 전송하지 않았다.

## 확인 출처

- 원본 ZIP 및 만료 메타데이터. [B2 Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49709902671) · [C1 Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49726273997)
- PDFium 배포물과 공개 소스 경계. [npm tarball](https://registry.npmjs.org/@embedpdf/pdfium/-/pdfium-2.15.1.tgz) · [upstream 태그](https://github.com/embedpdf/embed-pdf-viewer/tree/176ec6daac51458c9e80733b9c92a66a3bc5e2d1)
- Windows 구현 및 검증 API. [Job Objects](https://learn.microsoft.com/windows/win32/procthread/job-objects) · [FILE_INFO_BY_HANDLE_CLASS](https://learn.microsoft.com/windows/win32/api/minwinbase/ne-minwinbase-file_info_by_handle_class) · [AppContainer](https://learn.microsoft.com/windows/win32/secauthz/appcontainer-isolation) · [SignTool](https://learn.microsoft.com/windows/win32/seccrypto/signtool)
