# 세상을 바꾼 세계사 100대 사건

사이트 주소: https://wanimini.github.io/world-history-100/

`index.html`을 더블클릭하면 열립니다. 서버나 설치가 필요 없습니다.

- `js/data/events.js`: 사건 100개의 번호(일어난 순서), 제목, 연도, 지역, 한국사 여부, 시대
- `js/data/era-1.js` ~ `era-6.js`: 시대별 사건 상세 내용 (`DETAILS[번호]`)
- `js/app.js`: 연표, 검색, 상세 보기, 복습 기능
- `css/style.css`: 디자인 (시대별 색은 `--e1` ~ `--e6`)
- `images/`: 그림. 작가, 출처, 라이선스는 각 사건의 `img`에 적음. `images/maps/`와 `images/world.svg`는 직접 만든 지도 (해안선, 국경, 강: Natural Earth, 퍼블릭 도메인). 위치 이름표는 각 사건의 `where`에 적음
- `fonts/`: 글꼴과 라이선스

`sources`의 마지막 숫자는 확인 방법입니다. `1`은 원문을 열어 연도와 숫자를 대조한 자료, `0`은 검색 요약으로만 확인한 자료입니다.

`unsure`에는 적어 둔 출처에서 연도나 숫자를 직접 확인하지 못한 문장을 모았습니다. 상세 화면의 출처 아래에 표시됩니다.

`manifest.webmanifest`, `icons/`, `sw.js`는 휴대폰 홈 화면 아이콘과 오프라인 보기를 위한 파일입니다.
