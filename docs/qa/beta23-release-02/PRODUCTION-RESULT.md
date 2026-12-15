# BOGUNON DESK 2.0 beta.23 · 최초 공식 공개 결과

2026-12-15 19:10:53 KST에 승인된 Windows x64 beta.23을 공개했다.

- [공식 홈페이지](https://bogunon-desk-web.vercel.app) · [다운로드](https://bogunon-desk-web.vercel.app/download)
- [공식 GitHub Release](https://github.com/school-health-hub/BOGUNON_DESK/releases/tag/v2.0.0-beta.23) · 공개 prerelease, immutable 확인
- Vercel Production `dpl_EZck7qQv9SHTCJW2vHFMeqvB4Em8` · 승인 홈페이지 커밋 `2d24797f42f7780b1bc123c9072e6844a0d292ad`의 배포 입력 77개를 SHA-1로 고정했다. Vercel Hobby의 비공개 조직 Git 연동 제한으로 동일 프로젝트에 파일 업로드 방식을 사용했다.
- 제품 Source `bb1a9cc373c1ed1be5f80d8396653d15173f0586` · Packaging SHA `d7479f912340c3a4981f614cf4075b579a99195a`. 공개 태그가 제품 Source를 직접 가리키는 것을 확인했다.

| 공개 실행 파일 | 실제 바이트 | SHA-256 |
| --- | ---: | --- |
| [NSIS](https://github.com/school-health-hub/BOGUNON_DESK/releases/download/v2.0.0-beta.23/BOGUNON-DESK-Setup-2.0.0-beta.23-x64.exe) | 227807439 | `2f1861e1adaa928ed8d7156e5319376b40f2a603e465cb8e70eba5157ef3b06e` |
| [Portable](https://github.com/school-health-hub/BOGUNON_DESK/releases/download/v2.0.0-beta.23/BOGUNON-DESK-2.0.0-beta.23-win-x64.exe) | 204926458 | `59aba1addda4c56328565ee60e7facb316cdcfe3e7ca6f4fb0c06233e5e01976` |

[공개 후 자동 검수 PASS](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49515031801). 비로그인 홈페이지, 다운로드 버전과 양쪽 링크, 사진 16장 전체 해시, 설명서·개인정보처리방침·지원, 공개 카탈로그의 immutable 메타데이터, 매니페스트 Ed25519 서명과 양쪽 EXE의 실제 전체 해시를 확인했다. 최초 조회에서 홈페이지는 준비 문구를 반환했고 재검증 주기 후 두 링크를 표시했다. [독립 다운로드·서명 검증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49517428676)

운영 beta 카탈로그에 beta.23이 노출됐다. Windows 기존 수락과 SUDARI 업데이트 동의는 승인된 CI 증거를 재사용했다. 매니페스트 만료는 2027-01-14 18:44 KST이며 14일·7일 전 점검 절차는 기존 인계를 따른다. 최초 설치는 홈페이지의 고정 파일 해시로 계속 제공한다. 두 EXE Authenticode는 NotSigned로 SmartScreen과 기관 정책이 적용될 수 있다. 내부 사진 전달 초안은 draft=true를 확인했다.
