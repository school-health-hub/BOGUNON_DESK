# 전체 통합 설계방 인계

`release/beta22-public-rc`의 제품 Source `fce5267497bb34a2a4c71d40db613a39365550a4`와 [결과](RESULTS.md)를 기준으로 판정한다. 이전 beta.20·beta.21 실행본과 QA 기록의 원본 SHA는 계속 참조할 수 있다.

자동 업데이트는 서명·해시 확인, 명시적 사용자 승인, 미저장 작업 보호, 실제 설치 종료·버전 확인, 안전한 재실행의 순서를 따른다. 시험 피드는 Disposable Runner에서만 사용한다. 공개 출시 판단에는 실제 RC 및 격리 시험 영수증, 실패 복구 범위, 게시자 서명 정책, 물리 화면 검수의 증거 수준을 함께 반영한다.

[제품 기준선 대조](https://github.com/school-health-hub/BOGUNON_DESK/compare/47b7839277336e0039fa0afd8c2216c1c8d51916...fce5267497bb34a2a4c71d40db613a39365550a4) · [최종 RC 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178)

검증된 후보는 [Artifact 16789873424](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352938618/artifacts/16789873424)다. 시험용 beta.21 설치 앱에서 원본 beta.22 NSIS로 자동 업데이트한 결과는 PASS다. 실제 운영 배포 앞에는 게시자 서명 정책, 물리 화면 항목, 설치 중 실패 복구 범위를 별도로 판정해야 한다. 사용자에게 반복 재설치를 정상 업데이트 절차로 요구하지 않는다. [최종 Windows 자동 업데이트](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178/artifacts/16792607236)
