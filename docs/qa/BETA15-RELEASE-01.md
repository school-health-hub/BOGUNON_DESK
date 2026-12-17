# BETA15-RELEASE-01 — beta.15 게시 및 운영 업데이트

**판정 CONDITIONAL.** GitHub 게시와 공개 다운로드 확인, 운영 프로필 백업까지 PASS다. 운영 설치·재실행 및 설치 후 데이터 대조는 사용자 승인 단계에서 대기 중이다.

## GitHub

- [v2.0.0-beta.15](https://github.com/school-health-hub/BOGUNON_DESK/releases/tag/v2.0.0-beta.15)는 공개·불변 prerelease다. 태그는 제품 Source SHA `dc0bf16f2ff5d7f02171e94fe35a7b978053a11e`를 가리킨다.
- draft에 4개 자산의 등록 상태, 이름, 크기, GitHub SHA-256을 대조한 뒤 공개했다. 공개 URL에서 네 파일을 새로 내려받아 바이트 수와 SHA-256을 원본과 대조했다.
- 기존 beta.14 Release와 자산에는 변경 작업을 하지 않았다.

| 공개 자산 | 바이트 | 다운로드 SHA-256 |
| --- | ---: | --- |
| `BOGUNON-DESK-Setup-2.0.0-beta.15-x64.exe` | 215206529 | `fbb3c7093b862abf4920dba0c60973b6f4ee5e249692bffa39aecf82a49615a4` |
| `bogunon-update.json` | 1112 | `9de142d55d6999653ff01a0aabcd8a25474d4302f09ed008faad03846179725a` |
| `SHA256SUMS.txt` | 280 | `e1a764742b33fa09176348021a57acfc151a00cc30f3e2246216fcae2e198c5e` |
| `RELEASE-NOTES.txt` | 593 | `7e47907a4444d91c4b144894ea2046de07b405bc2a6d23165cc8e14d72a25f9e` |

설치된 beta.14 ASAR에서 추출한 업데이터가 실제 GitHub 피드에서 beta.15를 발견했고, 기존 공개키로 매니페스트를 승인한 뒤 격리 캐시에 EXE를 다운로드해 크기·SHA-256을 검증했다. 운영 설치 호출 없이 검증했다. Authenticode는 `NotSigned`다.

## 운영 PC

- 설치된 EXE와 ASAR에서 beta.14를 확인했다. 운영 앱 프로세스가 없는 상태에서 사용자와 SYSTEM에만 접근을 허용한 새 백업을 만들었다. 원본의 복사 전·후와 백업에서 상대 경로·크기·SHA-256이 모두 일치했다. 파일 7,382개, 디렉터리 3,511개다. 백업과 파일별 인벤토리는 Windows PC 로컬에만 보관했다.
- 백업 확인 후 기존 beta.14를 실행했다. 설치 승인과 실행은 사용자가 앱 안에서 진행하는 단계로 남겼다. beta.14에서 이번 업데이트를 시작할 때의 마지막 확인은 기존 Windows 메시지 박스다. beta.15의 Soft Rose 설치 확인창은 [RC-01](BETA15-RC-01.md)의 격리 GUI에서 검증했다.
- 운영 앱에서 이어지는 실제 설치·재실행, 보안 경고 유무, 새 버전 GUI, 주요 설정과 업무 데이터 보존은 아직 NOT RUN이다. Windows 로그아웃·재시작·종료 또는 실제 로그인 자동 실행도 NOT RUN이다.

최종 HEAD는 이 문서의 커밋이다. `release/beta15-candidate-01`의 로컬·원격 HEAD와 divergence는 push 직후 확인한다.