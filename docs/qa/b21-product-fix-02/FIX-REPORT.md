# Compact 메뉴와 편집 제어 영역 수정

PaletteApp은 즉시 layout effect로 첫 위치를 측정한다. 선택된 노드의 style 변경과 카드·메뉴의 border-box 크기 변경, 카드의 transition 종료·취소, viewport resize를 한 animation frame으로 합친다. 계산값이 같으면 직전 상태 객체를 그대로 반환한다. 메뉴의 style 자체는 관찰하지 않는다. 선택·편집·설정 및 컴포넌트 라이프사이클 경계에서 observer, 이벤트 리스너와 예약 프레임을 정리한다.

편집 제어 영역의 실제 하단과 8px 간격을 렌더링에 반영한다. Modern Rose와 기존 Palette의 작업 공간 높이를 이 간격에 맞춰 계산한다. 예약 공간은 편집 상태에서만 적용하고, 저장 좌표·배치 ID·소유권·크기에는 포함하지 않는다. 학교 런처와 편집 영역 및 선택창의 z-index와 기존 메뉴 위치 계산은 그대로다.

제품 변경은 PaletteApp, Modern Rose metrics, 기존 Palette metrics 및 Palette CSS에 한정했다. 제품 전용 커밋은 `874a977`이다.
