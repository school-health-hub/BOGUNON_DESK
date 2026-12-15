# SUDARI-LIVE-01 학교 PC 인계

제품 Source는 `033052617b320c08a87a9dd3d109b8e74e4434bf`이며 Windows 검수 빌드 Source는 `856497864d0c041a73890086ac6232599c829ef1`이다. 기존 product Main과 beta.22 설치본을 보존한다.

Windows Runner에서 승인 addon의 SHA-256과 기존 제품 소스 일치를 확인했다. 네트워크가 차단된 별도 Windows 프로필에서 검수 창 실행 PASS. 지정 문장 바꿔치기와 실패·동시 요청·재실행 후 중복 실행 차단 테스트 2개 PASS. 기존 BOGC 형식 암호화와 인증된 왕복 검증 PASS. 실제 계정 연결과 추론은 NOT RUN이다. [Windows Actions](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49447811030)

[암호화 검수 빌드](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49447811030/artifacts/16837615244)는 2026-12-22 11:37 KST까지 제공된다. `SUDARI-LIVE-01.zip.bogc`의 SHA-256은 아래 값이다.

```text
d443d94b474f0e12260cac746c8f97e98123fafba2eef0e9c3bcc67ad415cde1
```

## Local Codex에서 할 일

1. 암호화 파일과 함께 제공되는 `google-oauth-stream-decrypt-01.mjs`를 보호된 F: 작업 폴더에 둔다. 기존 BOGC 전달용 비밀값을 로컬 비밀 입력 방식으로만 제공한다. 파일 해시와 복호화 영수증을 확인한다.

   ```powershell
   node .\google-oauth-stream-decrypt-01.mjs .\SUDARI-LIVE-01.zip.bogc .\SUDARI-LIVE-01.zip --expected-sha256=d443d94b474f0e12260cac746c8f97e98123fafba2eef0e9c3bcc67ad415cde1
   ```

2. 복호화한 ZIP을 F:의 신규 폴더에 풀고 `START-SUDARI-LIVE.cmd`를 실행한다. 앱은 C: 10 GiB, F: 30 GiB, 가용 RAM 0.75 GiB 조건을 확인한다. 설치 및 관리자 권한 승격은 필요 없다.
3. 기존 beta.22 계정 상태는 기존 앱에서 확인한다. 검수 창은 `%LOCALAPPDATA%\BOGUNON-SUDARI-LIVE-01`의 별도 DPAPI 프로필과 1회 요청 기록을 사용한다. 격리 프로필에 연결이 없거나 만료된 경우에만 같은 ChatGPT 계정으로 공식 동의를 완료한다. 기존 인증 파일을 복사하면 안 된다.
4. 검수 창에서 실제 직접 사용 권한과 모델을 확인한다. 권한이 없거나 모델 조회에 실패하면 표시된 제한 사유를 기록하고 종료한다.
5. 수다리에서 ChatGPT Provider를 선택하고 **보건실 운영시간 안내 문구를 한 문장으로 써 주세요.** 를 사용자가 직접 한 번 전송한다. 실제 응답과 화면 표시를 직접 확인한다. 실패하거나 취소하더라도 전송을 재시도하지 않는다.

별도 API Key, 추가 결제 및 다른 유료 Provider 선택 없이 검수한다. 학생정보를 사용하지 않는다. 계정 식별자·토큰·답변 원문은 공유하지 않는다. [검수 결과 양식](../../../scripts/qa/sudari-live-01/실행안내.md)

beta.23 배포 패키징, main 병합, 공개 Release, 운영 업데이트 및 beta.22 교체는 HOLD다.
