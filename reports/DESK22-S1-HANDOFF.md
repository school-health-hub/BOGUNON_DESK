# DESK22-S1 보안·라이선스·패키징 사전 준비

판정은 PARTIAL이다. 조사 기준은 C6 제품 `c63aa6545dfe8f63fe76f77d2215f2be75c49bad`와 QA `91e3b34c3ce480025f6191b7c8d553dce80510c4`이다. 신규 제품·QA 실행은 없다. 선행 C6 Run 49795715783, Artifact 16999860979, SHA-256 76988f31aefd85e2ec3a97b73bea93c7f871f1cc59db832b4b81f0169e091c1b의 회귀 결과는 기존 77, pending 5, 신규 0이다.

고정 manifest 파일 SHA-256은 `db52036a209876bc375fe2b3319f52fcabb9e470f5dbcd933d24c41e03c8f8c5`이다. Windows staging 기록은 1,500개, 83,108,165 bytes, SPDX 패키지 49개다. 0.14.2의 CLI와 Node 패키지, rhwp/hwp5/pdfium WASM 및 고지를 포함한다. Electron의 Node 모드를 사용하고 staging에는 별도 Node/Electron, native addon 또는 별도 폰트 디렉터리가 없다. [기존 BOM](../desk22-b/LICENSE-BOM.md)의 Apache-2.0 LICENSE/NOTICE와 Unicode 고지를 유지한다. WASM에 포함된 vendor 구성과 PDFium 고지, SBOM NOASSERTION 항목의 원문을 대응시키고 앱 폰트를 별도 조사해야 재배포 여부를 판단할 수 있다. 공식 원천 installer는 미서명으로 기록되어 있다.

- **Job Object**. 별도 승인 시 서명된 최소 Win32 경계에서 suspended child를 생성해 job에 할당한 뒤 resume한다. job handle의 소유권을 Main 수명에 결속하고 kill-on-close, 할당 실패 시 종료, 제한된 상속 handle, nested-job 호환성, memory limit에 따른 정상 문서 실패를 Windows에서 확인한다.
- **Reparse와 identity**. Win32 handle에서 tag와 volume/file ID를 확인하고 부모 디렉터리도 검사한다. 확인한 handle로 읽거나 Main 전용 staging에 복사하고 사본을 해시한다. 출력은 동일 부모 handle 아래 배타적으로 생성하고 최종 identity/hash를 확인한다. 현재 path 기반 재검증과 no-clobber 사이의 이름 교체 위험은 남는다.
- **Outbound**. 폐기 가능한 runner의 방화벽 결과를 기존 증거로 사용한다. 제한 토큰과 AppContainer의 네트워크 capability 제거, staging 폴더 ACL, Electron Node 모드 호환성을 검토한다. Job Object 자체는 네트워크 경계가 아니다.
- **패키징**. 원시 리소스 약 79.26 MiB의 설치 공간과 업데이트 중 구·신 버전 동시 점유를 계획한다. 설치 압축 크기·차등 다운로드는 실제 패키징 승인 후 실측한다. 설치 파일과 실행 PE의 Authenticode 및 신뢰 체인, 타임스탬프, 고정 manifest와 updater 서명/해시 검증을 각 배포 형태에서 확인한다.

| 증거 | Artifact | UTC 만료 |
|---|---:|---|
| B2 | 16959216535 | 2026-12-30 03:30:13 |
| C1 | 16966613516 | 2026-12-30 05:37:15 |
| C2 | 16971356554 | 2027-01-15 06:56:02 |
| C3 | 16975056615 | 2027-01-15 07:51:49 |
| C4 | 16979922328 | 2027-01-15 08:52:52 |
| C5 | 16989615519 | 2027-01-15 10:49:37 |
| C6 | 16999860979 | 2027-01-15 12:40:55 |

인증된 GitHub 커넥터로 B2/C1 ZIP을 확보했고 두 ZIP의 무결성 검사가 통과했다. C1의 로컬 SHA-256 `de221f39421f80ca83071b09b09c640ddc4475823b6c0ade339da7da56a1f470`은 GitHub 메타데이터와 일치한다. B2의 로컬 SHA-256은 `b38d685fb50a54a46056d74fe6f50eb0552ac89553d4763d9e262622a50fc328`이며 GitHub Run 49709902671의 Artifact digest와 일치한다. 두 ZIP은 Cloud 임시 작업공간에 보관 중이다.

B2/C1을 우선 확보한다. 인증된 GitHub 다운로드 또는 권한이 승인된 runner에서 원본 ZIP을 받아 REST digest와 대조한다. 합성 fixture, 로그, JSON의 개인정보·인증정보를 확인한 후 승인된 비공개 저장소의 보존 정책을 적용한다. 장기 저장소가 확인되기 전까지 원격 인계 문서에 run, artifact, SHA와 만료를 기록한다. 재배포 승인, Win32 경계 구현 및 제품 패키징은 별도 Gate다.
