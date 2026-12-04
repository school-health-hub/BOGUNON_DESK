# STORE-MSIX-SCHOOL-INSTALL-QA-03

2026-12-04 KST. 시작 HEAD `d1c810e2e9c5abf1d7901d6dd8ff5efab21208fd`, 브랜치 `feature/msix-store-no-finance-01`. [클라우드 서명 인계](STORE-MSIX-SCHOOL-FINAL-QA-02.md)와 [기존 학교 PC 원본 복원](SCHOOL-STORE-QA-RESTORE-01.md)을 참조한다.

| 항목 | 판정 | 학교 PC 근거 |
| --- | --- | --- |
| Windows 환경과 출발 상태 | PASS | Windows 11 x64, C: 약 50.72 GiB, F: 약 115.67 GiB. 최초 RAM 1379 MiB에서 보안창 시작 직전 2592 MiB로 회복. 최초 커밋 여유 약 13.12 GiB. 시작 시 BOGUNON 이름 프로세스 0건. 자동 GUI는 시작하지 않았다. |
| 암호화 Artifact 다운로드 및 해시 | PASS | [Artifact 15787707719](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/47235324250/artifacts/15787707719), 외부 ZIP `7a923036b0a58d297cf028df3b969681bee290ec463ed4c3cf04519489683516`, 내부 암호문 `902850F9B8829B0282133F472E359B279E39BFEE8F0775A18D6AF43890BC6E83`. 기존 비공개 F: 폴더의 새 하위 경로에 저장했다. |
| 기존 unsigned 원본 | PASS | SHA-256 `B4C01F776BBDB8801D95816972C44CF785C0AB49AF99DE2F1549181279908F00` 일치. 원본을 교체하지 않았다. |
| 인증 복호화, signed MSIX/CER, payload 비교 | NOT RUN | 보안 입력창의 첫 Guardian 검사에서 HOLD되어 암호 입력 및 복호화가 시작되지 않았다. 재측정 RAM 2248–2331 MiB, C: 50.70 GiB, F: 115.42 GiB. RAM 2560 MiB 이상이 확보되면 기존 검증 창을 다시 열고 내부 ZIP, signed MSIX, CER, thumbprint 및 원본 payload를 검증한다. |
| 인증서와 AppX 사전 상태 | PASS | CurrentUser/LocalMachine의 TrustedPeople·Root·My에서 동일 thumbprint 및 QA Subject 0건. 현재 사용자의 해당 QA AppX 등록 0건. Windows SDK SignTool 도구 존재 확인. |
| 설치 승인 | NOT RUN | 현재 셸의 관리자 토큰 확인. 학교 기기 관리자의 정책 허용과 이번 공개 CER 등록에 대한 사용자 명시 승인 모두 미확보. 로컬 레지스트리 관찰만으로 정책 허용을 판정하지 않았다. |
| 실제 설치, 실행, 백업·복원, 제거·재설치 | NOT RUN | 현장 승인 및 자원 게이트 대기. 기존 클라우드 QA 증거를 유지한다. |
| QA 인증서 정리 | NOT RUN | 인증서 저장소를 변경하지 않았다. |
| 프로세스 잔여·운영 데이터 보호 | PASS | 이 단계에서 앱을 설치하거나 실행하지 않았으며 운영 데이터와 프로필에 쓰지 않았다. 최종 설치 QA 후 프로세스 잔여 검증은 별도다. |

승인 대상은 `LocalMachine/TrustedPeople`의 공개 CER 한 장, thumbprint `8686E8C264EE1EE79BEF946B6453C3515102B429`다. 신뢰는 이 키로 서명된 다른 패키지에도 영향을 줄 수 있다. 완료 후 이번 작업으로 등록한 정확한 QA AppX만 제거하고, 새로 추가한 정확한 thumbprint만 같은 저장소에서 제거해 사전 상태를 대조한다. 인증서 유효 기한은 2026-12-11 09:20 KST이며 타임스탬프가 없다. 제품 소스 변경, 재패키징, 공개 배포는 수행하지 않았다.
