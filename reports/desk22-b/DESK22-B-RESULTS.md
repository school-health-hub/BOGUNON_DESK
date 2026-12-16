# DESK22-B 검증 결과

## 종합 판정

**PARTIAL**. 독립 Main 서비스와 제한 IPC 구현, Cloud 실제 엔진 검증, 타입 검사 및 제품 빌드는 PASS다. Windows Electron 45.2.1 실제 runtime과 NSIS/Portable 배치는 NOT RUN이다. 전체 회귀는 준비 단계를 포함해 실행했으나 기존 기준선 테스트가 FAIL이다. 제품 통합·패키징 승인을 뜻하지 않는다.

## 환경

- Linux x64 Cloud, Node 24.22.3
- 기준 source `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`
- 독립 worktree `/workspace/.worktrees/desk22-document-engine`
- 실제 공식 설치 자산 SHA-256 `f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487`
- manifest SHA-256 `db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5`

## 결과표

| 항목 | 판정 | 증거 |
|---|---|---|
| Capability probe | PASS | 실제 1,500 파일 hash 검증 후 승인 기능 4개만 true |
| HWP 읽기 | PASS | 고정 CLI가 만든 합성 HWP를 Main 서비스로 읽음 |
| HWPX 읽기/생성/사본 편집/재열기 | PASS | 실제 CLI + 서비스 통합 테스트 |
| 한글 본문·표, 한글/공백 경로 | PASS | `가상초등학교` 표 생성 후 `샘플초등학교` 치환·재열기 |
| 원본 SHA-256/덮어쓰기 금지 | PASS | 편집 전후 원본 hash 동일, 기존 결과 유지 |
| 허용 root/링크 우회 | PASS | 외부 root와 symlink 경로 거부 |
| 손상/압축 자원 제한 | PASS | 손상 ZIP 거부, central-directory limits 구현·테스트 |
| timeout/cancel/process 종료 | PASS | fake child 경계 테스트; Windows `/T /F` 코드는 단위 검증 |
| 동시 실행 1개 | PASS | 두 번째 요청 `BUSY`, 첫 요청 취소·상태 조회 |
| 환경변수 격리/로그 비활성 | PASS | 임의 secret 미전달, audit off 검증 |
| 콘솔 비노출 계약 | PASS(코드) | `windowsHide:true`; Windows 시각 실측은 NOT RUN |
| 오프라인 로컬 처리 | PASS(Cloud) | 검증 작업 중 CLI 네트워크 명령·외부 전송 없음 |
| TypeScript Main 검사 | PASS | `npx tsc -p electron-p0/tsconfig.json --noEmit` |
| DESK22-B/B1 테스트 | PASS | Vitest 2 files, 17 tests |
| Electron 제품 build | PASS | `npm run electron:p0:build:internal` |
| 기존 전체 Electron 회귀 | FAIL | Rust 준비 59+16 tests PASS 후 Vitest 75 tests 및 1 suite FAIL; 기존 updater/UI/AI 환경·계약 불일치 포함 |
| Windows Electron runtime/ABI 150 | NOT RUN | 후속 PowerShell QA 제공 |
| Portable/NSIS 실제 패키징 | NOT RUN | DESK22-D HOLD |
| Authenticode | PARTIAL | 선행 A-WIN의 공식 설치파일 unsigned 결과 유지; Cloud 재서명 검증 아님 |

## 용량

staging 실제 합계는 **83,108,165 bytes (79.26 MiB), 1,500 files**다. 구성은 CLI 전체, `pdfium.wasm`, `rhwp_bg.wasm`, `hwp5_bg.wasm`, 네 개 고지 파일이다. `pdfium.wasm`은 resource 탐색 sentinel 때문에 포함하지만 PDF 기능은 false다. `.node` 및 중복 Node/Electron runtime은 없다. 선행 80,210,899 bytes보다 2,897,266 bytes 크며, 고지 파일을 포함한 본 staging 기준으로 보고한다.

## 회귀와 변경 경계

`builder.json`, 부팅 경로, preload, Renderer, 기존 AI safety/operation, beta.25, Release/updater workflow를 변경하지 않았다. 새 factory가 등록되지 않았으므로 기존 사용자 기능의 실행 경로에는 도달하지 않는다. 전체 회귀는 실행 완료했으나 기준선의 updater/UI/AI 테스트 불일치로 FAIL이며, 이를 본 기능의 PASS로 처리하지 않는다.
