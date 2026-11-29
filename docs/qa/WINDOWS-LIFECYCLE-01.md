# WINDOWS-LIFECYCLE-01 — Windows 로그인과 세션 종료

판정 **CONDITIONAL**. 격리 Windows Electron과 집중 테스트를 통과했다. 실제 Windows 종료·재시작·로그아웃 및 설치 앱의 로그인 등록·로그인 재실행은 NOT RUN이다.

- 기준 HEAD `690de9441d227ae1c9faf26750f069fdc72144d6`
- 이전 제품 Source SHA `7b879bc3fb3adfb178812c9f85da34993d3b506c`
- 이번 제품 Source SHA `60aec5c860d4712b3f30a14096cac5e1a9a0c427`
- 브랜치 `codex/windows-lifecycle-01`. 최종 HEAD는 이 보고서를 추가한 커밋이다. `git rev-parse HEAD`로 확인한다.

## 원인과 종료 경로

기준 main은 일반 창의 `close`에서 조건에 따라 창을 트레이로 숨겼고, 일반 앱의 `before-quit` 또는 트레이 메뉴에서 소식지 보호와 저장 마무리를 시작했다. Windows 세션에는 별도의 이벤트 경로가 필요하다. 기준에는 `query-session-end`와 `session-end` 구독이 없었다. 학교 PC의 실제 종료 지연 화면은 재현하지 않았다.

- 일반 창 닫기와 트레이 완전 종료는 기존 동작을 유지한다. 미저장 소식지가 있으면 기존 확인창이 계속 편집, 실제 저장 성공 후 종료, 명시적 폐기 선택을 처리한다.
- Windows가 종료·재시작·로그아웃을 요청하면 `query-session-end`에서 미저장 원고(보관한 임시 원고 포함), 진행 중인 원고 처리 또는 기존 동의가 있을 때만 취소를 요청한다. 미저장 위험이 있으면 기존 소식지 보호를 호출한다. 계속 편집 또는 저장 실패·취소 후 Windows 종료를 원할 때는 작업을 해소하고 Windows 종료를 다시 요청한다.
- `session-end`는 취소할 수 없다. 이후에는 중복 초기화를 막고 앱이 관리하는 업데이트 요청·확인, 트레이, Palette와 보조 리소스를 정리한다. 저장 대기열은 가능한 만큼 완료하며 한 저장소가 실패해도 다른 저장소의 완료를 기다린다.
- 업데이트 설치는 기존 검증·사용자 동의·소식지 보호·설치 도우미 순서를 따른다. 강제/critical 종료에서는 Windows가 앱 실행 시간을 제한할 수 있다. 원고 자동 저장이나 강제 종료 중 데이터 보존을 보장하지 않는다.
- 참고 [Electron BrowserWindow 세션 이벤트](https://www.electronjs.org/docs/latest/api/browser-window#event-query-session-end-windows), [앱 이벤트와 로그인 API](https://www.electronjs.org/docs/latest/api/app).

## 로그인 자동 실행

설정 → 시작 및 종료. 설치된 Windows Electron에서 현재 EXE에 해당하는 등록을 읽는다. 등록이 없으면 OFF이며 앱 시작 때 새 등록을 쓰지 않는다. 사용자 토글에만 현재 사용자 등록을 쓰거나 해제하고, Windows에서 다시 읽어 변경 성공을 판정한다. 기존 등록 이름과 인자는 유지하며, 활성화된 시스템 범위의 등록은 읽기 전용이다. 기존 단일 인스턴스 잠금과 기존 프로필 복원 경로를 사용한다. 설치 경로가 유지되는 업데이트에서는 같은 실행 파일 경로의 등록을 사용한다. 실제 업데이트 후 유지 시험은 NOT RUN이다.

## 검증

| 항목 | 상태 | 범위 |
| --- | --- | --- |
| TypeScript와 Electron production build | PASS | 루트 TypeScript 및 Electron 빌드의 main·renderer·tests 검사 |
| 집중 회귀 47/47 | PASS | 로그인 등록 API 대역 5개, 기존 소식지·quit 결정·업데이트 서비스·확인창 42개 |
| Windows 설정 화면과 토글 | PASS (격리·대역) | 실제 Windows GUI의 비활성 격리 상태와 로그인 등록 대역의 ON/OFF 비교 |
| Windows 세션 이벤트 처리 | PASS (모의 이벤트) | 격리 BrowserWindow의 깨끗한 세션 종료 후 exit 0, 미저장 시 veto, 중복 확인창 방지, 계속 편집 후 원고 유지 |
| 일반·트레이 종료 | PASS (집중·격리) | 기존 닫기 계약의 회귀 테스트, 격리 GUI에서 명시적 폐기 선택 후 정상 종료 |
| 앱 재실행 | PASS (격리) | 같은 합성 프로필에서 Palette 표시, desktop.json 유지, 두 번째 인스턴스 즉시 종료 |
| 실제 Windows 종료·재시작·로그아웃, 종료 지연 화면 | NOT RUN | 학교 PC 운영 세션 유지 |
| 실제 로그인 등록·부팅, 설치 업데이트 후 등록 유지 | NOT RUN | 운영 계정의 Windows 시작 설정 보존. 별도 테스트 계정에서 ON/OFF 및 로그인 반복 필요 |
| git diff --check | PASS | 제품 변경 및 문서 |

학교 PC의 원본 캡처는 격리 창만 포함한다. 캡처와 로컬 검증 스크립트는 이 worktree의 Git 제외 `artifacts/`에 보관한다.

| 파일 | SHA-256 |
| --- | --- |
| `artifacts/windows-lifecycle-01/settings-isolated.png` | `365edf2d3b6243c1c5fdd42d0a7affbac9a49f62fcaaa0038313399643205f75` |
| `artifacts/windows-lifecycle-01/settings-on-mock.png` | `7e5faccffbc872d1f2d7ad8eaca1eb5f72b2f1189e7c84f5ce6c02d5c9b90626` |
| `artifacts/windows-lifecycle-01/newsletter-session-guard.png` | `252fbec0610643f5b57be7ac7512bd7ffc167879b90012d4bf955c07eee1ea3b` |
| `artifacts/windows-lifecycle.mjs` | `b9790f475a192121e4414dbbaa3a49d25214a9e9a6f301b6f96d54e25c49d09f` |

운영 beta.14와 운영 사용자 데이터를 건드리지 않았다. 원격 HEAD·divergence·worktree 상태는 게시 직후 `git ls-remote origin refs/heads/codex/windows-lifecycle-01`, `git rev-list --left-right --count HEAD...@{upstream}`, `git status --short --branch`로 확인한다.
