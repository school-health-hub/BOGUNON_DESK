# 패키지 무결성 검수

고정 Source와 버전, 승인 OAuth Desktop Client 및 Scope, SUDARI projection CJS와 캐릭터, native helper와 오프라인 진입, 운영 Ed25519 설정, DESK17 기본 OFF를 승인 패키징 절차에서 확인한다. NSIS와 Portable을 별도로 추출해 각 내장 ASAR를 스테이징과 대조한다. 파일별 SHA-256, 암호화 컨테이너 해시, 인증 복원 및 Authenticode 결과는 실행 영수증에 기록한다. [패키징 실행](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49352938618)

NSIS와 Portable의 제작 및 암호화 Artifact 업로드가 끝났다. 최초 검사기는 beta.21 Source 고정값 때문에 실패했다. 패키징 당일 암호화 복원 검증은 PASS이며, 검사기 수정 작업은 동일 Artifact를 대상으로 수행한다. [원본 바이트 재검증](https://github.com/school-health-hub/BOGUNON_DESK/actions/runs/49354281718)
