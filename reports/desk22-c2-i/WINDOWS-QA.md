# DESK22-C2-I Windows QA

- Run: https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49736412020
- 검증 Source: `eee028f65dbcc7aca95ecde909b18b0f8a26afd4`
- OS: GitHub-hosted `windows-latest`
- Electron 45.2.1 / Node 24.22.1 / ABI 150
- Artifact ID: `16971356554`
- Artifact SHA-256: `896ae1805f061137a3c9327356fcbc9b9d437d56db6b645ac9224c841f075e60`
- Artifact size: 272,755 bytes; expires 2027-01-15 06:56:02 UTC

실제 Electron 앱의 공문 작업실 UI에서 Main, typed preload, 제한 IPC와 `ProductDocumentAdapter`를 경유했다. flag off와 손상·누락 엔진 격리, 합성 HWP/HWPX 읽기, 검토 후 명시적 적용, HWPX 새 사본 저장, 한글·공백 경로, 원본 SHA 유지, 기존 결과 충돌 거부와 focus 복귀를 확인했다. 실제 UI test는 47.8초, Playwright 전체는 48.5초였다.

Electron 실행파일 outbound firewall rule을 시험 범위에만 적용했고 `finally`에서 제거했다. 종료 후 시험이 새로 만든 `electron.exe` 잔여 프로세스는 0개다. 합성 fixture와 임시 profile은 종료 시 제거했다. 화면 캡처 API가 기능 검증 완료 뒤 timeout을 일으켜 screenshot을 필수 증거에서 제외했고, 실제 DOM assertion과 구조화 SHA JSON을 보존했다.

beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`와 C2 검증 Source를 동일 Node, dependency, 준비 명령과 테스트 옵션으로 별도 detached worktree에서 비교했다. 결과는 `BASELINE_EXISTING 77`, `DESK22_NEW_REGRESSION 0`, `RESOLVED 0`, Pending 5다.

이 검증은 독립 후보의 Windows PASS다. 공식 beta.25 단일 SHA 통합 검증이나 설치 패키지 검증을 대신하지 않는다.
