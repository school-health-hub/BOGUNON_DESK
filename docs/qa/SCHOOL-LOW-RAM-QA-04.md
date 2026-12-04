# SCHOOL-LOW-RAM-QA-04

2026-12-04 KST, Windows 11 x64 학교 PC. 기준 HEAD `54802b6654007c3aa000c0d86a026a37e3350d93`. [서명 후보 현장 준비](STORE-MSIX-SCHOOL-INSTALL-QA-03.md)를 이어간다.

| 작업 | 이번 적용 기준과 근거 | 현재 결과 |
| --- | --- | --- |
| A. 파일·해시 읽기 | 응답성·커밋 여유를 확인하고 순차 스트리밍. 2.5 GiB 공통 하한을 적용하지 않는다. | PASS. 기존 Artifact ZIP과 내부 암호문 SHA-256을 독립 재확인했다. |
| B. AES-256-GCM 인증 복호화 | 이 로컬 검증 전용 wrapper에서 시작 및 암호 입력 직후 가용 1280 MiB·커밋 여유 2 GiB·C:/F: 10/30 GiB 확인. 64 KiB 버퍼, scrypt maxmem 64 MiB, Node 한 인스턴스, 2회 인증 후 게시. | PASS. 사용자 보안 입력으로 GCM 2회 인증 성공. 암호문 원본은 변경되지 않았다. 이번 Node 피크 RSS는 79,347,712 bytes (75.7 MiB)였다. |
| C. MSIX 및 CER 정적 검사 | 동일 경량 wrapper에서 순차 해제·해시. 현 단계는 메모리에 패키지를 통째로 올리지 않는다. | PASS. 인증된 ZIP, signed MSIX 및 CER의 해시가 승인값에 일치했다. 기존 payload 284개, manifest, ASAR, block map이 동일하며 차이는 허용된 서명 항목으로 제한됐다. |
| D. MSIX 설치·단일 실행 | 학교 기기 관리자 정책 허가·명시 승인·현재 자원 재점검 필요. 이번 작업은 설치 2.5 GiB 보호 기준을 변경하지 않는다. | NOT RUN. |
| E. 자동 GUI 및 빌드 | 자동 GUI 4 GiB, Rust/Cargo 2.5 GiB, 전체 Electron 패키징 4 GiB 등 기존 Guardian 작업별 기준 유지. | NOT RUN. |

A와 unsigned C 사전검사를 같은 순차 PowerShell 호출에서 2.2초에 완료했다. 프로세스 lifetime peak working set 110.9 MiB, 이후 시스템 가용 1931 MiB, 커밋 여유 약 13.67 GiB였다. 이는 작업 증분이나 전체 시스템 피크를 의미하지 않는다. 초기 샘플은 가용 2092 MiB, C: 약 50.69 GiB, F: 약 115.42 GiB였다. 정적 사전검사는 파일에 쓰지 않았다.

경량 래퍼와 후보는 기존 비공개 QA 폴더의 독립 하위 경로에 유지한다. 소스의 기존 검증된 CLI Git blob을 고정했다. 암호는 사용자 보안 입력 후 UTF-8 stdin으로만 전달한다. 새 UUID 폴더를 사용해 원본을 보존한다. 예상 대용량 쓰기는 F:에서 암호문 임시 해제, 인증된 ZIP 및 검증된 MSIX를 각각 약 252 MiB씩 합계 약 757 MiB다. GCM 실패나 정상 취소 시 기존 CLI의 작업별 임시 파일 처리 계약을 적용하고, 강제 종료로 남은 파일은 검증 완료물로 취급하지 않는다. 복호화 중 가용 RAM과 커밋 여유를 표본 수집하고, 자원 불안정 시 안전 취소한다. 실패 시 자동 재시도하지 않는다.

제품 소스, 공통 Guardian, 인증서 저장소, 운영 프로필·앱, 페이지 파일에 변경을 가하지 않았다.

## 학교 PC 실행 결과

- 표본 가용 RAM 최저 1867 MiB. 표본 커밋 여유 최저 14,854,676,480 bytes (13.83 GiB). PowerShell 프로세스 lifetime peak working set 130.6 MiB. Node와 PowerShell 피크는 발생 시각이 다를 수 있다.
- 인증 ZIP SHA-256 `61C6310CD46BB6B4CF75D5393768662D5CB358FB6DEAA28DEBB89874D3ED66AF`. 검증기는 승인값 일치 후에만 4개 파일을 해제했다.
- signed MSIX SHA-256 `CECF7C9B6BF0BDA66B815BA70311C6457B2FD0E3AD1694978D396CD3159C4572`. CER SHA-256 `BC14DEF0D4E6590F49ADD29F1D5125A70AA9CDE69223276C1E7DA0E110CBCE32`. 검증 완료 후 디스크의 두 파일을 별도로 재해시했다.
- 공개 CER thumbprint `8686E8C264EE1EE79BEF946B6453C3515102B429`, 만료 2026-12-11 09:20:21 KST, 개인 키 없음. 인증서 목적 및 특성은 로컬 검증에서 확인했다.
- QA 패키지 등록 0건 및 LocalMachine/TrustedPeople의 해당 인증서 0건을 재확인했다. 신뢰 등록 후 SignTool 검증, 설치, 실제 앱 백업·복원, 자동 GUI, 빌드는 NOT RUN.
- 증거는 비공개 F: 검증 폴더의 `LOW-RAM-RESULT.json`에 보존했다. 암호·평문 파일을 Git에 넣지 않았다.
