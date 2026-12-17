# 남은 재배포 Gate — DESK22 Closure-05

**유지 결론: 권장 경로 A(기존 엔진 유지와 조건 충족) CONDITIONAL / 엔진 포함 RC HOLD.** 공개 license에 의해 허용되는 자체 코드 활용 및 제한적 사용자 확인과 전체 공급망의 권리 결론은 다른 Gate다. 이번 조사에서 확인된 별도의 강제 유료 사용 조건이나 기존 엔진 교체 필요성은 없다. 실제 재배포 금지 조항이 확정된 것으로도 표시하지 않는다.

| 항목 | 상태 | 종료에 필요한 증거 | 다음 실행 주체 |
|---|---|---|---|
| P-USE 프로젝트 코드 활용 동의 | USER_ATTESTED_LIMITED_CODE_USE | 제한적 동의 사실 기록됨; 원본 독립 검토가 추후 필요하면 승인된 비공개 경로 | 프로젝트 책임자 |
| L-01 실제 CJS 범위 | BUILD_EVIDENCE_REQUIRED | 공식 CJS SHA와 결속된 metafile/출력 기여 소스·버전·externals·generated files 및 리소스 원장; 또는 재현 승인 후 byte-identical 증거 | upstream 또는 독립 빌드 담당 |
| L-02 PDFium | BUILD_EVIDENCE_REQUIRED | v2.15.1 WASM의 link inputs/response file·embedded assets·정확한 원문 고지, 또는 동일 배포 바이트를 검증한 독립 근거 | upstream 또는 독립 빌드 담당 |
| L-03 SPDX 및 notice | EVIDENCE_PARTIAL | 49 항목/48 NOASSERTION 기존 원장 유지; 각 실제 포함 구성 권리 및 조건을 근거와 연계하여 리뷰 | 라이선스 검토/법무 |
| L-04 Rust WASM | BUILD_EVIDENCE_REQUIRED | hwp5/rhwp target/features, 실제 연결 crate 및 내장 자산과 원문, 도구 버전/공식 WASM 해시 연결 | upstream 또는 독립 빌드 담당 |
| L-05 원문/글꼴 실제 패키지 | PACKAGE_VERIFICATION_REQUIRED | 기존 고지 4개·물리 원문 46개 및 보강 원문 파일, 앱 폰트·오프라인 UI를 실제 설치 후보에서 확인 | 패키지·Windows QA(별도 승인) |
| L-06 한컴 | PRODUCT_NOTICE_REQUIRED | 공식 지정 참고 문구를 실제 UI, 존재하는 모든 매뉴얼·도움말·소스에 넣고 검증 | 제품 담당/QA(별도 승인) |
| L-07 공급망·서명 | PACKAGE_VERIFICATION_REQUIRED | 공식 upstream asset digest 기존 PASS. 최종 배포 제품 설치/업데이트·서명 검증 및 변조 실패 시 비활성 | 보안/패키지 담당(별도 승인) |
| L-08 최종 재배포 판단 | LEGAL_DECISION_REQUIRED | actual included set, 모든 라이선스/저작권/변경/상표/규격 의무 검토 및 출시 승인 | 권리·법무/제품 책임자 |
| OS 보안 및 최종 RC | 별도 Gate HOLD | Job Object/핸들/경로 격리/네트워크/일반 사용자 권한 등 최신 보안 트랙 검증 및 제품 적용, signing/packaging QA | 보안·통합 설계방 |

'공급자 증거'는 증거 확보 경로의 이름이다. 모든 제조자 회신이나 bespoke 계약이 Apache 코드 재배포의 추가 법적 의무라는 뜻이 아니다. 공개 공식 자료 혹은 독립 재현으로 충분한 사실/범위를 증명할 수 있으며, 이 근거가 부족할 때만 공급자 자료/회신을 추가로 요청한다. exact graph는 현재 본 프로젝트의 검증 기준으로 유지한다.

## 결정 흐름

1. 개발자 코드 활용 동의 자체를 다시 묻지 않는다. 새 연락은 정밀 구성 및 고지 근거로 한정한다.
2. 실제 기여 입력/링크·내장 자료 확인이 불가능하면 기존 동결 자료와 사용 동의로 대체해 승인하지 않는다. 단, 독립 재현이라는 대안은 별도 승인 범위로 남긴다. 공급자 회신·재현 증거가 오기 전 동일 정적 검사를 반복하지 않는다.
3. 실제 소스/자산의 조건 검토 → 고지 구현 별도 승인 → 적용 검증 → Windows OS 보안 Gate → 서명·실제 설치본 검증 → 최종 출시 승인. 법적 검토와 보안 구현은 병렬로 진행 가능하되 어느 한쪽의 PARTIAL을 다른 쪽의 PASS로 덮지 않는다.
4. 제품 기능·엔진(PDFium 포함) 삭제/교체, 신규 유료 서비스, 관리자 권한 요구, 배포 우회 금지. 조건 충족 불가능한 권리 문제가 구체적으로 드러나면 해당 경계에 한해 독립 대안 검토.
5. 엔진 제외 제한 내부 RC(B안) 승인과 엔진 포함 최종 제품(A안) 출시 승인은 별개. B안을 A안의 엔진 포기/법적 clearance로 취급하지 않는다.
