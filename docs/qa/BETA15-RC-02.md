# BETA15-RC-02 — 배포 자산과 업데이트 무결성

**판정 CONDITIONAL.** 네 자산의 준비와 오프라인 검증은 PASS다. GitHub 게시, 실피드 발견, 실제 설치·업그레이드는 NOT RUN이다.

- 브랜치 `release/beta15-candidate-01`, 시작 HEAD `2293aec7faee48be743d915993ef9fad9dfd1cd7`.
- 제품 SHA `dc0bf16f2ff5d7f02171e94fe35a7b978053a11e`. 최종 HEAD는 이 보고서의 커밋이다.
- [BETA15-RC-01](BETA15-RC-01.md)의 NSIS를 재사용했다. 재빌드 없이 원본 크기와 SHA-256이 일치했다. Authenticode는 `NotSigned`다.

## 배포 자산

후보 worktree의 `release-electron-p0/` 기준이다. EXE와 배포 파일은 로컬에 보관한다.

| 파일 | 바이트 | SHA-256 |
| --- | ---: | --- |
| `BOGUNON-DESK-Setup-2.0.0-beta.15-x64.exe` | 215206529 | `fbb3c7093b862abf4920dba0c60973b6f4ee5e249692bffa39aecf82a49615a4` |
| `bogunon-update.json` | 1112 | `9de142d55d6999653ff01a0aabcd8a25474d4302f09ed008faad03846179725a` |
| `SHA256SUMS.txt` | 280 | `e1a764742b33fa09176348021a57acfc151a00cc30f3e2246216fcae2e198c5e` |
| `RELEASE-NOTES.txt` | 593 | `7e47907a4444d91c4b144894ea2046de07b405bc2a6d23165cc8e14d72a25f9e` |

`SHA256SUMS.txt`에는 EXE·매니페스트·릴리스 노트 해시가 있다. 매니페스트에는 기존 Windows 사용자 보호 저장소의 Ed25519 키로 서명했다. schema 2, beta 채널, `2.0.0-beta.15`와 배포 예정 태그 `v2.0.0-beta.15`의 EXE URL을 beta.14 공개키와 검증 코드로 검증했다. 발행은 `2026-11-30T00:13:38.761Z`, 만료는 `2026-12-30T00:13:38.761Z`(한국 시각 09:13:38.761)다. 만료되면 같은 신뢰 체인으로 다시 서명하고 파일 해시를 갱신해야 한다.

## 검증

- beta.14 패키지 ASAR에서 추출한 업데이터와 설정으로 모의 GitHub 카탈로그의 후보를 발견했고, **실제 후보 EXE**를 격리 캐시로 내려받아 크기와 해시를 검증했다.
- 위조 서명, 버전과 URL 불일치, 다운그레이드, 만료 경계, 같은 크기의 다운로드 변조를 거부했다. 캐시 변조는 동의 전에 막혔고, 동의 대기 중 바뀐 파일도 설치 직전 재검증에서 거부됐다. 취소 후 설치 호출은 0회였다.
- 업데이트 동의·미저장 원고 보호 관련 집중 테스트 13/13 PASS. 후보 main에서 업데이트 최종 동의 뒤 미저장 원고 보호가 완료돼야 설치 도우미로 가는 순서를 확인했다. 실제 설치 경로의 GUI는 NOT RUN이다.
- 운영 beta.14 설치본·프로필·다운로드 캐시와 Windows 자동 시작 등록은 건드리지 않았다. 학교 PC 종료·재시작, GitHub Release 게시 및 기존 beta.14 자산 변경은 수행하지 않았다.

로컬 검증 스크립트·로그는 `artifacts/verify-beta15-rc02.mjs`와 `artifacts/rc02-offline.log`에 있다. 원격 보존은 `git ls-remote origin refs/heads/release/beta15-candidate-01`, `git rev-list --left-right --count HEAD...@{upstream}`, `git status --short --branch`로 대조한다.