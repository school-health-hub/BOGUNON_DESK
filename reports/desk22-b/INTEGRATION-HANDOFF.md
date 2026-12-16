# DESK22-B 통합 인계

## DESK22-C 계획 (HOLD)

1. Main bootstrap에서 단일 `DocumentProcessingService`를 생성하되 engine probe 실패 시 기존 DESK 기능을 그대로 유지한다.
2. 기존 sender/frame 권한 검사와 동일한 방식으로 제한 IPC factory를 등록한다.
3. preload에는 여섯 개 typed method만 노출하고 범용 invoke를 추가하지 않는다.
4. 수다리 AI, 공문 작업실, 일반 문서 작성, 보건소식지에는 공통 adapter를 두되 첫 통합은 읽기와 HWPX 사본 생성만 feature flag 뒤에서 연결한다.
5. 사용자 파일은 dialog에서 Main이 승인한 일회성 grant와 앱 소유 workspace root만 허용한다. AI 출력은 실행 명령이 아니라 구조화된 create/edit 입력으로만 전달한다.
6. 실제 문서 본문, 학생/교직원 정보, path를 telemetry·audit·AI log에 기록하지 않는다.

## DESK22-D 전 조건 (HOLD)

- Windows Electron 45.2.1/ABI 150 focused test 4건의 B2 수정·재검증 PASS
- Windows file handle/reparse point 및 process Job Object 보강 판단
- `package-contract.json`을 검토한 뒤에만 `builder.json` extraResources 활성화
- Portable와 NSIS 각각 설치/실행/제거 및 console 비노출 실측
- SBOM의 `NOASSERTION` Node package와 폰트/WASM 재배포 권리 검토 완료
- 추가 79.26 MiB 수용 여부와 update delta 측정 승인

## 지원 상태

- 지원 후보(본 단계 검증): HWP 읽기, HWPX 읽기·생성·사본 편집
- 명시적 미지원: HWP 직접 생성/편집, PDF, DOCX/XLSX/PPTX, AI/MCP/network/open/media/image
- Windows 실제 Electron child: PASS(단 focused tests 4 FAIL)
- 미검증: NSIS/Portable 설치물, 한컴오피스 교차 호환

## 미해결 위험

1. 공식 Windows installer Authenticode 미서명.
2. 전체 Node dependency 재배포 라이선스의 수동 법무 검토 미완료.
3. symlink/junction 차단은 PASS했으나 기타 reparse tag, TOCTOU와 OS-level Job Object memory cap은 미실측.
4. 동일 Windows 비교에서 beta.24/B1 모두 77 FAIL로 신규 회귀 0건이었지만, B1 focused tests는 13 PASS/4 FAIL.
5. 79.26 MiB 증가가 경량 통합 목표에 여전히 크다.

DESK22-C/D, beta.25 반영, 제품 패키징·출시는 계속 HOLD한다.
