# DESK22-S3 보안·재배포 증거

판정 PARTIAL. C6 제품 `c63aa6545dfe8f63fe76f77d2215f2be75c49bad`, QA `91e3b34c3ce480025f6191b7c8d553dce80510c4`. 신규 Windows Run·Artifact·회귀는 NOT RUN. 기존 C6 Run 49795715783의 비교 결과는 신규 0, 기존 77, pending 5다.

## 라이선스 출처

고정 manifest와 staged C6의 패키지 원본 JSON, 개별 LICENSE/NOTICE 파일 경로·해시 및 공통 고지의 정확한 이름·버전 헤더를 [증거 원장](DESK22-S3-LICENSE-EVIDENCE.tsv)에 연결했다. SPDX 49개 중 48개 항목은 원본 패키지 JSON과 대응하며, 정확한 공통 헤더는 44개다. NOASSERTION 48개는 SBOM에서 패키지별 결론과 다운로드 출처를 기입하지 않은 상태다. 다음 분류는 법적 결론에 필요한 근거를 구분한다.

- 정확한 공통 헤더와 개별 고지가 있는 항목은 고지 문구, 저작권자, 원본 다운로드 URL 및 무결성을 대조한다.
- 공통 헤더가 없고 개별 고지가 있는 항목은 개별 고지를 보존한다. 중복 lru-cache 인스턴스는 경로와 버전별로 함께 검토한다.
- 개별 및 정확한 공통 헤더가 모두 불명인 @genoffice/cli에는 배포본에 포함된 코드와 상위 Apache-2.0 고지의 대응 증거가 필요하다. IeumOffice CLI subset 상위 자료는 LICENSE.txt 및 NOTICE.txt다.

## WASM 및 폰트

고정 IeumOffice 원본 `bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91`의 GitHub 트리와 staged Git blob을 대조했다. hwp5 바이너리는 upstream `packages/hwp5-wasm/pkg/hwp5_wasm_bg.wasm`의 blob `1e30169403dcdabf66cb08308a12934319b51d08`과 일치한다. pkg manifest의 source SHA-256은 `f53a63d9c9148938f11fe4a9c89ced84f2fd1ea86b06fce39351e6835c2ed129`이다. 원본 Cargo.toml은 Apache-2.0을 선언한다.

rhwp 바이너리는 upstream `vendor/rhwp-core/rhwp_bg.wasm` blob `4c52c6feabae3bebe061cba836001839cd701d13`과 일치한다. 해당 vendor package.json은 MIT, rhwp commit `981ce66b4183b13c1a3b5907e04a8969c8c42034`, 순서가 있는 패치 64개 및 WASM digest를 기록한다. vendor LICENSE와 THIRD_PARTY_LICENSES.md 및 build-rhwp-core.mjs가 대응 근거다. PDFium staged blob `9af0377bd26230ec397c7e418e9a9df38eb43d8f`은 공통 고지 및 아래 npm 원본과 연결된다. Git의 두 WASM blob 일치는 커밋된 바이너리가 동일하다는 증거이며, 독립 재빌드 결과는 없다.

공통 고지의 @embedpdf/pdfium 2.15.1 원본 레지스트리 tarball을 받아 SHA-512 SRI `sha512-qDH4gEkGSQT0iM+07Hpm3LyvoB7PEFbW3Qyk6+LPkEYLJYfHagkHM1OzYlDq2EDOhJRguykTkzdMOT3/w27x5Q==`를 대조했다. `package/dist/pdfium.wasm`과 staged PDFium의 SHA-256은 모두 `5e4cd023c3dad4a895b3571ca573d3fc51bac6de48360d95283134385b954eaa`이다. tarball의 LICENSE(MIT) SHA-256은 `f5031b66adba8ef5ef57666deff980a7f2ccff5c8a8c22a8117e854d2b8dfcd3`, LICENSE.pdfium SHA-256은 `b033ffb8fc19c23ca81f7e98019ab658cc6f4cf14587c7c6a2a67fb0f6ac0f5a`다. 이 기록으로 패키지 배포 바이트 출처는 확인했다. PDFium 내부 vendor와 빌드 패치의 정확한 원본 및 독립 재빌드 여부는 여전히 미확정이다.

@genoffice/cli는 같은 고정 커밋의 packages/cli/package.json blob `593b335a4d93c17a378953c7642536fc7978c06e`가 0.10.0과 Apache-2.0을 확인한다. 상위 고지의 실제 포함 범위와 의존성 의무 검토는 남아 있다.

- wasm/hwp5_bg.wasm · 279174 bytes · `2a95daa80affa17557af1657cdd41c42082c19d71842530934d0ef3374c8e19c`
- wasm/pdfium.wasm · 4646932 bytes · `5e4cd023c3dad4a895b3571ca573d3fc51bac6de48360d95283134385b954eaa`
- wasm/rhwp_bg.wasm · 28187793 bytes · `575ed8ffc2ff2a6ecc841dfd51cf9b120eb07fad5e962ce89252968aeec1779c`

고지의 PDFium 1508행, rhwp 43114행, hwp5 74288행을 각각 후보 vendor 근거로 사용한다. 각 바이너리에 대응하는 upstream commit, lockfile, 패치 목록, reproducible build 재현과 digest를 요청한 뒤 실제 포함 코드와 고지를 확정한다. 엔진 1,500개 파일의 확장자와 WOFF/WOFF2·OTTO·TTC 시그니처 검사 결과 0개다. 앱 번들의 폰트와 OS 렌더링, 내장 이미지의 글리프는 별도 배포 범위이며 엔진 파일 목록으로 승인할 수 없다.

## Windows 보안과 배포 Gate

앱 폰트 검토 결과 소식지 rasterizer는 추적 파일 `src/newsletter/rendering/fonts/PretendardVariable.woff2`를 URL과 인라인 데이터로 참조한다. 파일 SHA-256은 `9599f12fd42fc0bce1cd50b47a0c022e108d7aa64dd0d1bb0ed44f3282d900b4`이다. 같은 디렉터리의 OFL-1.1.txt와 상위 THIRD_PARTY_NOTICES.md에서 SIL OFL 1.1 근거를 확인했다. lockfile에는 @fontsource/pretendard 5.3.0도 별도로 있다. 실제 배포 산출물에서 두 경로가 만드는 폰트 바이트·고지 포함 여부를 확인한다. scripts/qa/sudari-ux-03/fonts의 세 TTF는 QA 자산으로 분류하며 패키징 포함 여부는 승인된 빌드에서 확인한다.

Job Object는 시작 정지 상태에서 exec child를 먼저 할당하고 끝난 뒤 job을 닫는 방식이 우선 후보이다. 브로커 서명, 부모 Job 중첩 실패, breakaway 미허용, 메모리 초과, Main 비정상 종료, 취소 동시성의 fail-closed 결과가 필요하다. 직접 native 경계와 별도 서명 브로커의 권한·업데이트 표면을 따로 검토한다. 파일은 승인 디렉터리의 handle과 volume/file ID를 결속하고 reparse tag 및 최종 경로를 검사한다. 입력은 해당 handle에서 staging으로 복사, 출력은 검증된 디렉터리 안에서 배타 생성과 커밋을 수행한다. 경로 문자열 재검증만으로는 교체 경합을 판정할 수 없다.

제품 네트워크 격리는 네트워크 capability를 주지 않는 AppContainer와 엄격한 staging ACL을 시험한다. WASM/Node 구동·파일 핸들·IPC·loopback 차단과 정상 취소가 검증 항목이다. Job Object와 QA firewall은 제품 자체 outbound 권한의 대체 증거가 아니다. 배포 게이트는 Authenticode 서명 체인과 RFC 3161 타임스탬프, 폐기 확인, 서명 후 파일 해시, 업데이트 대상과 해시 결속, 다운로드 중단·교체 실패·이전 버전 롤백이다. 83,108,165 bytes staging 리소스의 압축 크기, 설치 피크 공간, 업데이트 전후 이중 점유를 별도로 실측해야 한다.

B2/C1 장기 보존은 조직 승인 저장소가 결정된 후 원본 ZIP의 ID·run·SHA-256·만료·접근 권한을 기록하고, 전송 전후 digest와 복구를 확인한다. 2026-12-30 만료 대상 B2 16959216535 및 C1 16966613516을 우선 처리한다. Cloud 임시 복사본은 복구 시험용이며 승인된 장기 위치는 미확정이다.
