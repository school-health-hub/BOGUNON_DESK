# DESK22-A-WIN — Windows 기술 검증

상태: **실행 대기**. 이 문서는 제품 통합 승인이 아니라 Windows 전용 기술 검증의 범위와 판정 계약이다.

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
| C. Electron 런타임 재사용 | 설치본의 Electron 실행 파일, CLI payload와 shared WASM의 실제 크기 | BOGUNON DESK Electron과 ABI/Node 버전/리소스 배치를 별도로 검증해야 함 |

설치판 CLI는 `IeumOffice.exe`를 `ELECTRON_RUN_AS_NODE=1`로 실행한다. 따라서 A의 기능 검증과 C의 기술 근거가 겹치지만, A는 전체 프로그램 설치 방식이고 C는 런타임과 핵심 payload만 분리 재사용할 수 있는지의 판단이다. Linux CLI 용량은 Windows 크기 근거로 사용하지 않는다.

## 후속 단계 경계

DESK22-B 공통 서비스, DESK22-C 기능 연계, DESK22-D 패키징은 계속 HOLD다. evidence의 실제 수치와 제한사항을 검토한 뒤 별도 승인을 받아야 한다.
