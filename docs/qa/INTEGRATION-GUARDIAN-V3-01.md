# INTEGRATION-GUARDIAN-V3-01

- 제품 Source SHA `efc3c983ab09e5fe565c5f49b79b5344bf9006ab`
- 분기 기준 `b1d0a755cb63ba3f0ad5674ef0efd11667bfe61a`
- 대상 브랜치 `codex/integration-guardian-v3-01`
- 판정은 작업별 정책과 보호 래퍼 검증 PASS, GC-09 전체 로컬 빌드 경로 연결 CONDITIONAL이다.

## 선별 반영

[GC-09 통합 감사](INTEGRATION-GC09-01.md)에서 확인한 누락을 기준으로 작업했다. `fb7f926`의 `AGENTS.md`, `scripts/BUILD-STORAGE.md`, `build-environment.mjs`, `build-environment.test.mjs`, `run-with-build-env.mjs`와 `b9aa388`의 `measure-storage.ps1`, `prepare-local-build.mjs`를 선별했다. GC-09에 이미 있는 `scripts/build-storage-guardian.ps1`의 이전 RAM 값을 V3와 일치시켰다. 테스트는 Windows에서 추가 설치 없이 실행할 수 있도록 Node 내장 러너를 사용한다. CI 워크플로와 제품 소스는 그대로다.

작업별 RAM 기준은 [빌드 저장소 정책](../../scripts/BUILD-STORAGE.md)에 정리했다. 정적 작업과 기존 앱 사용에는 고정 RAM 기준을 적용하지 않으며, 경량 검사는 0.75 GiB, 프런트엔드 빌드와 설치는 1.0 GiB, 전체 패키징은 4.0 GiB다. C: 10 GiB, F: 30 GiB 및 F: 격리 조건을 유지한다. 시스템 불안정 시 해당 작업을 중단한다.

## 검증 및 제한

- `node --test scripts/build-environment.test.mjs` 19 PASS. 작업별 RAM 경계, C:/F: 최소 공간, F: 레이아웃과 worktree별 격리, GitHub Actions 환경 유지.
- Windows PowerShell UnitTest 사전 점검 GO. 관측값은 RAM 0.82 GiB, commit 여유 12.94 GiB, C: 11.66 GiB, F: 115.19 GiB. C: 권장 20 GiB 경고는 정상이다.
- F: 격리 fixture에서 래퍼를 실제 실행했다. 자식 프로세스의 TEMP/TMP, Cargo 대상, npm·Electron 캐시 환경변수와 build/dist/release-electron-p0 junction의 실제 F: 대상을 확인했다. 실제 컴파일·설치는 수행하지 않았다.
- 기존 직접 npm 진입점과 커스텀 QA는 별도 검토가 필요하다. GC-09 루트 Vite에는 캐시 훅이 없어 래퍼 사용 시 차단된다. Electron 하위 Vite 캐시 및 네이티브 CLI 패키징의 crate-local Cargo 경로는 연결이 남아 있다. 해당 로컬 빌드 경로와 CI 실제 실행, 전체 패키징은 NOT RUN이다.
- 공개 GitHub 게시 범위는 정책·가드·테스트·문서다. 빌드 결과, 개인 일정, 인증·Vault 자료는 제외했다. 게시 파일에 대해 변경 문맥과 일반 비밀값 패턴을 검사한다. 전용 scanner는 NOT RUN이다.

## Dock 복원 인계

이 문서를 포함한 원격 브랜치의 HEAD를 Dock 복원 기준으로 사용한다. 게시 후 `git ls-remote --heads origin codex/integration-guardian-v3-01`, `git rev-list --left-right --count HEAD...@{upstream}`, `git status --short --branch`로 동기화와 변경 상태를 확인한다. Dock 버튼별 계약은 [기준선 감사](INTEGRATION-GC09-01.md)의 표를 따르며, 로컬 빌드가 필요한 검증은 출력 경로를 먼저 점검한다.
