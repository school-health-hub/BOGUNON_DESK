# B19-RELEASE-RC 인계

최종 제품 Source와 Windows 후보는 [검수 보고서](B19-RELEASE-RC-REPORT.md)에 고정한다. Windows 재검수에서 동일 Artifact의 EXE를 사용하고, Authenticode 상태와 manifest 서명을 각각 기록한다. 이 검수 브랜치는 공개 배포 작업을 시작하지 않는다.

## 검수 후보 복원

1. GitHub Actions에서 암호화 후보 Artifact를 내려받고 ZIP을 푼다.
2. 전달된 기존 암호를 보호된 로컬 환경에서만 입력하고, `ENCRYPTED-SHA256SUMS.txt`의 값을 `scripts/qa/google-oauth-stream-decrypt-01.mjs`의 `--expected-sha256`에 전달해 `candidates.zip.bogc`를 복원한다. 암호를 명령줄 인수로 전달할 필요가 없다.
3. 복원한 ZIP의 NSIS 및 Portable을 `SHA256SUMS.txt`와 대조한다. 같은 `2.0.0-beta.19` 이름의 RC01은 별개 후보다.
4. 다음 승인 범위에서 필요한 경우에만 일반 Google 테스트 계정 및 수다리 합성 요청으로 실연동을 확인한다. 기존 운영 사용자 프로필은 검수에 사용하지 않는다.

## 공개 및 운영 승인

한 세트의 EXE 해시를 확정한 뒤, 공개 버전·태그 일치와 기존 beta.19 검수본에서의 버전 상승 정책을 결정한다. 기존 업데이트 공개키/서명 절차를 사용한다. 운영 피드에 해당 후보를 게시하기 전에 서명 manifest와 실제 자동 업데이트 종단의 미검수 여부를 확인한다. 공개 GitHub Release, 홈페이지 다운로드, 운영 DB와 업데이트 활성화는 별도 승인 대상이다.
