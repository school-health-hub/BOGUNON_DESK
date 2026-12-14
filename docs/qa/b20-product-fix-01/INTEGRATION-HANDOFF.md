# B20-PRODUCT-FIX-01 차기 RC 인계

제품 후보 버전은 기획상 `2.0.0-beta.21`이다. 현재 `electron-p0/package.json` 및 배포 계약은 기존 beta.20이다. 기존 제품의 `compareUpdateVersions`를 직접 실행하여 beta.21 > beta.20 및 beta.19, 동일 버전은 0, beta.21 < 2.0.0임을 확인했다. manifest 서명, 키, 채널, 현재 운영 피드의 변경은 승인 범위 밖이다.

별도 패키징 승인 후 이 브랜치의 검증된 소스에 버전 변경을 적용하고 기존 승인된 Windows NSIS 및 Portable CI를 사용한다. 내장 Source, 파일별 SHA-256, OAuth Desktop Client 및 기존 Scope, SUDARI projection CJS, native helper, Authenticode, Ed25519 업데이트 계약을 이전 RC와 대조한다. 기존 패키지와 QA-03 증거를 함께 보존한다.

새 설치본의 우선 Windows 검수는 Wide/Compact에서 실제 OS 커서로 편집 버튼 중앙·가장자리, 저장된 학교 런처 위치, 선택창·확인창, 편집 종료 후 학교 시스템 입력, 충분한 빈 공간을 확보한 위젯 드래그와 크기 조절, 재실행 후 좌표 복원이다. 이 단계에서만 CI 브라우저 입력과 Windows Electron 포인터 라우팅 차이를 직접 대조할 수 있다. 업데이트 검수는 승인된 격리 피드에서만 수행한다.

운영 인증·DB·동기화, 실제 AI, WEB-PROD, 운영 업데이트 및 공개 출시는 HOLD다.
