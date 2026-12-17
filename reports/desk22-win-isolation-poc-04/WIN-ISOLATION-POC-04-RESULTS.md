# DESK22 후속 실행 검증

**WIN-ISOLATION-POC-04 BLOCKED · SUPPLIER-OUTREACH-01 WAITING_FOR_SEND_APPROVAL.** 기존 제품 `d231581a0072cc047e156544912ccbca40f967e2` 및 IeumOffice 엔진 유지. 제품 Adapter 연결과 공개 배포 HOLD.

## Windows 실행

| 시험 | Source | 원본 JSON SHA-256 |
|---|---|---|
| [49949315455](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49949315455) | `9b8fa6aa4ad4a6e95c6f369842f1058c5369ea26` | `b87034daf07165768d1d0f20e1803e8c2ca7077c6ea7449d79ed77fa6930c331` |
| [49949478371](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49949478371) | `cb2b397f32658c7634a57931edc683b17a83f844` | `c33eb5b1515f7049e032b2bd8404d63e527ace001edea9b99dbad426322da196` |

Windows Server x64 빌드 26100의 실제 runner에서 두 번 모두 컴파일을 완료했다. 로그에서 복원한 원본 JSON은 공개된 각 digest와 일치한다. 종전의 LPAC 조회 오류 87은 POC-02 원본에 보존했다.

- **DACL 사전 계약 PASS.** 일반 AppContainer 대조군은 AAP ACE와 자기 package SID ACE 모두 허용, opt-out 대상은 AAP 거부 및 자기 package SID 허용이었다. 양쪽 모두 예상 SID, capability 0, low integrity, suspended Job 소속과 설정된 한도를 확인했다. 대상만 모든 조건 및 IPv4/IPv6 부모 positive control 통과 후 resume했다. 이 결과는 합성 POC의 동작 계약 범위다.
- **Child 정상 시작 FAIL.** 두 실행에서 resume 후 결과 코드 `0xC0000142` (STATUS_DLL_INIT_FAILED)를 수신했다. Winsock 지연 로딩을 적용한 별도 진단에서도 같은 코드가 발생했고 파일 단계 마커는 없었다. 특정 DLL 또는 실패 원인은 확정하지 못했다.
- **합성 파일 ACL 및 네트워크 차단 미입증.** 파일·다른 작업 데이터·IPv4/IPv6 테스트의 raw 전체 단언은 FAIL이다. 유효한 child 결과가 없어 개별 차단 조건은 NOT RUN/미입증이며, 부모의 두 loopback 연결만 positive control PASS다.
- **정리 PASS, 정상 종료 미입증.** 두 실행 모두 대상 Job의 총 프로세스는 1개, 종료 후 active count 0이었다. 합성 프로필과 fixture를 제거했고 build directory 잔여 파일은 0개였다. 자손 차단의 실행 단언은 child 시작 실패로 미입증이다.

같은 loader 실패의 추가 반복은 중지한다. 다음 최소 진단은 승인된 실제 Windows 11 표준 사용자 환경에서 기존 권한 그대로 구동하거나, 정책 변경 없이 DLL 초기화 단계와 child 진입점을 구분할 수 있는 별도의 최소 의존성 probe를 검토하는 것이다.

## 남은 Gate

- **S07 BLOCKED.** 연결된 승인 표준 사용자 PC를 확보하지 못했다. [독립 실행 지침](WINDOWS11-STANDARD-USER.md)
- **S01 strict FAIL 유지.** 96 MiB 기존 결과를 재사용했다. 현재 run에서 stress 테스트는 NOT RUN이다. 시간상 commit/rollback을 분리하는 새 관측 근거가 필요하다. [미발송 Microsoft 문의 초안](MICROSOFT-JOB-ACCOUNTING-DRAFT.md)
- Native Broker는 정상 child 실행, 실제 ACL 및 네트워크 차단, 표준 사용자 환경과 Job accounting 검증 전까지 제품 연결 BLOCKED다.

## 공급자 문의

라이선스는 CLOSURE-04 WAITING_FOR_SUPPLIER 결정을 유지한다. 사용자 발송 승인은 접수되지 않아 채널은 미사용이고 발송 시각·메시지/Issue ID·회신은 없다. 공개 Issue 제출 시 승인된 본문만 게시한다. 동일 라이선스 조사나 외부 연락은 수행하지 않았다. [발송 승인 대기 자료](https://github.com/school-health-hub/BOGUNON_DESK/blob/af986423054f12a86fbee98f4c979fb607c13670/reports/desk22-license-closure-04/SUPPLIER-SEND-PACKET.md)
