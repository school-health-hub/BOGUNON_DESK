# DESK22-B 공통 문서 처리 서비스 설계

## 기준선과 범위

- 제품 기준선: `v2.0.0-beta.24`, `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`
- 제품 경로: `electron-p0/` (Electron 45.2.1 / Node 24.22.1 / ABI 150)
- 엔진: IeumOffice 0.14.2, source `bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91`
- 개발 브랜치: `feature/desk22-document-engine`
- 제품 소스 checkpoint: `bc0ebc3`
- DESK22-C 사용자 기능 연결, DESK22-D builder 활성화·패키징은 HOLD이다.

## 구조

`DocumentProcessingService`는 Electron Main 전용 서비스다. 요청은 exact-shape 스키마를 통과하고, Main이 결정한 허용 root 안에서만 파일을 snapshot한다. 실행 파일·argv·환경변수는 Renderer에서 받지 않는다. 고정 CLI만 `process.execPath`와 `ELECTRON_RUN_AS_NODE=1`로 별도 child process에서 실행한다.

작업은 즉시 `running`과 `jobId`를 반환한다. `getJobStatus()`로 최종 결과를 조회하고 `cancelJob()`으로 중단한다. 동시 실행은 1개다. 결과는 작업 임시 디렉터리에서 재열기 검증한 뒤 대상 디렉터리의 임시 파일로 복사·fsync하고 hard-link 방식으로 새 파일만 게시한다.

IPC factory는 `capabilities`, `read`, `createHwpx`, `editHwpxCopy`, `cancel`, `status`만 제공한다. 범용 command/argv/env/URL 실행 경로는 없다. 실제 `ipcMain` 등록, preload 노출, UI 연결은 의도적으로 하지 않았다.

## 안전 경계

- 입력 25 MiB, 출력 25 MiB, 추출 텍스트 2 MiB, timeout 30초, 동시 실행 1개
- HWPX central directory 사전 검사: 최대 10,000 entries, 총 확장 100 MiB, 압축비 200배; encrypted/ZIP64/손상 구조 거부
- UNC, ADS, 상대 경로, root 밖 경로, symlink/junction/reparse 우회를 거부한다.
- 입력은 메모리로 읽어 해시한 뒤 private snapshot을 사용하며 원본을 다시 해시한다.
- 출력 기존 파일은 거부하고, 실패·취소 시 job 임시 디렉터리를 제거한다.
- `shell:false`, `windowsHide:true`; Windows는 `taskkill /T /F`, 그 외 플랫폼은 소유 child를 강제 종료한다.
- child 환경은 Windows 시스템 변수와 승인된 `GENOFFICE_*`만 전달한다. TEMP/TMP/user-data/auth는 job private root로 고정하고 토큰, API key, 기존 proxy, AI 환경은 상속하지 않는다.
- audit log는 `off`, 네트워크·MCP·AI·image·media·open 명령은 서비스 allowlist에 없다.

## 리소스와 패키징 계약

Git에는 대용량 엔진을 넣지 않고 `stage-document-engine.ps1` 및 metadata script로 고정 공식 설치 자산을 검증·추출한다. manifest는 1,500개 파일 각각의 크기와 SHA-256을 기록하며 누락, 변조, 추가 파일, symlink, `.node`, 중복 Electron/Node runtime을 거부한다.

`package-contract.json`은 Portable/NSIS의 향후 `extraResources` 계약만 기록한다. `builder.json`은 변경하지 않았고 활성화 문구도 HOLD로 고정했다.

## 알려진 설계 한계

경로 검사와 최종 게시 사이의 TOCTOU는 게시 직전 재검사와 hard-link no-clobber로 축소했으나, Windows 파일 핸들 기반 root 고정까지 구현한 것은 아니다. Child memory hard cap은 OS job object를 아직 사용하지 않아 timeout과 입출력/압축 제한으로 방어한다. 이 두 항목은 Windows QA 및 DESK22-D 전 보강 후보다.
