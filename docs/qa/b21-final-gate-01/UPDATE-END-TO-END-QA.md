# GATE-B · 실제 업데이트 범위

**설치본 자체의 자동 업데이트 종단은 NOT RUN.** beta.20의 Main은 `app.getAppPath()/update-config.json`만 읽는다. 설치본에는 운영 GitHub Releases 카탈로그·beta 채널·기존 Ed25519 공개키가 내장되어 있다. QA 프로필 플래그는 저장 위치를 격리하지만, 내장 카탈로그 또는 신뢰 키는 교체하지 않는다. 제품은 HTTPS의 허용 origin과 서명을 검증한다. 운영 카탈로그를 바꾸거나, 기존 앱 파일을 수정하거나, TLS·서명 검사를 끄는 방법은 사용하지 않았다. [설치본 시작 및 업데이트 핸들러](https://github.com/school-health-hub/BOGUNON_DESK/blob/47b7839277336e0039fa0afd8c2216c1c8d51916/electron-p0/main/main.mts#L198) · [주소·서명 계약](https://github.com/school-health-hub/BOGUNON_DESK/blob/47b7839277336e0039fa0afd8c2216c1c8d51916/electron-p0/main/update-contract.ts#L68)

기존 고정 패키지에서는 수동 NSIS 인플레이스 설치 및 합성 프로필 13개 영역·DPAPI 보존 PASS, 모듈에서 같은 버전 다운로드 방지·서명/해시 변조·중단 PASS를 재사용했다. [기존 인플레이스와 업데이트 모듈](https://github.com/school-health-hub/BOGUNON_DESK/blob/6127608c7f1a9b474c22bb62b524c5c11dc59042/docs/qa/b21-release-rc/UPGRADE-COMPATIBILITY.md)

격리 보조 검수는 제품의 UpdateService와 Windows 설치 핸드오프를 별도 Vitest 프로세스에서 호출한다. 기존 시험의 일회용 Ed25519 키를 쓰고, 주입된 전송 어댑터는 합성 URL 두 개만 확인한 뒤 Runner의 loopback으로 매핑한다. 제품 실행본의 피드·키·동의 UI를 수정하거나 대체하지 않는다. 원래 서명 검증 방식으로 detection·바이트 스트리밍·폐기·설치 핸드오프를 단계별로 관찰한다.

설치 핸드오프는 설치 전 크기·해시를 재검사하고, 동작 후 파일 버전을 판정한다. 실패하더라도 기존 버전 파일이 그대로 있으면 재실행을 시도한다. 백업 복원이나 일부 덮어쓴 설치 파일을 되돌리는 트랜잭션 롤백은 확인되지 않았다. 실패 설치 및 실제 복구는 NOT RUN으로 유지한다. [Windows 핸드오프](https://github.com/school-health-hub/BOGUNON_DESK/blob/47b7839277336e0039fa0afd8c2216c1c8d51916/electron-p0/main/update-installer.ts)

격리 하네스의 [첫 설치 핸드오프 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49341487229/artifacts/16785411360)에서 원본 NSIS 223,779,372바이트 실제 loopback 전송, 저장 SHA-256 `efa3673e0b0cd9ba552c99ed487165911e35c5fb9da29807146a708edc1b5f6b`, 변조 바이트 차단, 잘못된 manifest 서명 거부, 중단 뒤 임시 파일 제거가 PASS였다. 버전 하향 차단 영수증 `highest-beta.json`은 설계대로 남았다. 설치 핸드오프는 초기 시도에서 종료 영수증을 얻지 못해 별도 진단으로 분리했다.

차기 실제 종단 시험에는 일반 설치본과 분리된 승인 시험 채널 및 시험용 신뢰 루트, 네트워크에서 운영 호스트가 차단됐다는 증거, 기존 버전·설정의 사전 스냅샷이 필요하다. 설치본의 동의 창, Main의 실제 다운로드, installer/재실행, 자료의 읽기 검증을 같은 실행에서 연결한 경우에만 설치본 E2E PASS로 집계한다. 실패 시나리오는 소유 Runner에서 설치 시작 전 중단과 설치 실행 중 실패를 별도로 다루며, 설치 전후 파일 버전·해시 및 합성 프로필 비교가 있어야 기존 상태 보존을 판정한다.

**격리 설치 핸드오프 FAIL.** 두 번째 진단에서 `parent-wait → installer-open → installer-start → installer-running`을 관측했다. 150초 이후에도 결과는 `installer-running`이었다. 따라서 프로세스 시작과 설치 직전 해시 검증까지는 확인했으나, 설치 완료·자동 재실행·업데이트 후 데이터 비교는 NOT RUN이다. 이 결과는 QA 하네스의 실제 NSIS 실행에 한정된다. 설치 프로그램이 대기하는 원인 및 정상 제품의 UI 업데이트에서도 같은 결과가 생기는지는 미확정이다. 제품 PowerShell 헬퍼가 설치 프로세스에 대해 제한 없는 `WaitForExit()`를 사용함은 확인했다. 종료 코드와 설치 로그를 안전하게 확보해 대기 원인을 확인하기 전까지 운영 자동 업데이트 승격을 권고하지 않는다. [격리 설치 진단 및 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49342432169/artifacts/16785636643)
