# 오프라인 검증

공식 자산·npm 의존성·Electron binary 준비 후 Windows Firewall outbound rule을 제품 Electron executable의 정규 절대 경로에 적용하고 실제 Main/IPC harness를 실행했다.

- HWP/HWPX 읽기: PASS
- HWPX 생성·사본 편집·재열기: PASS
- child 인증정보/proxy 미상속: PASS
- 외부 통신이 차단된 runner에서 로컬 처리: PASS
- 실제 AI 호출: 수행하지 않음

이 결과는 **격리 runner의 OS 차단 상태에서 정상 작동**했음을 뜻한다. 제품이 임의의 모든 네트워크 접근을 OS 수준에서 차단한다는 보장은 아니며, 제품 자체 네트워크 차단 보장은 NOT PROVEN이다. 기존 사용자 PC의 전역 방화벽은 변경하지 않았다.
