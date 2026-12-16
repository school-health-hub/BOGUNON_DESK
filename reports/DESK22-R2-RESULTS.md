# DESK22-R2 Windows 출력 진단

판정은 PARTIAL이다. R1의 네 조건별 Windows job 로그를 재검토했다. 각 job에 240초 Playwright timeout이 남았으며, 제품과 runner 원인을 구분할 내부 시점은 R1 로그에서 확인할 수 없다. 기존 결함 분류는 기준선 공통 재현을 뜻한다.

제품 비교 기준은 beta.24 `e8c3daf3eb118fa1d60a40fd362cdd1f30bd20b6`, C4 `88ab4dfa91cbd8ce0366df84e101a2fefdd9c911`, C5 `d83999903829551a8d77b3d75e5f2f1378372df3`이다. QA Source는 `a5eca5d06815a6c97891dd249ab8f9ca0896a37a`이다. [Windows Run 49814528991](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49814528991)

각 포맷을 별도 Windows 작업으로 실행한다. 기존 출력은 SVG를 이미지로 decode한 뒤 Canvas에서 PNG를 인코딩하며 PDF composer는 PNG를 사용한다. QA overlay는 studio 준비, 요청 및 확인, 파일 선택 IPC, 폰트, asset resolve, SVG, 이미지 decode, Canvas 인코딩, PDF compose, 저장 IPC 및 응답과 파일 읽기 시점을 기록한다. 이벤트는 정해진 이름과 경과 시간만 기록한다. 파일 write는 저장 IPC 구간에 포함되며 Main 내부 쓰기 시간을 별도로 측정하지 않는다.

세 기준선에서 overlay 적용을 로컬 확인했다. 이미지 및 PDF 구조 검증은 R1 검사를 재사용하며, PDF content stream 존재만으로 합성 본문 가시성을 확정할 수 없다. 정확한 root cause, 실제 산출물과 신규 회귀 판정은 Windows 결과에 의존한다. 제품 수정은 원인이 확인된 후 평가한다.
