# DESK17 RESULTS — 2026-12-13 KST

**전체 판정: BLOCKED. DESK 독립 구현과 독립 검증은 완료했으나, 실제 비공개 모바일 제품·후보 SQL과의 종단 통합 검증은 완료하지 않았다. 기능 활성화·병합·운영 배포 승인을 의미하지 않는다.**

- Repository: `school-health-hub/BOGUNON_DESK` (public).
- Branch: `feature/desk17-mobile-sync`.
- Approved base: `9a2654921c6a383b72addf2b55be6b31b1326534`.
- 검증 소스: [`0e54c20e34c2825d1779a96adecc900a07a0638d`](https://github.com/school-health-hub/BOGUNON_DESK/commit/0e54c20e34c2825d1779a96adecc900a07a0638d).
- 최종 검증: [Actions run 49091087913](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49091087913), 두 job 모두 success.
- 이후 문서 checkpoint에는 이 결과와 합성 증거만 추가한다. 원격 문서 HEAD와 검증 소스 SHA는 구분한다.
- [통합 인계·재현 절차](INTEGRATION-HANDOFF.md).

## 구현 및 검증 판정

| 판정 | 항목 | 확인 범위 / 제한 |
| --- | --- | --- |
| PASS | 신규 work-items 어댑터 | 기존 AccountService의 검증·갱신·epoch·취소 신호 재사용. Main 전용 bearer 통신, 고정 API 경로, 응답 크기 제한, 쿠키·redirect 차단. |
| PASS | DESK 버전 우회 방지 | 활성화 시 기존 일정 IPC를 versioned API로 연결. expectedVersion 없는 변경 거부. 기존 직접 쓰기 egress 차단. 활성화 설정 손상·오류 시에도 legacy 쓰기로 되돌아가지 않음. |
| PASS | 일정·할 일 CRUD와 완료/취소 | 실제 Electron calendar IPC·할 일 패널과 390×844 브라우저 사이에서 검증. 서버는 독립 작성한 계약용 surrogate이며 실제 모바일 제품은 아님. |
| PASS | 중복·충돌·삭제·재시도 | stable operationId, 관측 버전, 서버 충돌, 삭제 marker 우선 적용, 응답 유실 후 정확한 본문 재전송, 암호화 outbox 확인. 미확정 생성이 있으면 다른 ID로 같은 종류를 새로 생성하지 않음. |
| PASS | 계정·캐시·대기 요청 격리 | 실제 local Auth 계정 두 개를 이용한 AccountService 전환·로그아웃, 이전 identity 거부. 늦은 응답·전송 실패 중 계정 전환은 회귀 테스트로 추가 검증. |
| PASS | 데이터 보존 | 불완전 snapshot/항목/관계 응답 거부. 마지막 정상 캐시 유지. 체크리스트 순서·완료 표시, 링크·알림, 기존 분류·중요도·메모 및 완료 전 상태를 보존하는 요청 검증. 반복/제한 항목은 편집 제한. |
| PASS | 공급자 독립성 | 로컬·Google 저장소·ID 및 기본 대상 유지. canonical 온라인 패널 분리, 자동 복사·이관 없음. 관련 회귀 테스트 실행. |
| PASS | Main / Renderer typecheck | 각각 `npx tsc -p electron-p0/tsconfig.json --noEmit`, `npx tsc -p electron-p0/tsconfig.renderer.json`. |
| PASS | 관련 회귀 테스트 | 15개 파일, **114 tests passed**. 정확한 파일 목록은 branch-only workflow에 고정. |
| PASS | 빌드 | 기존 Electron Renderer Vite build, QA UI build, Main 개발 Host 의존 모듈 TypeScript emit. Windows 패키징을 실행한 것이 아님. |
| PASS | 실제 disposable Supabase | 실제 Auth·RLS·PostgREST·RPC 사용. 16개 독립 통신 시나리오 통과. auth.uid shim 검증이 아님. 스키마·RPC는 surrogate이므로 모바일 후보 SQL의 인증·권한 검증으로 확대 해석하지 않음. |
| PASS | 합성 증거 검사·cleanup | 원본 파일 SHA-256 재검증, 화면 수동 확인, 원본 bytes 보존. 소유한 CI stack의 stop 성공. 운영 DB/데이터 접근 없음. |
| FAIL | 남아 있는 독립 gate 실패 | 없음. 앞선 실패는 수정 후 최종 소스에서 재실행했다. BLOCKED 및 NOT RUN을 PASS로 바꾸지 않음. |
| BLOCKED | 실제 모바일 제품 통합 | 공개 CI에는 비공개 모바일 source를 실행할 승인된 credential 경로가 없음. 로컬 private checkout은 있으나 C: 여유 공간 부족·F: 부재로 무거운 작업 HOLD. Cloud runtime 스킬로 환경을 확인했지만 이 세션에는 Cloud command executor가 노출되지 않음. |
| BLOCKED | 실제 모바일 후보 SQL / 전체 writer 보호 | pinned candidate·canonical bundle·기존 full-item writer·좁은 완료 RPC·반복 생성기까지 실제 Supabase에서 함께 검증해야 함. DESK fence나 surrogate의 DB 권한 차단이 이 gate를 대신하지 않음. |
| NOT RUN | 실제 모바일 제품 UI·쿠키 연동 QA | 모바일 크기 브라우저의 계약 API 검증만 실행. 실제 모바일 앱의 화면·폼·Bottom Sheet 검증으로 보고하지 않음. |
| NOT RUN | 전체 Modern Rose C 시각 회귀 | 기존 CSS·하단 내비게이션/배치 코드를 변경하지 않았음. 저장된 화면은 최소 계약 Host이며, 전체 Workspace C 또는 모바일 제품 디자인 검증 화면이 아님. |
| NOT RUN | Windows DPAPI 재시작·실제 Windows Host | Linux CI의 실제 AccountVault에 QA 전용 ephemeral AES cipher를 주입했다. Windows DPAPI 재시작 보존을 검증한 것은 아님. |
| NOT RUN | 전체 repo 테스트 / standalone lint | 관련 114개만 실행. 전체 Rust/문서 CLI 등은 실행하지 않음. 저장소에 standalone lint script가 없어 별도 lint 실행으로 표시하지 않음. `git diff --check`는 통과. |
| NOT RUN | 금지 작업 | 운영 배포·운영 DB migration/변경·PR 병합·다른 브랜치 병합·Windows 패키징·Release·업데이트 송출을 실행하지 않음. 새 유료 서비스 생성 없음. |

## 증거와 복원

최종 원본 증거는 [evidence/0e54c20e](evidence/0e54c20e)에 Git으로 보존한다. Actions artifact가 만료돼도 이 원본 파일과 해시는 브랜치에서 복원할 수 있다.

- [16 PASS / 실제 모바일 BLOCKED 원본 결과](evidence/0e54c20e/results.json).
- [원본 SHA-256 manifest](evidence/0e54c20e/manifest.json), [전체 보존 파일 inventory](evidence/0e54c20e/INVENTORY.json), [provenance](evidence/0e54c20e/provenance.json).
- [실행 로그 발췌](evidence/0e54c20e/CI-CHECKS.EXTRACT.txt): ANSI 제거·선별한 파생본이며 원본 raw log로 표시하지 않음.
- [Electron 최소 계약 Host](evidence/0e54c20e/electron-task-panel.png), [모바일 크기 계약 브라우저](evidence/0e54c20e/mobile-contract-browser.png). 실제 전체 제품 UI 증거가 아님.
- 원본 artifact ID: `16666388288`; GitHub가 보고한 archive digest: `sha256:76e03a87209d783ddf3750abce960a0bd308aba4639987f9598f6c9c9dddacab`. ZIP digest 자체를 별도로 검증한 것은 아니며, 내부 원본 파일 해시를 검증했다.

```sh
node docs/desk17/verify-evidence.mjs docs/desk17/evidence/0e54c20e
```

이 명령은 npm 설치 없이 Node 표준 모듈로 원본 파일 해시와 16 PASS / 1 BLOCKED를 확인한다. 원본에는 합성 run UUID만 포함한다. 세션 seed, 토큰, 키, Supabase status JSON, 프로필, vault, private mobile source 및 실제 학생·교직원·건강정보는 포함하지 않았다. 전용 secret scanner가 설치되어 있지 않아 패턴 검사와 수동 검토를 수행했으며 scanner coverage의 잔여 위험은 남는다.

## 다음 승인 범위 내 단계

양쪽 pinned source를 읽을 수 있는 승인된 **비공개 Cloud 실행 경로**에서 unlinked local Supabase를 구축하고 실제 모바일 후보 SQL·서버·브라우저와 이 DESK 개발 Host를 연결한다. 필요한 핀, 변수 이름, 검증 목록과 cleanup 조건은 [인계 문서](INTEGRATION-HANDOFF.md)에 있다. 그 전까지 기능 플래그는 기본 **false**이며, 운영 활성화·merge·배포 승인 요청은 제출하지 않는다.
