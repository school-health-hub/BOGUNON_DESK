# Windows focused failure 분석

## 공통 원인

네 실패의 공통 원인은 `document-engine.test.ts`가 `os.tmpdir()` 아래를 허용 root로 사용한 것이다. GitHub Windows runner의 `D:\a\_temp` 조상에는 junction/reparse 경로가 존재한다. `DocumentPathPolicy`는 root부터 volume root까지 link를 거부하므로 실제 승인 계약대로 `linked path` 또는 `PATH_FORBIDDEN`을 반환했다.

실제 Main/IPC harness는 물리 checkout 아래 격리 root를 사용했고 같은 제품 코드로 모든 정상·거부 계약을 PASS했다. 따라서 허용 root 또는 link 보호 수준을 낮추지 않았다.

## 네 항목 분류

1. **Symlink traversal 오류 문구 불일치** — Windows 환경 차이 + 테스트 구현 결함. 외부 파일 검사 전에 runner temp 조상 link가 탐지돼 `outside root` 대신 `linked path`가 발생했다. fixture root 정정 후 외부 root와 명시적 symlink가 각각 의도대로 거부된다.
2. **HWPX 생성·재열기 응답 불일치** — 테스트 구현 결함. service capability/root 준비가 link 정책에서 fail-closed되어 후속 정상 응답 기대와 달랐다. 물리 root에서 생성·재열기 PASS.
3. **HWP 읽기 `PATH_FORBIDDEN`** — 테스트 구현 결함 + Windows 환경 차이. 정상 HWP가 아니라 허용 root 조상의 reparse 경로가 거부 원인이었다. 물리 root에서 HWP 읽기 PASS.
4. **손상·overwrite·외부 경로 응답 불일치** — 테스트 구현 결함. 개별 문서 계약 전에 fixture root가 거부됐다. 정정 후 `CORRUPT_DOCUMENT`, `OUTPUT_EXISTS`, `PATH_FORBIDDEN`과 기존 파일 보존이 PASS.

## 수정

fixture base를 `os.tmpdir()`에서 repository 내부 `.desk22-document-engine-tests`로 변경하고 종료 시 완전 삭제한다. 테스트 기대값, 제품 정책 및 오류 코드는 변경하지 않았다.

제품 구현 결함: **0건**. 서비스 계약 불일치: **0건**. 보안 완화: **없음**.
