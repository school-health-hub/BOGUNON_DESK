# THIRD-PARTY NOTICES DRAFT — 미적용, 제품 코드 변경 없음

본 문서는 고지의 구조와 사용자 표기 초안이다. 원본 LICENSE/NOTICE 전문이나 third-party notices 원문을 대체하지 않는다. 비공개 동의 사실, 당사자 식별자나 사적 발언은 제품 문구에 넣지 않는다. 원본 공개 저작권 고지는 원문대로 보존한다.

## 제품용 문안 초안

BOGUNON DESK의 로컬 HWP/HWPX 문서 처리 기능은 IeumOffice 0.14.2의 CLI 구성 일부를 사용합니다. IeumOffice는 GenOffice(Apache-2.0)를 기반으로 하며 rhwp(MIT) 등을 포함합니다. 구성 요소는 각각의 라이선스 및 고지에 따릅니다. BOGUNON DESK는 해당 프로젝트나 한컴의 공식 제품·제휴·후원 또는 보증 제품이 아닙니다.

- 원본: https://github.com/pblsketch/ieumoffice/tree/bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91
- 공식 배포처: https://ieumoffice.com/ 및 https://github.com/pblsketch/ieumoffice/releases
- 법적 고지: https://ieumoffice.com/legal.html
- 라이선스: https://www.apache.org/licenses/LICENSE-2.0

한컴 공개 규격의 지정 문구(문서 형식 참고 고지):

> 본 제품은 한컴의 HWP 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다.

근거: https://online.hancom.com/support/downloadCenter/hwpOwpml. 문구는 공식적으로 지정된 공개 고지이며 사용자·개발자 간 사적 발언 인용이 아니다. 원본 규격 자체를 재배포하는 경우 원본/복사본 및 최신 규격 조건 별도 준수.

## 오프라인 고지 원문 및 경로 계획

| 엔진 포함 배포 시 위치(제안, 미적용) | 원본 SHA-256/검증 |
|---|---|
| resources/document-engine/licenses/LICENSE.txt | 68e32334df324ef4fc79fad3a26487e5abac36055a484bb6c8d7ecf9d8350885 |
| resources/document-engine/licenses/NOTICE.txt | 0297523d46ad5d3653164b3bd406753172dfc2a947821837dbaa14b357ce211d |
| resources/document-engine/licenses/LICENSE-UNICODE.txt | 4f3a46c1907819c08f5c8689ac38ea5c594c602b1da71e4a43ebac40e7c9540a |
| resources/document-engine/licenses/THIRD-PARTY-NOTICES.txt | 0356c466fd4f7bdc5d683ac61bbe8455b2cc57d8debe3ee625888f90a7fce1e1 |
| resources/document-engine/cli/node_modules/... | Closure-03의 46개 물리 개별 고지 원문/해시 및 전체 고정 manifest 유지 |
| app의 기존 third-party license 자료 | Electron/Chromium/Node, 기존 dependency/OCR/폰트 고지 유지. 앱 글꼴 Pretendard·Sniglet OFL 원본 제공, Pacifico 제외 계획 및 실제 패키지 검증 분리 |

원문 바이트 해시는 선행 검증 결과 재사용. 부족한 실제 포함 구성의 원문은 별도 추가하되 기존 고지를 덮어쓰거나 삭제하지 않는다. 원문 라이선스 세트의 목록 및 파일별 SHA 확정 뒤 manifest/패키징 변경을 별도로 검토한다. UI는 정해진 로컬 고지 목록만 읽으며 임의 로컬 경로, 임의 IPC, 네트워크 호출을 열지 않는다.

## 공식 라이선스 의무 인덱스

| 종류/대상 | 주요 조건 | 원문 |
|---|---|---|
| Apache-2.0 (IeumOffice/GenOffice/CLI, hwp5) | 라이선스 사본 제공, 변경 파일의 표시, 관련 귀속·특허·상표 고지 보존 및 NOTICE 읽을 수 있도록 유지, 상표 권한 미부여 및 특허 제한 확인 | https://www.apache.org/licenses/LICENSE-2.0 |
| MIT (rhwp 및 기타) | 포함된 원본 저작권·허가문 및 면책문 보존 | https://opensource.org/license/mit |
| BSD-2-Clause/BSD-3-Clause | 원문 저작권·조건·면책을 배포 문서/자료에 포함; 3-Clause 비보증 명칭 조건 | https://opensource.org/license/bsd-2-clause ; https://opensource.org/license/bsd-3-clause |
| ISC | 저작권·허가·면책 보존 | https://opensource.org/license/isc |
| BlueOak-1.0.0 | 규정된 라이선스 사본 또는 해당 링크 전달; 오프라인 원문 제공 권장 | https://blueoakcouncil.org/license/1.0.0 |
| MIT-0/CC0-1.0 | MIT-0는 MIT의 귀속 조건 없는 허가 형태, CC0는 적용 가능한 권리 포기·fallback 허가. 출처·원문 보존 권장, 타인의 권리까지 포기로 간주하지 않음 | https://opensource.org/license/mit-0 ; https://creativecommons.org/publicdomain/zero/1.0/legalcode |
| Unicode 데이터/소프트웨어 | 해당 버전의 원본 저작권·허가 고지, 사본 또는 문서에서 유지. Unicode 규격 문서 자체의 조건과 구분 | https://www.unicode.org/license.txt |
| SIL OFL 1.1 (Pretendard/Sniglet) | 저작권·원문 동봉, 글꼴 단독 유료 판매 금지, 수정 시 Reserved Font Name 조건 확인 | https://openfontlicense.org/ |
| PDFium 및 actual linked WASM components | wrapper/MIT 및 vendor의 서로 다른 BSD/Apache 등 원문·조건 적용, 실제 링크·내장 자료 미확정 | https://github.com/embedpdf/embed-pdf-viewer/tree/eb14d5ae4bdb0626fa8c63ffead6d9e0d74ce2bc/packages/pdfium |
| 후보 CJS/Rust 라이브러리 | 실제 포함 입력·정확한 버전별 원문 대조, OR 선택과 AND 동시 충족 구분; GPL 등 후보 표현을 단정적으로 허용/금지 처리하지 않음 | UPDATED-LICENSE-INVENTORY.json |

## 제품 적용 지점 (현재 변경 없음)

고정 d231581a0072cc047e156544912ccbca40f967e2에서 확인한 실제 경로:

1. electron-p0/renderer/ProductAbout.tsx: 기존 설정·제품 정보에서 문서 엔진 출처/오픈소스 원문 열기/한컴 지정 문구. updater section의 동작과 상태는 변경 금지, 고지 표시를 연결 활성 상태와 분리하고 미탑재 RC에서 engines installed라는 오인을 금지.
2. src/official-document/OfficialDocumentWorkspace.tsx: 문서 기능의 고지 진입 링크 또는 문서 형식 도움말(필요하다면 공통 도움말 포트 사용). 기존 grant/I/O 및 원고 보존·AI 동의와 분리.
3. docs/BETA-USER-GUIDE.md: 기존 공개 사용자 가이드가 있으므로 엔진 포함 버전에 해당하는 기능/제약과 한컴 지정 문구를 반영한다. 구버전 가이드가 최신판으로 혼동되지 않도록 별도 버전으로 관리 가능. 도움말이 별도 존재할 경우 동일 고지를 포함하고, 실제 도움말 존재 여부는 통합 승인 후 확인.
4. README.md 및 THIRD_PARTY_NOTICES.md: 원본 공지·링크·지정 문구 추가. 문서 엔진 관련 소스에도 동일 고지 경로/문구를 유지. 별도 배포 사용자 가이드/README-FIRST가 제공되면 해당 문구를 포함한다.
5. electron-p0/tests/product-about.test.tsx: 기존 About/updater 기대값 보존; notice 문구/열기 버튼/키보드 동작 및 오프라인 접근 검증 추가(아직 NOT RUN).
6. 실제 설치/Portable QA: 원본 고지, 파일 색인 및 해시, 사용자 안내 위치, 포함된 앱 폰트의 원문(Sniglet은 QA 디렉터리에서 의도적으로 제품으로 복사됨) 확인, 엔진 미포함 B안의 비활성/표시 상태와 구분.

한컴 문구가 위 선정 파일에 미표시인 것을 고정 Source에서 확인했으나 전체 소스/도움말 전수 조사는 아니다. 본 초안은 제품 적용 승인, 법무 결론 또는 RC 제작이 아니다.
