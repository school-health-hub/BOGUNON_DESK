# DESK22-C3-I Windows QA

- Run: https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49743970132
- Source: `98be07e7d8b7bb2d77bc0f3511099720e99b2d4f`
- OS: GitHub-hosted `windows-latest`
- Electron 45.2.1 / Node 24.22.1 / ABI 150
- Artifact ID: `16975056615`
- Artifact SHA-256: `d70d3e0f9c767222ba423635a69492d7aca6886350088171b42cb576ccfb733d`
- Artifact size: 276,129 bytes; expires 2027-01-15 07:51:49 UTC

실제 Electron Main, typed preload, 제한 IPC와 `ProductDocumentAdapter`를 경유했다. C2 전체 UX와 C3 실제 표 검토, 구조 한계 안내, 키보드 확인·적용, HWPX 사본 저장, 장시간 UI 취소와 원고/원본 보호를 통과했다.

별도 process harness는 실제 Electron runtime parent와 descendant를 사용했다. 사용자 취소, 완료 직전 취소는 `CANCELLED`, timeout과 timeout·취소 동시 경합은 `TIMEOUT`으로 종료했고 각 PID가 사라졌음을 확인했다. 전체 process snapshot은 4.266초의 bounded natural-drain 뒤 잔여 0이었다. 강제적인 사후 성공 처리나 전역 process kill은 사용하지 않았다. C2/C3 실제 UI 2건 전체 실행은 3.5분이었다.

첫 Run `49741981937`은 본문 locator가 `본문 연동 붙임`까지 선택한 QA strict-mode 결함, 두 번째 Run `49742740744`는 실제 UI와 descendant harness 성공 뒤 renderer 종료 drain을 2초로 단정한 QA 관찰 결함이었다. 제품 계약 완화 없이 exact locator와 bounded drain 증거 수집으로 수정했다.

beta.24와 C3를 동일 Node/dependency/prepare/test 조건으로 detached worktree에서 비교했다. 결과는 `BASELINE_EXISTING 77`, `DESK22_NEW_REGRESSION 0`, `RESOLVED 0`, Pending 5다.
