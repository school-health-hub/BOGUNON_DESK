# BETA15-RC-01 — Windows x64 후보

**CONDITIONAL**. NSIS 후보 제작, 후보 내부의 앱 실행, 통합 집중 검증은 PASS다. 실제 설치·beta.14 업그레이드와 Windows 로그인·종료·재시작·로그아웃은 NOT RUN이다.

## 소스와 변경

- 통합 시작 HEAD `7100f5e896448f5ec0fcd82e185f8225a7c0e59f` (`codex/popup-ux-implement-02`)
- 시작 제품 SHA `a68a35e429341eb64b513beda9bcdc781dab64a5`
- 후보 제품 SHA `dc0bf16f2ff5d7f02171e94fe35a7b978053a11e`, 작업 브랜치 `release/beta15-candidate-01`. 최종 HEAD는 이 보고서를 포함한 커밋이다.
- POPUP-UX-IMPLEMENT-01 `7b879bc3`, WINDOWS-LIFECYCLE-01 `60aec5c8` 및 POPUP-UX-IMPLEMENT-02 `a68a35e4`가 시작 HEAD의 조상임을 확인했다.
- 제품 변경은 `electron-p0/package.json`의 `2.0.0-beta.15` 한 줄이다. root/Tauri 버전, lockfile, appId, 사용자 데이터 경로, NSIS 설치 설정과 업데이트 구성을 유지했다. ASAR의 계정·업데이트 설정을 beta.14 패키지와 대조했다.

## 검증

| 항목 | 결과 |
| --- | --- |
| TypeScript | PASS. 루트 및 Electron main·renderer·tests |
| Electron production build | PASS. 깨끗한 소스 SHA와 `dirty:false`가 패키지 안에 있음 |
| 집중 회귀 | PASS 49/49. 공통 팝업, 소식지 보호, 업데이트 계약·동의, 자동 실행 설정 |
| 이전 업무 회귀 | POPUP-UX-IMPLEMENT-02의 130/130 기록 확인. 새 후보에서 전체 반복 생략 |
| 패키징 누락 | PASS 3/3. 추출 ASAR와 win-unpacked ASAR 내용이 같고 Main/Preload 런타임, Palette, 설정 및 업데이트 진입점 확인 |
| 업데이트 호환성 | PASS (정적·오프라인). beta.15가 beta.14보다 높고 beta 채널 및 공개키 설정 일치. 게시·실제 업데이트는 NOT RUN |
| Windows GUI | PASS. **NSIS에서 추출한 앱**으로 `app.getVersion()=2.0.0-beta.15`, Dock·Palette, 시작 설정 화면, 공문 확인 취소·승인, 모의 업데이트 최종 확인과 초기 안전 포커스 |
| 종료와 프로필 | PASS (격리·모의). clean query, 모의 session-end 뒤 exit 0, 같은 합성 프로필 재실행과 desktop.json 일치, 일반 종료. QA 잔여 프로세스 0 |
| 실제 설치/로그인/OS 세션 종료 | NOT RUN. 설치 EXE 미실행. Windows 종료·재시작·로그아웃 및 실계정 자동 실행 미실행 |

## NSIS

- `release-electron-p0/BOGUNON-DESK-Setup-2.0.0-beta.15-x64.exe`
- 크기 `215206529` bytes
- SHA-256 `fbb3c7093b862abf4920dba0c60973b6f4ee5e249692bffa39aecf82a49615a4`
- Authenticode `NotSigned`. 설치본과 추출 앱의 FileVersion 모두 `2.0.0-beta.15`.
- ASAR SHA-256 `6013a7251b7b8852c5b44e74f282484a51f7a712cc19a08f11d59d05ab332c4f`.
- 설치 규격과 helper 관련 소스가 beta.14 패키징 SHA와 일치함을 확인했다. 변경 없는 helper EXE 5개를 beta.14의 검증된 패키지에서 복사하고 새 후보의 추출본에서 바이트로 대조했다. 이전 NSIS의 중간 출력 파일 분리 래퍼를 후보 전용 경로에 재사용했다.
- beta.14 기존 설치 후보 해시 `3a75ff727e2bf4edfcfdf93a0299bbfd68aadcb66c048bd8f0603b3b6de1754d` 일치. 운영 앱, 프로필 및 Release 자산은 변경하지 않았다.

## 학교 PC 로컬 증거

`artifacts/beta15-gui/`의 격리 Windows 캡처와 `artifacts/`의 빌드 로그·검증 스크립트를 보관했다. 설치 파일과 원본 캡처는 Git에 포함하지 않았다.

| 캡처 | SHA-256 |
| --- | --- |
| `startup.png` | `365edf2d3b6243c1c5fdd42d0a7affbac9a49f62fcaaa0038313399643205f75` |
| `update-confirmation-fixture.png` | `2ad2dbd68dd0aa641e16d7d29d03e2422760fa6a1c314dded2e2853d9bc89cfa` |
| `work-confirmation.png` | `91c63c472f6017074f30f20ea89ef10f4b24a79c8539d1fb66355839452c8727` |

원격 보존은 `git ls-remote origin refs/heads/release/beta15-candidate-01`, `git rev-list --left-right --count HEAD...@{upstream}`, `git status --short --branch`로 대조한다.