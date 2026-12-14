# 위젯 편집 회귀

Windows-hosted Chromium에서 제품 Renderer를 빌드하고 합성 Preload를 사용했다. 4개 프리셋, 추가 버튼 중앙/가장자리, 선택창·확인창, 키보드, 학교 업무 런처, 내부 IPC y=7→3, 좁은 경계에서 메뉴·핸들, 가로·세로 이동, 크기와 충돌, 설정 저장·복원, observer 정리 검수는 PASS다. [소스 및 Renderer 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352095481)

실제 beta.22 설치본의 Win32 조작에서 Compact·Standard·Wide·Full의 추가 버튼 중앙과 양쪽 가장자리, 키보드, 선택창, 학교 런처를 확인했다. 사용자 저장 런처 위치를 유지했다. [레이어 및 화면](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178/artifacts/16793086413)

가로·세로 실제 드래그, 크기 증가, 최소·최대 및 충돌 거부, 숨김·재표시, 편집 저장과 재실행 복원은 PASS다. [가로, 크기 및 저장](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178/artifacts/16792188896) · [세로 및 사방 여백 부족](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178/artifacts/16791768919)

선택 유지 중 y=7→3→4→5에서 메뉴 가시성과 핸들 hit-test는 PASS다. 해당 시나리오의 사방 여백 부족 fixture가 목표 위치에 도달하지 못해 실행 자체는 PARTIAL로 보존한다. 별도 deep-edge 시나리오에서는 사방 여백 부족을 직접 관측하고 PASS했다. [선택 상태 유지](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49355373178/artifacts/16791384266)

물리 듀얼모니터와 시스템 고배율은 NOT RUN이다.

별도 Compact 시나리오에서 실제 배치 정리를 클릭해 y=7에 있던 메모 카드를 앞 행으로 이동시켰다. 줄바꿈된 도구 모음 하단과 카드 핸들의 위치를 대조하고, 실제 Win32 포인터로 핸들을 눌러 선택 메뉴가 정상 열림을 확인했다. [Compact 배치 정리 화면 및 영수증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49356267036/artifacts/16790654415)
