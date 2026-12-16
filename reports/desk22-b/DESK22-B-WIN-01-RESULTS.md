# DESK22-B-WIN-01 결과

## 판정

**PARTIAL**. 실제 Windows Electron Main/제한 IPC harness는 PASS했지만, B1 focused Vitest 17개 중 4개가 Windows에서 FAIL했다. DESK22-B2, C, D와 제품 부팅 등록·패키징·배포는 계속 HOLD한다.

## 기준선과 환경

- 공개 beta.24: `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`
- B1 제품 Source: `d07b123b02d2248ca6586160b1cb293969426bfb`
- QA branch: `qa/desk22-b-win-01`
- Windows: GitHub-hosted `windows-latest` (실제 OS build는 artifact `environment.json`)
- Electron 45.2.1, Node 24.22.1, ABI 150, Rust 1.100.1
- IeumOffice 0.14.2 installer SHA-256: `f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487`
- manifest SHA-256: `db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5`

## 실행 증거

- matched baseline 실행: [49699559339](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49699559339)
- 최종 runtime 진단 실행: [49703206907](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49703206907)
- 최종 artifact: ID `16955493648`, `DESK22-B-WIN-01-a43c55a0bc399fdd10b0b21c9db4de0cbab0519c`
- artifact digest: `sha256:6a1d38dd2fa87f1db6db0e82bf54f14025e409f2ff71f616dd796188fcc2b350`, 298,671 bytes

최종 run의 결론은 `failure`이다. 이는 실제 runtime harness 실패가 아니라 뒤이어 실행한 focused Vitest 4건 실패를 숨기지 않고 job 실패로 유지했기 때문이다.

## 실제 서비스 결과

- 실제 Electron executable SHA-256: `32e357fc856feadd1e51531f47811d2621483e5a58815eb4999154d7c9baea3b`
- CLI SHA-256: `377ba7a550bdd0e1f22004d3d1c57951611ed227d10da21ff550a783cf562b66`
- `process.execPath` 재사용, `ELECTRON_RUN_AS_NODE=1`, `shell:false`, `windowsHide:true`: PASS
- Electron Main `DocumentProcessingService` 경유: PASS
- 제한 IPC handler 경유: PASS
- HWP 읽기, HWPX 읽기·생성·사본 편집·재열기: PASS
- 한글 본문·표·한글/공백 경로: PASS
- 원본 SHA 유지 및 no-clobber: PASS
- harness exit 0, 표시 창 0, 종료 후 잔여 Electron process 0: PASS

실측 원본 SHA는 `bcbe39f3...95f8`, 결과 SHA는 `9e6cc17c...2baa3`, HWP fixture SHA는 `da4e0217...02441`이다.

## 남은 결함

Windows focused tests는 13 PASS / 4 FAIL이다.

1. symlink traversal은 안전하게 `linked path`로 거부됐으나 테스트가 `outside root` 문구만 기대한다.
2. 실제 HWPX 생성/재열기 테스트의 응답 기대 불일치.
3. 실제 HWP 읽기 테스트가 `PATH_FORBIDDEN`을 반환.
4. 손상·overwrite·외부 경로 테스트의 응답 기대 불일치.

제품 Source 수정은 승인 범위 밖이므로 수행하지 않았다. 재현 JSON과 stack은 최종 artifact `reports/desk22-b/evidence/windows/vitest.json`에 있다.

## 변경 경계

QA workflow, Windows harness, 비교·분류·staging 스크립트와 보고서만 변경했다. B1 제품 서비스 Source, 기존 UI/AI 계약, beta.25, main, Release/updater, 운영 환경은 변경하지 않았다.
