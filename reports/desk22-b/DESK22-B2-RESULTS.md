# DESK22-B2 결과

## 판정

**PASS (독립 B2 범위)**. Windows focused tests 17/17, 실제 Electron Main/제한 IPC harness, 전체 기준선 비교, 공식 asset/manifest 검증 및 실제 descendant process tree 정리가 모두 PASS했다. 제품 통합·패키징·출시는 계속 HOLD한다.

## Source와 증거

- beta.24: `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`
- B1 제품 Source: `d07b123b02d2248ca6586160b1cb293969426bfb`
- B2 제품 checkpoint: `66c685086f74a0587381ed43c60a66ca835d6006`
- 전체 Windows 비교/서비스 Source: `f4d3853c2f912a1114a03c50f2240025d3a1baae`
- 최종 분류기 QA checkpoint: `91ae48fdb2e88ca13cc18e0cc59d00946220a79e`
- 전체 비교 Run: [49705962218](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49705962218) — SUCCESS
- 최종 재분류/서비스 Run: [49709902671](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49709902671) — SUCCESS
- 최종 Artifact: ID `16959216535`, digest `sha256:b38d685fb50a54a46056d74fe6f50eb0552ac89553d4763d9e262622a50fc328`

검증 OS는 Microsoft Windows Server 2025 `10.0.26100`, Electron 45.2.1, Node 24.22.1, ABI 150이다.

## 완료 기준

- focused tests: 17/17 PASS
- Linux focused 재검증: 17/17 PASS
- Main TypeScript 검사 포함 Electron production build: PASS
- 실제 Main 서비스 및 제한 IPC: PASS
- HWP 읽기, HWPX 읽기·생성·사본 편집·재열기: PASS
- 원본 보호, no-clobber, 손상 문서 거부: PASS
- symlink, junction, UNC, ADS, 외부 root 차단: PASS
- timeout·cancel 시 실제 descendant process 0개: PASS
- sender 격리, 결과 소비 후 본문 제거, 60초 TTL, temp 정리: PASS
- beta.24 대비 신규 회귀: 0
- 공식 installer/CLI/manifest 무결성: PASS

## 성능

최종 실측은 capability cold 619.3ms, warm 578.3ms, HWP 2,081.8ms, HWPX read 2,264.1ms, create/reopen 4,567.9ms, edit/reopen 4,316.7ms, Main peak RSS 88,895,488 bytes(84.78 MiB)다. 추가 리소스 83,108,165 bytes는 변하지 않았다.

## 변경 경계

제품 서비스·경로 정책은 변경하지 않았다. Windows runner의 linked/reparse temp ancestor를 제품 허용 root로 잘못 사용한 테스트 fixture를 물리 checkout 내부로 옮겼다. QA harness와 분류기만 별도 커밋으로 보강했다. UI, AI 계약, beta.25, main, Release/updater, 홈페이지, 운영 환경은 변경하지 않았다.
