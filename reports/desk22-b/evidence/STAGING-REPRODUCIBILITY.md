# Staging 재현성 증거

- 신규 detached worktree: `d07b123b02d2248ca6586160b1cb293969426bfb`
- 첫 실행: 1,500 files, 83,108,165 bytes, manifest `db52036a...f8c5`, 성공
- 동일 asset 두 번째 실행: `previousManifest: identical`, 같은 manifest digest, 성공
- Vitest synthetic clean checkout: 최초/반복, unsafe target, addon 유입 실패 보존 PASS
- 실제 installer 해제 경로 검색: `resources/cli/genoffice.cjs` 단일 후보
- 임시 검증 worktree는 결과 확인 후 Storage Guardian에 따라 제거함
