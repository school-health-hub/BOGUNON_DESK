# THIRD-PARTY-NOTICES-DRAFT — 엔진 포함 RC용 초안(미적용)

제품 표기용 고지 index와 표시 위치의 draft. LICENSE/NOTICE 원문을 대체하지 않는다. 실제 배포물에서 원문을 보존하고 적용 범위를 확인해야 하며, 아직 제품에 반영하지 않음.

## 사용자 표기 초안

BOGUNON DESK는 로컬 HWP/HWPX 문서 처리를 위해 IeumOffice 0.14.2의 CLI 구성 일부를 사용합니다. IeumOffice는 GenOffice에 기반한 Apache License 2.0 프로젝트이며 HWP/HWPX 처리를 위해 rhwp(MIT) 등 여러 오픈소스 구성요소를 사용합니다. 해당 구성요소의 권리는 원저작자에게 있으며 각 구성요소는 자체 라이선스와 고지를 따릅니다. BOGUNON DESK는 이음오피스, GenOffice 및 한컴의 공식 제품이나 제휴·후원·보증 제품이 아닙니다.

이음오피스 원본: https://github.com/pblsketch/ieumoffice
고정 원본: https://github.com/pblsketch/ieumoffice/tree/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91
정식 배포처: https://ieumoffice.com/ , https://github.com/pblsketch/ieumoffice/releases
Apache License: https://www.apache.org/licenses/LICENSE-2.0.html

한컴 공식 공개 규격 페이지의 지정 참고 고지를 제품 UI 및 매뉴얼·도움말·소스에 넣는다.

> 본 제품은 한컴의 HWP 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다.

근거: [한컴 HWP·OWPML 문서 공개](https://online.hancom.com/support/downloadCenter/hwpOwpml). 고정 IeumOffice NOTICE 기존 문구도 원문 그대로 보존. 한컴 상표/명칭은 형식·출처 설명에만 사용.

## 배포 원문 보존 파일

| 파일 위치(제안) | 검증 기준 |
|---|---|
| resources/document-engine/licenses/LICENSE.txt | SHA-256 68e32334df324ef4fc79fad3a26487e5abac36055a484bb6c8d7ecf9d8350885; upstream raw match |
| resources/document-engine/licenses/NOTICE.txt | 0297523d46ad5d3653164b3bd406753172dfc2a947821837dbaa14b357ce211d; upstream raw match |
| resources/document-engine/licenses/LICENSE-UNICODE.txt | 4f3a46c1907819c08f5c8689ac38ea5c594c602b1da71e4a43ebac40e7c9540a; upstream raw match |
| resources/document-engine/licenses/THIRD-PARTY-NOTICES.txt | 0356c466fd4f7bdc5d683ac61bbe8455b2cc57d8debe3ee625888f90a7fce1e1; 고정 staged 원문 바이트 재검증 완료, 실제 설치본 접근성 검증 필요 |
| resources/document-engine/cli/node_modules/... 개별 LICENSE/NOTICE | FINAL-LICENSE-INVENTORY의 46 path digest 확인 및 실제 원문 설치본 포함 |
| app license 자료 | Electron/Chromium/Node 및 제품 dependencies notices 유지, Pretendard/Sniglet OFL 포함, QA 전용 제외(제품 복사 Sniglet 제외 금지) |

오프라인 상태에서도 원문 조회 가능. 제품 About/오픈소스 정보는 로컬 파일 인덱스와 설명을 보여주며 임의 실행/네트워크 요구 금지. 엔진 미포함 내부 RC에서 제공하지 않은 엔진을 공식 활성 기능으로 표시하지 않는다.

## 구성 요소별 의무 index

| 구성 | 원본 및 표시 조건 |
|---|---|
| IeumOffice/GenOffice 및 @genoffice/cli | Apache-2.0 §§2–4,6. Mainfunc, Inc. copyright 2026 및 [upstream NOTICE](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/NOTICE) 원문 포함. BOGUNON이 실제 변경한 파일이 있다면 변경·버전·위치 표시(이번 수정 없음). |
| Node 외부 47 및 CJS 내부 | FINAL-LICENSE-INVENTORY의 package/version/path 및 각 원문. MIT copyright+permission/disclaimer, BSD binary 고지·non-endorsement, ISC copyright+permission, BlueOak 원문 또는 링크(오프라인 원문 권장), Apache LICENSE/NOTICE/변경 표시, MIT-0와 CC0 원문 보존 권장. OR/AND 구분하며 actual graph 이전 모든 코드 단일 라이선스 판단 금지. |
| hwp5 | 0.1.0 Apache-2.0 및 linked crates 실제 원문. 고정 source hash/manifest 기록. |
| rhwp | @rhwp/core 0.9.1-ieum.50, upstream 0.9.1 MIT, Copyright Edward Kim 2025–2026. [vendor LICENSE 및 THIRD_PARTY_LICENSES](https://github.com/pblsketch/ieumoffice/tree/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/vendor/rhwp-core) 및 64 patch 기록 보존. Feature별 Rust crates/IJG/Unicode/Intel/PDF codec/embedded font 등 원문 확정. |
| PDFium | @embedpdf/pdfium 2.15.1 wrapper MIT Copyright (c) 2024 CloudPDF, Ji Chang, PDFium 자체 BSD/Apache 및 actual embedded vendor. [정확한 v2 source](https://github.com/embedpdf/embed-pdf-viewer/tree/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc/packages/pdfium) LICENSE/LICENSE.pdfium 원문 해시 기존 npm과 일치. FreeType/AGG/OpenJPEG/libpng/zlib/Little CMS 등 [공지 생성기](https://github.com/pblsketch/ieumoffice/blob/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91/tools/gen-third-party-notices.mjs)의 embedded 고지와 actual linked vendor 원문 대조. |
| Unicode | Unicode-3.0, 적용 데이터 및 소프트웨어 원문/저작권. Unicode 표준 문서와 데이터의 배포 조건 차이 구분. |
| 앱 Pretendard/Sniglet | OFL-1.1; 기존 원문·권리자명 보존 및 포장물 읽기 가능 위치 확인. Sniglet SHA-256 raw 동일, OFL whitespace-normalized 동일. Pacifico 제거 계약 확인. |

## 반영 체크리스트(현재 미적용)

- 제품 오픈소스 라이선스/설정 정보 및 HWP/HWPX 화면의 출처·한컴 문구 확인.
- 도움말 및 매뉴얼/사용자 설명서 동일 문구 확인.
- 소스 root README, THIRD_PARTY_NOTICES.md 및 해당 문서 엔진 관련 source에 표시; 기존 원문 손상 금지.
- 포장물 NSIS/Portable 별도 승인 후 고정 resource manifest, 원문 전체, individual notices, font bytes, install/uninstall/update 상태 검증.
- 법적 actual included code별 OR/AND/귀속·제3자 자산 확인.
- IeumOffice/GenOffice 명칭/로고는 출처 명시에만 사용, 무단 제품 브랜딩 금지.

본 고지 문구를 각 외부 원문의 전문 대용으로 쓰지 않는다.

보강 증거: Windows Run 49944700762의 원본 installer 및 CLI·WASM·라이선스 8/8 SHA 검증 PASS. CJS 2,352 module header, 111 고유 npm 이름 관측; exact build input/link graph·권리 결론은 계속 미확정. Authenticode 재검증 NOT RUN.

## Closure-03 배포물 확인 기준

동결 manifest 1,500개 전체와 staged 고지 원문의 해시를 재대조했다. 46개의 고유 npm tarball을 고정 lock SRI로 확인했고 staged 개별 고지 46개 인스턴스는 해당 공개 tarball 원문 바이트와 일치한다. 중첩 설치의 동일 패키지도 물리 경로 단위로 보존한다. 111개 CJS 이름 중 기존 SPDX와 이름이 겹치는 것은 6개다. 두 범위를 각각 원장에 두고, 이름 일치를 실제 입력·패키지 버전 또는 권리 확정에 사용하지 않는다. 실제 설치본은 고지에 대한 오프라인 접근성과 앱 배포 자산의 범위를 검증해야 한다.
