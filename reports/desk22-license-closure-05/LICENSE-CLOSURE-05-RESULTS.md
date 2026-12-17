# DESK22-LICENSE-CLOSURE-05 — PARTIAL

**결론: 기존 IeumOffice 엔진 유지 경로는 CONDITIONAL, 프로젝트 수준의 코드 활용 동의는 USER_ATTESTED_LIMITED_CODE_USE, 엔진 전체 재배포 및 엔진 포함 RC는 HOLD.** 이전 WAITING_FOR_SUPPLIER를 일괄 해제하지 않는다. 코드 활용 동의 자체를 다시 요구하는 대신 실제 배포 범위와 고지를 확인하는 후속 요청으로 축소한다. 사용자가 이번에 확인한 사항은 별도 권한 기록에 분리하고, 비공개 원본을 독립 확인한 것으로 표시하지 않는다.

## 기준 및 재사용

- R5: 42e5a0c1e033a9ccc4daa4fd13dc3218f60042be
- beta.25 제품: d231581a0072cc047e156544912ccbca40f967e2
- 통합 QA: 2db12ff331c6d87442f9d9328e1490eb517c8559
- [Closure-04 고정 자료](https://github.com/school-health-hub/BOGUNON_DESK/tree/af986423054f12a86fbee98f4c979fb607c13670/reports/desk22-license-closure-04)
- [Closure-03 고정 inventory](https://github.com/school-health-hub/BOGUNON_DESK/blob/af986423054f12a86fbee98f4c979fb607c13670/reports/desk22-license-closure-03/FINAL-LICENSE-INVENTORY.json)
- IeumOffice 0.14.2 원본 bf5ebf92a6cfe792afffcadab7fd41c8ffb44c91, 공식 Windows asset 879654545, SHA-256 f5a19210d58f76b46543219b8f9fdc2943957b79ecd4998a829a297fd6e5a487.

이전 manifest 1,500개·83,108,165 bytes, 49 SPDX package records 중 48 NOASSERTION, CJS 관측 2,352 header·111 npm 이름, 46 registry tarball 및 46 staged 원문 notice 일치, [Windows 8개 파일 검증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49944700762)을 원본 그대로 재사용했다. 신규 바이너리 검사·빌드·패키징·전체 회귀 없음. UPDATED-LICENSE-INVENTORY.json은 Closure-03 원장 전체를 계승하고 permission 및 Closure-05 gate를 별도 필드에 추가했다.

## 이번에 확정한 범위

1. 코드 활용 동의의 존재는 사용자 확인으로 기록한다. 재배포 권한의 범위, 제3자 권리, 실제 바이너리 구성·고지까지 포괄하는 것으로 해석하지 않는다. 비공개 원본 및 개인 식별정보, 직접 인용, 이미지, 사적 메시지는 저장/전송/공개하지 않는다. 독립적인 원본 검증은 NOT RUN이다.
2. [IeumOffice 공식 법적 고지](https://ieumoffice.com/legal.html)는 Apache-2.0 기반 재배포를 허용하는 방향이며 원본 라이선스·고지, 수정 파일의 표시, 상표 사용 제한을 명시한다. [Apache-2.0 §§2–4, 6](https://www.apache.org/licenses/LICENSE-2.0)에서 허가된 원본/변경 저작물의 소스 및 객체형태 재배포 조건을 확인했다. Apache 라이선스로 확인된 자체 코드에 대해서는 별도 개별 허락을 일반적으로 요구하지 않으나, 제3자 구성이나 상표 허가까지 포함시키지 않는다.
3. 49개 기존 SPDX 선언과 48 NOASSERTION 결론을 유지한다. [SPDX package information](https://spdx.github.io/spdx-spec/v2.3.1/package-information/)의 선언·결론 구분을 적용했다. NOASSERTION은 해당 구성에서 법적 결론을 확정하지 않았다는 의미이지 48가지 금지 라이선스라는 증거가 아니다. 정확한 배포 바이트 범위와 권리 검토가 필요하다.
4. [한컴 HWP·OWPML 공개 규격](https://online.hancom.com/support/downloadCenter/hwpOwpml)의 지정 참고 문구를 적용한다. 공개 규격 원문을 함께 배포하는 경우 해당 규격 자체의 별도 복제·배포 조건도 준수한다. 현재 원본 규격 자료를 추가 배포하지 않는다.
5. d231 고정 소스에서 [ProductAbout.tsx](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/electron-p0/renderer/ProductAbout.tsx), [README.md](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/README.md), [THIRD_PARTY_NOTICES.md](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/THIRD_PARTY_NOTICES.md), [BETA-USER-GUIDE.md](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/docs/BETA-USER-GUIDE.md), [OfficialDocumentWorkspace.tsx](https://github.com/school-health-hub/BOGUNON_DESK/blob/d231581a0072cc047e156544912ccbca40f967e2/src/official-document/OfficialDocumentWorkspace.tsx)의 지정 한컴 문구 미표시를 확인했다. 전체 repo/UI 전수 검사 결과는 아니다. 실제 제품 변경은 미승인·미수행. 기존 제품 메뉴 About의 updater 영역은 변경 대상이 아니다.
6. 제3자 라이선스 의무와 원본 리소스 배치 초안을 갱신했다. PDFium을 포함한 기존 엔진 유지 우선이며 새 엔진/기능 제거가 필요하다는 결론은 없음.

## Gate 정리

| Gate | Closure-05 판정 | 변경 및 최종 조건 |
|---|---|---|
| L-01 CJS | BUILD_EVIDENCE_REQUIRED | 공식 CJS에 결속된 실제 빌드 기여 입력/외부 리소스 및 원문 고지, 또는 동일 바이트 독립 재현 |
| L-02 PDFium | BUILD_EVIDENCE_REQUIRED | 이전 vendor pin/source·바이트 증거 유지. 실제 링크 객체·내장 리소스·공지 범위 필요 |
| L-03 SPDX | EVIDENCE_PARTIAL | 49/48 유지. 실제 포함 목록 및 법적 검토에 따라 건별로 결론 변경 |
| L-04 hwp5/rhwp | BUILD_EVIDENCE_REQUIRED | actual linked crate·내장 리소스와 공식 WASM 결속 필요 |
| L-05 고지/폰트 | PACKAGE_VERIFICATION_REQUIRED | 원문 보존·고지 표시 구현, 설치/Portable에서 원문·폰트·오프라인 접근 검증 |
| L-06 한컴 고지 | PRODUCT_NOTICE_REQUIRED | 공개 근거/지정 문구 확정. 적용 승인 및 UI·매뉴얼·도움말·소스 표시 검증 |
| L-07 자산·서명 | PACKAGE_VERIFICATION_REQUIRED | 기존 asset raw integrity PASS, 서명 및 설치본 검증 NOT RUN |
| L-08 권리 결론 | LEGAL_DECISION_REQUIRED | 코드 활용 동의 사용자 확인 부분만 기록. 제3자 실제 배포 범위·각 조건 충족 및 별도 출시 결정 |

실제 법적 금지 조항이 확인된 것과 확인 자료가 아직 부족한 상태를 구분한다. 모든 공급자 문의 응답이 법적으로 필수라고 일반화하지 않고, 공개 소스나 충분한 재현 증거로 동일 사실을 증명할 방법도 열어 둔다. 다만 현재 자료로 부족한 부분은 추정으로 충족 판정하지 않는다.

## 다음 단계

- 이번 문서 및 제한적 사용자 확인만 보존한다. 동일 기준선 반복 검사와 외부 발신은 금지한다.
- 기존 코드 사용 허가를 중복 문의하지 않고, 동의 범위가 설명하지 못하는 정확한 산출물·의존성·공지 증거만 요청할 수 있도록 초안을 좁혔다. 발송 및 추가 native/보안 구현은 별도 범위.
- 이후 승인 시 원본 고지·한컴 지정 문구·오프라인 읽기 구조 반영, exact graph/linked resource 근거 수집 및 법적 결론 검토, OS 보안 Gate와 서명/패키징 검증을 순차 수행한다.
- 비용: 신규 유료 서비스 없음. 향후 서명·지원·법무 검토 관련 비용 발생 여부는 미확정이며 비용 승인 대상.
- 현재 엔진과 BOGUNON DESK 기능 소스, 기존 승인 SHA, Release/updater, 공식 제품/패키징/운영 활성화 변경 없음.
