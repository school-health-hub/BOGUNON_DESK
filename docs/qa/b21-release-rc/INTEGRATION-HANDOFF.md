# beta.21 RC 전체 통합 인계

합성 QA 프로필에서 사용한 실행본과 패키징 증거는 [PACKAGE-VERIFICATION.md](PACKAGE-VERIFICATION.md)에, 설치본 판정과 잔여 검수는 [RESULTS.md](RESULTS.md)에 있다. [WIDGET-EDITOR-WINDOWS-QA.md](WIDGET-EDITOR-WINDOWS-QA.md) 및 [UPGRADE-COMPATIBILITY.md](UPGRADE-COMPATIBILITY.md)에서 실제 Win32 클릭·드래그, 저장 geometry, 설치·업데이트 검수 단계를 확인할 수 있다.

Artifact는 GitHub Actions 아카이브에서 승인된 경로로 다운로드하고 암호화 파일의 SHA-256을 먼저 대조한다. 기존 인증 복호화 방식으로 복원하고, 설치본과 Portable의 파일별 SHA-256을 다시 확인한다. 복호화 키와 암호는 기존 승인 경로로만 취급한다.

Artifact는 제한된 검수용으로 분류한다. 운영 배포 및 자동 업데이트 승격은 별도 결정이다. 이전 beta.20 후보와 수정 브랜치, QA 증거는 동결했다.

후보 상태는 **PARTIAL**이다. 정상 마우스·인플레이스 설치의 PASS와 선택 중 IPC 좌표 갱신 경로의 FAIL을 함께 인계한다. 공개 승격 판단에는 Compact 최신화 문제의 범위와 운영 업데이트 및 실제 Windows 롤백 미검수 상태를 반영한다.
