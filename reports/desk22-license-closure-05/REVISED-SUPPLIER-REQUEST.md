# 공급자 증거 요청 — 갱신 초안, 미발송

종전 코드 활용 자체에 대한 허락을 반복해서 묻지 않는다. 사용자 확인으로 확보한 제한적 허락은 내부 권한 기록으로만 남기며 개인의 이름, 사적 대화·원문 인용·이미지·사용자 파일을 문의에 포함하지 않는다. 아래는 공급망 근거 확보 질문이며 새로운 발신 승인 없이 전송하지 않는다.

## IeumOffice 유지 개발팀 — 공식 채널

[공개 법적 고지 문의 채널](https://ieumoffice.com/legal.html)

**제목:** IeumOffice 0.14.2 CLI/WASM 배포물 구성 및 고지 자료 요청

안녕하세요. BOGUNON DESK에서 IeumOffice 0.14.2의 오프라인 HWP/HWPX 처리 CLI 일부 사용을 검토하고 있습니다. 공식 Windows asset ID 879654545, 소스 bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91 및 원본 LICENSE/NOTICE를 기준으로 검토합니다.

이미 공개된 배포 조건과 고정 소스·해시를 확인했습니다. 코드 활용 자체에 대한 새 동의가 아니라 아래 공식 배포 바이트에 결속된 구성 근거만 확인하고 싶습니다.

- genoffice.cjs (SHA-256 377ba7a550bdd0e1f22004d3d1c57951611ed227d10da21ff550a783cf562b66)의 esbuild metafile 또는 실제 출력 기여 입력 및 별도 로딩 리소스 목록(패키지 버전, 원문 고지, generated input 포함).
- hwp5_bg.wasm (SHA-256 2a95daa80affa17557af1657cdd41c42082c19d71842530934d0ef3374c8e19c), rhwp_bg.wasm (SHA-256 575ed8ffc2ff2a6ecc841dfd51cf9b120eb07fad5e962ce89252968aeec1779c)의 실제 연결 crate·target/features·내장 자산 목록, 빌드 식별자/도구 버전 및 적용 고지.
- 위 CLI subset에 포함된 개별 제3자 리소스에 별도 귀속·고지 조건이 있다면 해당 파일 경로와 공식 원문 위치.

기존 공개 링크, 공식 빌드 SBOM/metafile 또는 이미 보유한 자료면 충분합니다. 소스/바이너리 재제작이나 유료 지원을 요청하지 않습니다. 감사합니다.

## EmbedPDF 유지 개발팀

[공개 upstream Issues](https://github.com/embedpdf/embed-pdf-viewer/issues) (적절한 채널은 별도 발신 승인 시 결정).

**Subject:** Published PDFium WASM 2.15.1 exact component / notice evidence

For the published PDFium WASM version 2.15.1, we verified the SHA-256 5e4cd023c3dad4a895b3571ca573d3fc51bac6de48360d95283134385b954eaa, corresponding v2 source and vendor pin, and upstream LICENSE and LICENSE.pdfium. We are compiling attribution for a distribution that retains the existing engine.

Could you point to the actual linker inputs or link map, embedded resource inventory, applicable original notices, and build/toolchain identification for that exact artifact? A public reference or existing build record is sufficient. We are not requesting new work or paid support.

## 범위와 수신 기준

- 문의 초안 상태 DRAFT_NOT_SENT. 발신·DM·Issue 생성·개인정보 게시 없음.
- 공개 commit/asset/hash 및 기술 질문만 전달할 수 있다. 사용자의 동의·사적 자료·내부 코드·학교 문서·인증정보·경로·바이너리·로그를 첨부하지 않는다.
- 회신 수신 시 이전 Closure-04 수신 template를 활용해 공식 산출물 SHA, 링크/소스, 해시, 실제 기여 항목, 고지, 검토판정을 결속한다. 라이선스 결론은 각 항목 검토 후 갱신.
- 원본 답변 전체를 공개하기 전 권한 및 민감정보를 확인한다. 공개 증거 링크를 우선 사용하고 private receipt는 승인된 비공개 보존 경로만 이용한다.
- 회신 부족 시 공식 배포물 동일 바이트 재현이라는 인계된 대안을 승인 범위에서만 수행한다. 당장 반복 검사하거나 승인 없이 새 작업을 요청하지 않는다.
