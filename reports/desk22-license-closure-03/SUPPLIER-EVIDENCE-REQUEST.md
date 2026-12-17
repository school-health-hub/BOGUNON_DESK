# 공급자 증거 요청 초안 — 미발송

## IeumOffice 유지 개발팀

**제목** IeumOffice 0.14.2 Windows CLI 및 WASM 배포 바이트의 빌드·고지 근거 요청

안녕하세요. BOGUNON DESK에서 IeumOffice 0.14.2의 오프라인 HWP/HWPX CLI 일부 사용을 검토하고 있습니다. 공식 Windows asset 879654545와 커밋 `bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91`을 기준으로 원본과 라이선스·고지를 보존하고 있습니다.

- 공식 `genoffice.cjs` SHA-256 `377ba7a550bdd0e1f22004d3d1c57951611ed227d10da21ff550a783cf562b66`에 대응하는 esbuild metafile 또는 출력에 기여한 입력 목록이 있습니까? 번들 파편·외부 로딩 리소스의 정확한 버전 및 개별 고지 원문이 포함된 자료를 요청합니다.
- 배포된 hwp5/rhwp WASM에 대한 실제 연결 crate·embedded assets 목록, 타깃·feature 적용 결과, 도구 버전·빌드 로그와 해시 연결 자료가 있습니까?
- 공식 설치본의 공통 고지에 별도 출처 또는 조건이 필요한 비코드 리소스가 있다면 CLI subset에서 해당하는 파일과 고지를 알려주실 수 있습니까?

공개 링크나 검증 가능한 빌드 자료면 충분합니다. 학교 문서나 인증정보는 제공하지 않습니다.

## EmbedPDF 유지 개발팀

**Subject** Exact linked components and notices for the published PDFium WASM 2.15.1

We verified the npm artifact and the distributed WASM SHA-256 `5e4cd023c3dad4a895b3571ca573d3fc51bac6de48360d95283134385b954eaa`, the corresponding v2 source and vendor pin, and the original LICENSE and LICENSE.pdfium.

Could you share the linker inputs or link map and notices for the exact WASM, including embedded resources, and the actual Emscripten/depot_tools build provenance needed to verify those inputs against the artifact? The pinned DEPS and GN arguments establish candidates but do not show which objects went into this published file.

두 초안은 사용자 검토용이다. 실제 발송은 별도 승인 대상이다.
