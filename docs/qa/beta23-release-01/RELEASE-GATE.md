# BETA23-RELEASE-01 · 공개 직전 인계

판정은 **초안 준비 PASS / 공개 승인 HOLD**다. 기존 Windows 설치·격리 업데이트 PASS 및 제품 PNG를 재사용했다.

## 승인본과 등록 상태

- 제품 Source `bb1a9cc373c1ed1be5f80d8396653d15173f0586`, Packaging SHA `d7479f912340c3a4981f614cf4075b579a99195a`
- [비공개 GitHub prerelease 초안](https://github.com/school-health-hub/BOGUNON_DESK/releases/tag/untagged-fa798db2a8ec9d9da430), 예정 태그 `v2.0.0-beta.23`
- [초안 등록·서명 CI PASS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49510829691)
- 초안의 EXE 두 개, 매니페스트, SHA256SUMS와 릴리스 노트를 GitHub API에서 확인했다. EXE 두 개의 서버 SHA-256은 승인 값과 일치한다. 초안 매니페스트를 내려받아 제품 검증기로 직접 검사했다.

| 자산 | 바이트 | SHA-256 |
| --- | ---: | --- |
| NSIS | 227807439 | `2f1861e1adaa928ed8d7156e5319376b40f2a603e465cb8e70eba5157ef3b06e` |
| Portable | 204926458 | `59aba1addda4c56328565ee60e7facb316cdcfe3e7ca6f4fb0c06233e5e01976` |
| `bogunon-update.json` | 1263 | `3c8d2abe8d59bca9ebc5566124388af7b8975e1f2b96ec38de689590e763db63` |

## 공개 전 결정

1. **기존 공개 beta.15 전환.** 승인한 beta.23 매니페스트는 beta.20·21·22 신뢰 설정과 호환한다. 기존 공개 beta.15의 고정 키에서는 실제 매니페스트가 서명 검증에서 거부된다. beta.15 사용자는 공식 홈페이지 NSIS로 한 번 설치하거나, 별도 승인된 키 전환 버전이 필요하다. 기존 보호 키 및 서명 정책을 유지했다.
2. **운영 서명 만료.** 서명 유효기간은 2027-01-14 18:44 KST까지다. immutable 공개 후 같은 태그에서 파일 교체가 불가능하므로, 이 후보를 게시한다면 만료 전에 다음 유효 공개 버전을 준비해야 한다. 만료 후에는 검증형 사이트가 기존 fallback을 표시하고 구버전 앱에서 이 업데이트를 거부한다. 직접 EXE 공개 링크는 GitHub의 공개 상태에 따른다.
3. **Immutable과 Production 대상.** 기존 beta.15 Release는 immutable로 확인했다. 새 Release의 게시 시 immutable 적용 여부를 GitHub 설정에서 확인한다. 설정 API는 이 연결에서 HTTP 403이었다. 홈페이지 Production 배포 대상과 공식 `/download` URL도 배포 담당 경로에서 확인한다. Production 게시와 별개로 검증된 홈페이지 준비 커밋은 [19430729](https://github.com/school-health-hub/BOGUNON_DESK_WEB/commit/19430729ccfc4edfd2b3b8af1ffc3a2ec64629ce)이다.
4. **Windows 게시자 정책.** 두 EXE는 Authenticode NotSigned다. 양쪽 설치 안내에 SmartScreen과 기관 정책 제한을 명시했다. 게시자 서명이 필수인 환경은 현재 배포 대상에서 제외한다. 기존 Ed25519 매니페스트는 업데이트 무결성을 검증한다.

## 승인 후 검증 순서

- 홈페이지 준비 커밋을 승인된 Production 경로에 반영한다. 공개 카탈로그가 beta.23을 제공하기 전에는 기존 공개판만 노출한다.
- immutable 적용을 확인한 뒤 자산과 Source 검사를 통과한 초안을 공개한다. 같은 공개 이벤트가 다운로드와 앱의 운영 업데이트 발견을 활성화한다. 기존 수다리 알림과 사용자 동의 흐름을 사용한다.
- 비로그인 접근이 가능한 환경에서 다음 읽기 전용 게이트를 실행한다. 두 EXE의 전체 바이트 해시, GitHub 메타데이터, 실제 서명 및 홈페이지 버전·두 링크가 모두 일치해야 한다. 홈페이지 캐시의 재검증 주기는 15분이다.

```sh
node --experimental-strip-types scripts/qa/beta23-release-gate.mjs public 'https://<승인된-홈페이지>/download'
```

홈페이지 테스트 14개 PASS. 초안과 실제 서명본을 사용한 공개·immutable 모의 카탈로그 검사도 PASS다. 공개 beta.23 URL은 준비 중 HTTP 404였으며 실제 공개 다운로드와 Production 화면 검증은 승인 후 게이트로 남긴다. 기존 Windows 실행과 화면 촬영은 반복하지 않았다. Local Computer Use 제약은 이번 출시 기술 판정과 별도다.
