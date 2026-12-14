# beta.21 암호화 패키지 검증

Windows x64 NSIS와 Portable은 고정 Source `47b7839277336e0039fa0afd8c2216c1c8d51916`에서 한 번 생성했다. [원본 암호화 Artifact 16778918481](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49333608563/artifacts/16778918481)

| 파일 | SHA-256 |
|---|---|
| `BOGUNON-DESK-Setup-2.0.0-beta.21-x64.exe` | `efa3673e0b0cd9ba552c99ed487165911e35c5fb9da29807146a708edc1b5f6b` |
| `BOGUNON-DESK-2.0.0-beta.21-win-x64.exe` | `f1fe237819154a71be02cb86b2e7ec4aecce78b1240c2c3fbd864f6fce78a9c6` |
| 내부 암호화 파일 `candidates.zip.bogc` | `867cd8a455558be07e698a28b8c35e4d2d2c37f96fffa91ce37b02e384ac71c2` |
| GitHub 외부 Artifact ZIP | `59c474ee74056b6e9ee19db7afac14436b9bf6321a926b127350afd05442c0e9` |

Artifact 만료는 **2027-01-14 01:28:57 KST**다. 패키징 Runner에서 인증 복호화한 ZIP과 암호화 전 ZIP의 SHA-256이 일치했다. GitHub에 올린 후보 실행 파일은 모두 암호화 파일 안에 있다. 제품 OAuth 값은 로그에서 제외했다.

초기 패키지 검사기의 소스 고정값에 beta.20의 SHA가 남아 해당 단계가 실패했다. 원래 제품 Source와 해시는 패키징 단계에서 검증·기록했고, 실패 뒤에도 같은 두 실행 파일을 암호화했다. 원래 실행 파일 및 암호문을 그대로 다운로드해 검사기를 바로잡은 뒤 검증을 재개했다. 재빌드·재패키징이나 원래 암호화 파일 재생성은 수행하지 않았다. [최초 패키징 로그](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49333608563) · [검사 재개 및 설치본 검수](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261)

## 재검증 PASS

GitHub-hosted Windows에서 원본 외부 ZIP을 내려받아 기록된 SHA-256을 확인하고, 기존 암호문의 두 단계 인증 복호화와 NSIS·Portable 원본 해시를 대조했다. 양쪽 내장 ASAR의 SHA-256은 `ad8737b14db3afc29f72c2d7ff517f35b1166ca4c1110dd0e71633e8c2dfc025`로 일치했다. 복구 실행은 종료된 최초 빌드의 staging 디렉터리를 다시 열 수 없으므로 당시 staging의 Source·버전 검수, 이번 실제 파일별 Source·버전 및 두 내장 ASAR 비교로 기록했다.

양쪽에 Google Desktop Client와 기존 네 가지 Scope, SUDARI projection CJS·캐릭터 9종, native helper 5종, 오프라인 OCR 파일을 확인했다. 내장 공식 origin 제한 및 DESK17 기본 OFF, 업무 공간 진입 계약, 기존 Ed25519 공개키 지문 `5a668acacf646ea5b238a69b2aff896374a3f14a1f9f2a0ddd338e585ba43bdf`도 확인했다.

두 실행 파일의 실제 Authenticode는 **NotSigned**다. Ed25519는 업데이트 검증용 공개키 계약으로 별도 확인했다. [재검증 및 Authenticode 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49335618261/artifacts/16780966895)
