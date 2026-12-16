# DESK22-C6-I 통합 인계

C6 독립 기능은 수다리 캐릭터의 실제 assistant 창과 전용 preload를 통해 create-only HWPX 저장을 제공한다. 일반 writer 경로를 억지로 재사용하지 않고 기존 Main owner에서 consumer를 결정하여 권한 혼동을 막았다.

검증된 제품 checkpoint는 `c63aa6545dfe8f63fe76f77d2215f2be75c49bad`, Windows QA checkpoint는 `91e3b34c3ce480025f6191b7c8d553dce80510c4`이다. Run `49795715783`, Artifact `16999860979`에서 focused 66/66, 실제 C2–C6 UI 5/5, 신규 회귀 0, 취소·timeout 후 descendant와 잔여 Electron process 0을 확인했다.

공식 통합 전에는 beta.25 단일 SHA에서 flag 기본 off, engine unavailable, C2–C6 UI, consumer 교차 접근, 회귀 비교를 다시 수행해야 한다. C5-R1 renderer timeout 해결, 보안 위험과 재배포 라이선스 승인도 별도 Gate다. 공식 통합·패키징·출시는 HOLD한다.
