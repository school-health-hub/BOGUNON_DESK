# DESK22-S2 재배포·보안 증거 인계

판정 PARTIAL. 제품 C6 c63aa6545dfe8f63fe76f77d2215f2be75c49bad, QA 91e3b34c3ce480025f6191b7c8d553dce80510c4. 이번 트랙은 조사 산출물만 작성했다. 별도 Windows Run·Artifact와 전체 회귀는 NOT RUN. C6 증거는 Run 49795715783, Artifact 16999860979, sha256:76988f31aefd85e2ec3a97b73bea93c7f871f1cc59db832b4b81f0169e091c1b다.

manifest SHA-256 db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5. staged C6 복사본을 읽어 크기와 SHA-256을 1500/1500 대조했다. 합계 83108165 bytes, 불일치 0. 압축·설치·업데이트 크기는 패키징 승인 후 별도 실측한다. staging과 업데이트 교체 중 신구 버전 공간 및 실패 롤백 사본을 산정한다.

## SPDX·고지 대조

49 SPDX 항목의 licenseDeclared는 모두 기재되어 있다. 48개는 licenseConcluded와 downloadLocation이 NOASSERTION이다. 동일 이름/버전 중복은 경로를 모두 표시한다. 표는 staged 파일의 일치 여부와 고지 파일 위치를 기록하며 법무의 배포 허가를 뜻하지 않는다. 상위 LICENSE·NOTICE·Unicode·THIRD-PARTY-NOTICES 원본을 보존하고 실제 번들 소스와 저작권·고지 의무를 대조한다.

| SPDX | 패키지 | 선언 / 결론 | staged 개별 고지 후보 |
|---|---|---|---|
| IeumOffice | IeumOffice CLI subset@0.14.2 | Apache-2.0 / Apache-2.0 | licenses/LICENSE.txt · licenses/NOTICE.txt |
| 1 | @acemir/cssom@0.9.31 | MIT / NOASSERTION | @acemir/cssom/LICENSE.txt · 공통 고지 412행 |
| 2 | @asamuzakjp/css-color@5.1.11 | MIT / NOASSERTION | @asamuzakjp/css-color/LICENSE · 공통 고지 461행 |
| 3 | lru-cache@11.5.2 | BlueOak-1.0.0 / NOASSERTION | @asamuzakjp/dom-selector/node_modules/lru-cache/LICENSE.md · cssstyle/node_modules/lru-cache/LICENSE.md |
| 4 | @asamuzakjp/dom-selector@6.8.1 | MIT / NOASSERTION | @asamuzakjp/dom-selector/LICENSE · 공통 고지 486행 |
| 5 | @asamuzakjp/generational-cache@1.0.1 | MIT / NOASSERTION | @asamuzakjp/generational-cache/LICENSE · 공통 고지 511행 |
| 6 | @asamuzakjp/nwsapi@2.3.9 | MIT / NOASSERTION | @asamuzakjp/nwsapi/LICENSE · 공통 고지 536행 |
| 7 | @bramus/specificity@2.4.2 | MIT / NOASSERTION | @bramus/specificity/LICENSE · 공통 고지 613행 |
| 8 | @csstools/color-helpers@6.1.0 | MIT-0 / NOASSERTION | @csstools/color-helpers/LICENSE.md · 공통 고지 1116행 |
| 9 | @csstools/css-calc@3.2.1 | MIT / NOASSERTION | @csstools/css-calc/LICENSE.md · 공통 고지 1138행 |
| 10 | @csstools/css-color-parser@4.1.9 | MIT / NOASSERTION | @csstools/css-color-parser/LICENSE.md · 공통 고지 1162행 |
| 11 | @csstools/css-parser-algorithms@4.0.0 | MIT / NOASSERTION | @csstools/css-parser-algorithms/LICENSE.md · 공통 고지 1186행 |
| 12 | @csstools/css-syntax-patches-for-csstree@1.1.6 | MIT-0 / NOASSERTION | @csstools/css-syntax-patches-for-csstree/LICENSE.md · 공통 고지 1210행 |
| 13 | @csstools/css-tokenizer@4.0.0 | MIT / NOASSERTION | @csstools/css-tokenizer/LICENSE.md · 공통 고지 1232행 |
| 14 | @exodus/bytes@1.15.1 | MIT / NOASSERTION | @exodus/bytes/LICENSE · 공통 고지 1689행 |
| 15 | agent-base@7.1.4 | MIT / NOASSERTION | agent-base/LICENSE · 공통 고지 15013행 |
| 16 | bidi-js@1.0.3 | MIT / NOASSERTION | bidi-js/LICENSE.txt · 공통 고지 15448행 |
| 17 | css-tree@3.2.1 | MIT / NOASSERTION | css-tree/LICENSE · 공통 고지 16763행 |
| 18 | lru-cache@11.5.2 | BlueOak-1.0.0 / NOASSERTION | @asamuzakjp/dom-selector/node_modules/lru-cache/LICENSE.md · cssstyle/node_modules/lru-cache/LICENSE.md |
| 19 | cssstyle@6.2.0 | MIT / NOASSERTION | cssstyle/LICENSE · 공통 고지 16786행 |
| 20 | data-urls@7.0.0 | MIT / NOASSERTION | data-urls/LICENSE.txt · 공통 고지 17539행 |
| 21 | debug@4.4.3 | MIT / NOASSERTION | debug/LICENSE · 공통 고지 17575행 |
| 22 | decimal.js@10.6.0 | MIT / NOASSERTION | decimal.js/LICENCE.md · 공통 고지 17598행 |
| 23 | entities@8.0.0 | BSD-2-Clause / NOASSERTION | entities/LICENSE · 공통 고지 18479행 |
| 24 | html-encoding-sniffer@6.0.0 | MIT / NOASSERTION | html-encoding-sniffer/LICENSE.txt · 공통 고지 19683행 |
| 25 | http-proxy-agent@7.0.2 | MIT / NOASSERTION | http-proxy-agent/LICENSE · 공통 고지 19720행 |
| 26 | https-proxy-agent@7.0.6 | MIT / NOASSERTION | https-proxy-agent/LICENSE · 공통 고지 19746행 |
| 27 | is-potential-custom-element-name@1.0.1 | MIT / NOASSERTION | is-potential-custom-element-name/LICENSE-MIT.txt · 공통 고지 19993행 |
| 28 | undici@7.30.0 | MIT / NOASSERTION | jsdom/node_modules/undici/LICENSE |
| 29 | jsdom@28.1.0 | MIT / NOASSERTION | jsdom/LICENSE.txt · 공통 고지 20230행 |
| 30 | mdn-data@2.27.1 | CC0-1.0 / NOASSERTION | mdn-data/LICENSE · 공통 고지 21982행 |
| 31 | ms@2.1.3 | MIT / NOASSERTION | ms/license.md · 공통 고지 22264행 |
| 32 | parse5@8.0.1 | MIT / NOASSERTION | parse5/LICENSE · 공통 고지 22979행 |
| 33 | punycode@2.3.1 | MIT / NOASSERTION | punycode/LICENSE-MIT.txt · 공통 고지 24685행 |
| 34 | require-from-string@2.0.2 | MIT / NOASSERTION | require-from-string/license · 공통 고지 25156행 |
| 35 | saxes@6.0.0 | ISC / NOASSERTION | cli/node_modules/saxes/package.json (개별 고지 없음) · 공통 고지 26360행 |
| 36 | source-map-js@1.2.2 | BSD-3-Clause / NOASSERTION | source-map-js/LICENSE · 공통 고지 26658행 |
| 37 | symbol-tree@3.2.4 | MIT / NOASSERTION | symbol-tree/LICENSE · 공통 고지 27082행 |
| 38 | tldts-core@7.4.9 | MIT / NOASSERTION | tldts-core/LICENSE · 공통 고지 27224행 |
| 39 | tldts@7.4.9 | MIT / NOASSERTION | tldts/LICENSE · 공통 고지 27207행 |
| 40 | tough-cookie@6.0.2 | BSD-3-Clause / NOASSERTION | tough-cookie/LICENSE · 공통 고지 27266행 |
| 41 | tr46@6.0.0 | MIT / NOASSERTION | tr46/LICENSE.md · 공통 고지 27282행 |
| 42 | w3c-xmlserializer@5.0.0 | MIT / NOASSERTION | w3c-xmlserializer/LICENSE.md · 공통 고지 30137행 |
| 43 | webidl-conversions@8.0.1 | BSD-2-Clause / NOASSERTION | webidl-conversions/LICENSE.md · 공통 고지 30191행 |
| 44 | whatwg-mimetype@5.0.0 | MIT / NOASSERTION | whatwg-mimetype/LICENSE.txt · 공통 고지 30207행 |
| 45 | whatwg-url@16.0.1 | MIT / NOASSERTION | whatwg-url/LICENSE.txt · 공통 고지 30218행 |
| 46 | xml-name-validator@5.0.0 | Apache-2.0 / NOASSERTION | xml-name-validator/LICENSE.txt · 공통 고지 30370행 |
| 47 | xmlchars@2.2.0 | MIT / NOASSERTION | xmlchars/LICENSE · 공통 고지 30623행 |
| 48 | @genoffice/cli@0.10.0 | Apache-2.0 / NOASSERTION | cli/package.json (개별 고지 없음) |

공통 THIRD-PARTY-NOTICES에는 pdfium.wasm 1508행, rhwp_bg.wasm 43114행, hwp5_bg.wasm 74288행에 vendor 섹션이 있다. 배포 전에는 각 바이너리 digest를 빌드 원본·패치 및 실제 포함된 vendor 목록과 대응시켜야 한다. 일치하는 패키지 manifest는 48개, 공통 고지에서 이름·버전 헤더가 정확히 일치한 SPDX 항목은 44개다. @genoffice/cli의 개별 고지 및 정확한 공통 고지 헤더를 찾지 못해 상위 Apache 고지의 적용 범위를 확인해야 한다. staged manifest에는 별도 TTF/OTF/WOFF/TTC 파일이 없다. Electron 앱 자체 폰트, OS 폰트 사용, 픽셀 출력에 포함되는 글리프 및 폰트 파일 재배포를 구분해 검토한다.

## Win32 경계와 승인 Gate

- Job Object는 suspended child를 할당 후 resume하는 서명된 최소 broker와 직접 native 경계를 검토한다. broker는 수명과 서명 검증을 분리할 수 있으나 별도 바이너리가 필요하다. 직접 경계는 IPC 왕복이 줄지만 Main 내 native 위험이 커진다. KILL_ON_JOB_CLOSE, process count, commit memory 제한, nested job, graceful cancel→정리, 실패 시 실행 중단을 검증한다. 제한 수치는 정상 최대 문서 실측 후 확정한다.
- Main은 선택한 root와 상대 구성 요소를 Win32 handle로 검사하고 tag 및 volume/file ID를 확인한다. 같은 handle을 끝까지 사용하거나 검증한 handle에서 Main 전용 staging으로 복사·해시한다. 출력은 검증 부모와 배타 생성·rename 계약을 사용한다. path 재확인만으로 검사 이후 이름 교체가 제거되지 않으므로 교체 및 기존 출력 보존을 검증한다.
- 제품 outbound 격리는 네트워크 capability 없는 AppContainer와 제한된 staging ACL을 후보로 둔다. 제한 토큰·Job Object만으로 네트워크 격리가 성립하지 않는다. Electron Node 모드, IPC, WASM 및 파일 ACL 호환성은 미검증이다. 기존 runner 방화벽 증거는 제품 자체 정책을 보장하지 않는다.
- 서명 Gate는 배포 설치 파일 및 모든 PE의 Authenticode, 신뢰 체인과 RFC 3161 타임스탬프, 폐기·만료 검증을 포함한다. updater는 서명과 해시, 패치/전체 다운로드, 중단 및 롤백 시 이전 정상 버전 보존을 사전 확인하고 manifest 변경을 감사한다.
- B2 16959216535와 C1 16966613516은 2026-12-30 만료다. S1의 SHA-256과 GitHub 메타데이터 대조 ZIP은 임시 복사본이다. 승인된 비공개 보존처가 확인되면 권한·보존 정책·SHA 재검증·복구 테스트와 접근 이력을 남긴다. 현재 장기 보존 후보는 조직 내부 승인 저장소 또는 승인된 조직 증거 보관 서비스이며 실제 위치와 권한 확인이 남았다.
