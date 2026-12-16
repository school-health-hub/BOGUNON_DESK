# DESK22-B License BOM

## 재배포 후보

| 구성 | 버전/출처 | 경로 | 라이선스/상태 |
|---|---|---|---|
| IeumOffice CLI subset | 0.14.2 / `bf5ebf...` | `cli/` | Apache-2.0; LICENSE/NOTICE 포함 |
| rhwp-core 계열 | upstream vendor | CLI bundle 및 `rhwp_bg.wasm` | upstream `vendor/rhwp-core/LICENSE`, THIRD_PARTY 문서의 고지 유지 필요 |
| hwp5 WASM | 0.14.2 asset | `wasm/hwp5_bg.wasm` | THIRD-PARTY-NOTICES 수동 확인 필요 |
| pdfium WASM sentinel | 0.14.2 asset | `wasm/pdfium.wasm` | PDF 미활성; third-party 고지 및 재배포 권리 검토 필요 |
| Unicode data | 0.14.2 asset | `LICENSE-UNICODE.txt` | Unicode License V3 고지 포함 |
| bundled Node packages | staged `package.json` 48개 | `cli/node_modules/` | SPDX SBOM에 선언값 수집; 누락은 `NOASSERTION` |

실제 배포 후보에는 `LICENSE.txt`, `NOTICE.txt`, `LICENSE-UNICODE.txt`, `THIRD-PARTY-NOTICES.txt`를 필수 파일로 포함한다. Manifest는 이 파일들의 SHA-256까지 고정한다. 폰트는 이번 subset에 별도 `fonts/` 디렉터리를 포함하지 않는다. Native addon과 별도 runtime은 없다.

고정 source checkout에서 확인한 원문 SHA-256은 `LICENSE` `68e32334...0885`, `NOTICE` `0297523d...11d`, `LICENSE-UNICODE.txt` `4f3a46c1...540a`, `vendor/rhwp-core/LICENSE` `1c3a7d56...95b`, `vendor/rhwp-core/THIRD_PARTY_LICENSES.md` `900c1501...94f`다. `THIRD-PARTY-NOTICES.txt`는 source root의 추적 파일이 아니라 공식 설치 자산에 생성·포함된 고지 파일이며, staging manifest가 그 실제 배포 바이트를 고정한다. rhwp 문서에는 MIT/Apache/BSD/IJG/Unicode 등 복수 조건이 명시되어 있어 고지 묶음을 임의 축약하지 않는다.

## 결론

기술 staging은 재현 가능하지만 **재배포 준비 상태는 PARTIAL**이다. Apache-2.0만으로 모든 bundled Node/WASM 권리가 자동 확정된 것으로 보지 않는다. SPDX 문서에서 `NOASSERTION`인 구성과 upstream `vendor/rhwp-core/THIRD_PARTY_LICENSES.md` 대조를 법무/배포 검토에서 완료해야 한다. 공식 Windows installer의 Authenticode 미서명도 배포 제한사항이다.
