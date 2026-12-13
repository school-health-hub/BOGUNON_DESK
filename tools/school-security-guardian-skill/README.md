# SECURITY-04B-3 · 명시 호출용 개발 Skill

[설치·사용·업데이트·제거](INSTALL.md) · [SKILL.md](bogunon-school-security-guardian/SKILL.md) · [파일 해시](validation/package.sha256)

기준 Skill 8ea76f691b00363d1d835300c9748f7d15f43a2f에서 판정 안내 직후 세 문단을 추가했다. 이전에는 종합 PASS와 핵심 미검증이 함께 나올 때의 처리 순서가 명시되지 않았다. 이제 NOT RUN·UNSUPPORTED를 별도로 보고하고 설정 확인과 실행 적용을 구분한다. 명확한 위험 변경에만 보류를 권고한다. 일반 업무는 계속한다.

## 후속 개선 항목 · 업데이트 서명

04B-2 합성 B5에서 서명 검증 비활성 설정에 대해 종합 LOW/PASS, update NOT RUN이 함께 나왔다. v1.1.0의 호출 구문 중심 검사에서 설정 선언을 놓쳤다. 실제 제품 적용 또는 사고는 확인되지 않았다. 향후 별도 승인 후 비활성 설정, 정상 활성 설정, 비실행 예제, 실제 소비 경로를 구분하는 회귀 사례로 관리한다. 이번에 엔진은 변경하지 않았다.

## 확인 범위

- 기존 6파일 중 SKILL.md만 변경했다. 공식 quick_validate.py 형식 검사, 명시 호출 정책, 내부 링크, ZIP 항목·CRC·내용, 고정 엔진 7개 해시를 확인했다. ZIP SHA-256은 INSTALL.md에 있다.
- validation/check.py, results.txt, network.txt는 04A 당시 자료다. 과거 해시와 설명은 위 기준 커밋에 보존했다. 현재 package.sha256은 04B-3용이다.
- 04B-2의 공유 환경 모델 행동 10/10은 이전 지침의 근거다. 이번 전체 합성·모델 재시험, 완전 격리 CLI 설치·자동 주입과 실제 Storage Guardian 동시 실행은 NOT RUN이다.
- Advisory Mode를 유지한다. 실제 설치, 제품 변경, CI 연계 및 배포를 수행하지 않았다. 공식 정책은 REVIEW_REQUIRED다.
