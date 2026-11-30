# Build Storage Guardian — 작업별 잠정 기준

실행 직전에 `scripts/build-storage-guardian.ps1`로 **해당 작업**을 점검한다. RAM 부족으로 프로젝트 전체를 중단하지 않고 기준 미달 작업만 HOLD 처리한다. 소스 수정과 Git 작업은 별도 RAM 차단 기준이 없다.

| 작업 | 가용 RAM 최소치 | 스크립트 Task |
| --- | ---: | --- |
| 소스 수정·Git | 없음 | `SourceGit` |
| 정적 HTML/CSS/JavaScript 개발 | 0.5 GiB | `StaticWeb` |
| npm/pnpm 의존성 설치 | 1.0 GiB | `Dependencies` |
| TypeScript·Lint | 1.0 GiB | `TypeScriptLint` |
| 경량 단위 테스트 | 1.0 GiB | `UnitTest` |
| Next.js·Vite 빌드 | 1.5 GiB | `WebBuild` |
| 단일 브라우저 GUI QA | 1.5 GiB | `BrowserGui` |
| Firebase Emulator | 2.0 GiB | `FirebaseEmulator` |
| Rust/Cargo 빌드 | 2.5 GiB | `CargoBuild` |
| Playwright 다중 브라우저 QA | 3.0 GiB | `MultiBrowserGui` |
| Electron/Tauri 패키징 | 4.0 GiB | `ElectronPackage` |

예: `powershell -NoProfile -File scripts/build-storage-guardian.ps1 -Task ElectronPackage`. 스크립트는 `GO` 또는 `HOLD`, 가용 RAM, commit 여유, paging 지표, C:/F: 여유를 JSON으로 출력하고 HOLD 시 종료 코드 2를 반환한다. 임계값은 잠정 운영 기준이며 실제 메모리 사용량과 Windows 응답성을 함께 본다. 무거운 작업은 순차 실행한다. 가용 RAM이 지속적으로 0.5 GiB 미만이거나 시스템이 심각하게 느려지면 해당 개발 작업을 안전하게 중단한다.

빌드는 C: 여유 10 GiB 미만 또는 F: 여유 30 GiB 미만이면 HOLD한다. 대용량 빌드·의존성·캐시·테스트 산출물은 F:의 작업별 격리 경로에 둔다. 기존 파일·캐시는 임의 삭제하지 않으며 학교 업무 프로그램 강제 종료나 페이지 파일 변경도 하지 않는다. 로컬 자원이 부족하면 기존에 승인된 GitHub Actions 또는 Vercel 클라우드 빌드를 검토한다.
