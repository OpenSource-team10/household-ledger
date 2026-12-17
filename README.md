# 웹 가계부 (Household Ledger)

## 1. 프로젝트 소개

- **팀 주제**: 오픈소스 소프트웨어 팀 프로젝트 (Team 10) — 개인 거래내역 파일 기반 웹 가계부
- **한 줄 소개**: 은행·카드사에서 내려받은 거래내역 파일(`.xlsx`, `.csv`)을 외부 서버 전송 없이 브라우저에서 바로 정리·분석·예산 관리·출력하는 종이 장부형 웹 가계부
- **배포 주소**: https://opensource-team10.github.io/household-ledger/

---

## 2. 주요 기능

### 1) 거래내역 파일 다중 업로드 및 수동 거래 추가
- 파일 선택 버튼 및 드래그 앤 드롭으로 `.xlsx`, `.csv` 파일을 여러 개 한 번에 업로드할 수 있으며, 동일 파일의 중복 업로드를 방지합니다.
- 은행·카드사 파일 상단의 계좌정보·조회기간 등 안내 줄을 건너뛰고 앞쪽 20줄 안에서 제목 줄을 자동으로 찾습니다.
- 금융사마다 다른 열 이름(예: `거래일시`/`이용일자`, `적요`/`가맹점명`, `출금액`/`이용금액`, `입금액`/`맡기신금액`)을 자동 인식하고, 날짜를 `YYYY-MM-DD`, 금액을 숫자로 통일합니다.
- 열 이름을 자동으로 찾지 못한 파일은 미리보기 표와 드롭다운으로 제목 줄과 날짜·내용·수입·지출 열을 직접 지정할 수 있습니다.
- 거래 목록 상단의 **`+ 거래 추가`** 버튼으로 현금·은행·카드 거래내역을 파일 없이 직접 입력해 추가할 수 있습니다.

<!-- 스크린샷 -->

### 2) 월별 조회·수입/지출 요약 및 지출 통계 카드
- 등록된 거래내역에서 연·월(`YYYY-MM`) 목록을 자동 추출해 월별 건수와 함께 최신 월순으로 선택할 수 있습니다.
- 특정 월을 선택하면 상단 요약 카드 3개(**총 수입**, **총 지출**, **합계(수입 - 지출)**), 지출 요약 통계 카드 3개(**총 거래 건수**, **최대 지출 금액**, **건당 평균 지출**), 카테고리별 지출 합계·세부 예산, 월별 예산 진행률, 거래 목록 및 달력 뷰가 함께 갱신됩니다.

<!-- 스크린샷 -->

### 3) 카테고리 자동 분류·지출 합계 막대 및 월별·카테고리별 예산 관리
- 거래 내용(가맹점명·적요)을 키워드 사전으로 분석해 `식비`, `교통`, `쇼핑`, `통신`, `주거·공과금`, `의료`, `이체`, `급여·수입`, `기타`로 자동 분류하며, 표의 각 행에서 드롭다운으로 즉시 수정할 수 있습니다.
- 외부 차트 라이브러리 없이 순수 HTML/CSS 막대로 선택 기간의 카테고리별 지출 금액·건수·비중(%)을 금액 내림차순으로 시각화합니다.
- **카테고리별 세부 예산**: 식비·교통·쇼핑 등 항목별로 월 목표 예산을 설정(`localStorage` 저장)하면 지출 대비 소진율(%), 남은·초과 금액 및 상태 막대(안전 / 80% 이상 주의 / 100% 초과 강조)를 표시합니다. 세부 예산이 없는 항목은 기존처럼 전체 지출 대비 비중(%)으로 표시합니다.
- **월별 전체 예산 관리**: 기간별 전체 목표 예산을 설정하면 전체 지출률(%) 진행 막대와 남은·초과 금액을 실시간으로 확인할 수 있습니다.

<!-- 스크린샷 -->

### 4) 목록/달력 뷰 전환·검색/필터/정렬 및 일괄 편집
- **`목록 보기` / `달력 보기` 전환**: 달력 보기에서는 표준 `Date` 객체와 7열 CSS Grid로 월별 달력·일자별 수입/지출 합계·무지출 일수를 표시하며, 특정 날짜를 클릭하면 해당 일자의 상세 거래내역만 바로 필터링합니다.
- **검색·필터·정렬**: 거래 내용·출처·카테고리 검색어, 거래 유형 필터(전체/수입/지출/은행/카드), 시작~종료 날짜 필터, 정렬 기준 드롭다운(최신순·오래된순·금액 높은순), **필터 초기화** 버튼 및 표 헤더(`날짜`·`수입`·`지출`) 클릭 정렬을 지원합니다.
- **개별·일괄 편집**: 개별 수정·삭제뿐만 아니라 표 왼쪽 체크박스(전체 선택/행별 선택)로 현재 화면에 표시된 여러 거래를 골라 **카테고리 일괄 변경** 또는 **선택 삭제**할 수 있습니다.
- 상단 **전체 삭제** 버튼으로 거래내역과 저장된 월별·카테고리별 예산을 한 번에 초기화할 수 있으며, 모든 데이터는 브라우저 `localStorage`에 저장되어 새로고침해도 유지됩니다.

<!-- 스크린샷 -->

### 5) CSV 내보내기·인쇄/PDF 리포트 및 다크 모드
- **CSV 내보내기**: 현재 조회 조건에 맞는 거래내역을 UTF-8 BOM(`\uFEFF`)·CRLF·RFC 4180 이스케이프를 적용해 Excel에서 한글 깨짐 없이 다운로드합니다.
- **인쇄 / PDF**: 상단 **`인쇄 / PDF`** 버튼을 누르면 불필요한 버튼·업로드·필터·체크박스 UI를 숨기고 조회 기간·출력일이 포함된 인쇄 전용 레이아웃(`@media print`)으로 출력·PDF 저장할 수 있습니다.
- **다크 모드**: CSS 변수와 `html`·`body` 동기화를 통해 버튼·카드·달력·필터·입력창·표·하단부 전체가 종이 가계부 톤으로 일관되게 전환되며 `localStorage`에 유지됩니다.

<!-- 스크린샷 -->

---

## 3. 사용 기술

| 기술 | 역할 및 활용 내용 |
| :--- | :--- |
| HTML5 | 시맨틱 마크업 기반 가계부 화면, 월별 조회 바, 요약·통계 카드, 지출 막대·세부 예산 폼, 업로드·수동 매핑·달력·일괄 선택 7열 표 구성 |
| CSS3 | 종이 가계부 콘셉트 스타일링(CSS 변수 기반 라이트·다크 모드 통일, `1px` 구분선, `tabular-nums` 오른쪽 정렬, 순수 CSS 막대·7열 달력 Grid, `@media print` 인쇄 레이아웃, 반응형, Pretendard 웹폰트 가독성 적용) |
| JavaScript (Vanilla JS) | ZIP 압축 해제(`DecompressionStream`), XML 파싱(`DOMParser`), UTF-8/UTF-16/EUC-KR 디코딩(`TextDecoder`), 월별 조회·카테고리 분류·지출 집계·월별/세부 예산·달력 뷰·일괄 편집·수동 입력·표 정렬·UTF-8 BOM CSV 내보내기·인쇄·다크 모드 구현 |
| localStorage | 서버 없이 브라우저 내부에 거래내역 JSON, 월별/카테고리별 예산 및 테마 설정 영속 저장·복원 |
| GitHub Pages | `main` 브랜치 정적 파일 기반 무료 웹 배포 |

### 외부 JavaScript 라이브러리 없이 순수 HTML·CSS·JS로 만든 이유
1. **개인 금융 데이터 보호**: 은행·카드사 거래내역은 민감한 개인정보이므로 외부 서버 전송과 서드파티 JS 라이브러리 의존성을 완전히 제거하고, 모든 파일 읽기와 계산을 브라우저 내부에서만 처리하도록 설계했습니다. *(가독성 향상을 위한 Pretendard 웹폰트 CSS 외에는 외부 스크립트·라이브러리를 일절 사용하지 않습니다.)*
2. **웹 표준 API 학습**: 외부 엑셀·차트·캘린더·CSV 라이브러리 대신 브라우저 내장 `DecompressionStream('deflate-raw')`, `DOMParser`, `TextDecoder`, `Blob`, `Date`, `MutationObserver`, 순수 HTML/CSS 막대·Grid만으로 핵심 기능을 직접 구현하며 웹 표준 동작 원리를 익혔습니다.
3. **가벼운 배포와 실행**: 패키지 설치나 빌드 과정 없이 정적 파일만으로 구성해 GitHub Pages는 물론 로컬에서 `index.html`을 직접 열어도 즉시 실행됩니다.

---

## 4. 페이지 구성 설명 및 폴더·파일 구조

### 화면 영역별 구성
1. **상단 헤더 (`header.ledger-header`)**: 페이지 제목(`가계부`), 브라우저 로컬 처리 안내 문구, **인쇄 / PDF**·**CSV 내보내기**·**전체 삭제**·**다크 모드 전환** 버튼
2. **월별 조회 바 (`section.month-bar`)**: 조회 월 드롭다운(`전체 기간` 및 월별 건수), `전체 기간` 초기화 버튼, 현재 기준 기간 안내
3. **요약 카드 및 지출 통계 카드 (`section.summary-grid`, `section.summary-stats`)**: **총 수입·총 지출·합계** 3개 카드와 **총 거래 건수·최대 지출 금액·건당 평균 지출** 3개 카드
4. **카테고리별 지출 합계·세부 예산 및 월별 예산 관리 (`section.category-summary-section`, `section.budget-section`)**: 카테고리별 세부 목표 예산 설정 폼, 항목별 소진율/비중 막대 및 월별 전체 예산 진행 막대
5. **파일 업로드 및 수동 열 지정 (`section.upload-section`, `section.mapping-section`)**: 다중 파일 선택·드래그 앤 드롭, 상태 안내, 자동 인식 실패 시 수동 열 매핑 및 미리보기 표
6. **거래 목록·달력 영역 (`section.ledger-section`)**: **`목록 보기`/`달력 보기`** 전환 탭, **`+ 거래 추가`** 수동 입력 패널, 7열 월별 달력(`#calendarViewContainer`), 검색어·유형·정렬·기간(`~`)·필터 초기화 바, 일괄 작업 바(`#bulkActionBar`), 체크박스·정렬 가능 헤더를 갖춘 7열 거래 표(`선택 | 날짜 | 내용 | 카테고리 | 수입 | 지출 | 출처`)

### 폴더·파일 구조
```text
household-ledger/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md         # 한국어 버그 제보 이슈 템플릿
│   │   └── feature_request.md    # 한국어 기능 요청 이슈 템플릿
│   └── PULL_REQUEST_TEMPLATE.md  # 작업 내용/변경 사항/테스트 방법/관련 Issue PR 템플릿
├── css/
│   ├── style.css                 # 종이 가계부 콘셉트 기본·통계 카드·정렬 헤더·다크 모드 스타일시트
│   └── extras.css                # 월별/세부 예산·수동 입력·일괄 선택·월별 달력·@media print 인쇄 스타일시트
├── js/
│   ├── xlsx-reader.js            # 순수 JS .xlsx ZIP 해제 및 첫 번째 시트 XML 파서
│   ├── csv-reader.js             # UTF-8/UTF-16/EUC-KR(CP949) 자동 판별 CSV 파서
│   ├── category-classifier.js    # 키워드 사전 기반 카테고리 자동 분류 및 정규화
│   ├── ledger-parser.js          # 헤더 자동 탐색, 금융사별 컬럼 별칭 매핑, 날짜·금액 정규화
│   ├── storage.js                # localStorage 거래 데이터 정규화·마이그레이션·저장·수정·삭제
│   ├── monthly-filter.js         # 월 목록 추출, 월별 거래 필터링 및 월 요약 계산
│   ├── category-summary.js       # 카테고리별 지출 합계·건수·비중(%) 집계
│   ├── category-budget.js        # 월별 카테고리 세부 예산 저장 및 소진율(%)·상태 계산
│   ├── csv-exporter.js           # UTF-8 BOM 포함 RFC 4180 CSV 직렬화 및 다운로드
│   ├── calendar-view.js          # 표준 Date 기반 7열 월별 달력 셀 및 일별 수입·지출 집계
│   ├── ledger-extras.js          # 인쇄/PDF 리포트, 월별 목표 예산 관리, 거래내역 직접 추가
│   ├── summary-stats.js          # 거래 표 기반 지출 요약 통계(건수·최대·평균 지출) 자동 계산
│   ├── dark-mode.js              # html·body 동기화 다크 모드 전환 및 localStorage 테마 저장
│   ├── table-sort.js             # 날짜·수입·지출 표 헤더 클릭 정렬 및 재렌더링 동기화
│   └── app.js                    # 화면 렌더링, 업로드·수동 매핑·달력·일괄 편집·세부 예산·검색·내보내기 제어
├── samples/
│   ├── bank_sample.csv           # 테스트용 은행 형식 가상 거래내역 CSV
│   └── card_sample.csv           # 테스트용 카드사 형식 가상 거래내역 CSV
├── .gitignore                    # 실제 거래내역 파일(*.xlsx, *.xls, *.csv) 및 OS·에디터 임시 파일 제외 (samples 예외)
├── AGENTS.md                     # 프로젝트 기술 규칙 및 Git 협업 규칙
├── LICENSE                       # MIT 라이선스
├── README.md                     # 프로젝트 문서
└── index.html                    # 가계부 메인 HTML 페이지
```

---

## 5. 사용 방법

### 배포 페이지 또는 로컬에서 실행하기
- **웹에서 바로 사용**: https://opensource-team10.github.io/household-ledger/ 에 접속합니다.
- **로컬에서 실행**: 저장소를 클론한 뒤 `index.html`을 브라우저에서 엽니다.

### 샘플 파일로 체험하기
1. 저장소의 `samples/bank_sample.csv`와 `samples/card_sample.csv`를 준비합니다.
2. 화면의 **파일 선택** 버튼을 누르거나 두 파일을 업로드 영역에 한꺼번에 끌어다 놓습니다.
3. 총 13건의 거래가 하나로 합쳐져 표시되며, 상단 요약에 **총 수입 `2,889,000원` / 총 지출 `803,200원` / 합계 `2,085,800원`**이 계산됩니다.
4. 카테고리별 세부 예산 설정, 월별 예산 관리, **`달력 보기`** 일별 합계 확인, 체크박스 **일괄 카테고리 변경·선택 삭제**, **`+ 거래 추가`**, **CSV 내보내기**, **인쇄 / PDF**, **다크 모드 전환**을 차례대로 체험해 볼 수 있습니다.

### 실제 은행·카드사 파일 업로드 시 주의사항
- 지원 형식은 **`.xlsx`**와 **`.csv`**입니다.
- 구형 엑셀 파일(**`.xls`**)은 브라우저에서 직접 읽지 않으므로, **엑셀(또는 한셀/LibreOffice)에서 `.xlsx` 형식으로 다시 저장한 뒤 업로드**해 주세요.
- 업로드한 파일은 브라우저 안에서만 처리되며 외부 서버로 전송되지 않습니다.
- `.gitignore`에 `*.xlsx`, `*.xls`, `*.csv`가 등록되어 있어 개인 거래내역 파일이 GitHub에 실수로 올라가지 않도록 보호합니다(`samples/` 폴더만 예외).

---

## 6. GitHub 활동 요약

> 아래 표는 `2026-12-17` 시점의 실제 `git log` 및 `gh` 조회 기록(`main` 브랜치 `f31c8f2` 기준)을 바탕으로 작성했습니다.

### 전체 활동 수치
| 항목 | 수량 | 비고 |
| :--- | :---: | :--- |
| 총 커밋 수 (`main` 기준) | 83건 | 일반 커밋 61건, PR 병합 커밋 22건 |
| 원격 브랜치 | 20개 | `main` 외 기능·문서·수정 브랜치 19개(`docs/final-readme` 포함) |
| Issue | 25건 | 완료(`CLOSED`) 24건, 진행 중(`OPEN`) 1건(`#46` 본 문서 최신화) |
| Pull Request | 21건 | 병합 완료(`MERGED`) 21건 (본 최종 README PR 생성 전 기준) |

### Issue 목록
| 번호 | 제목 | 작성자 | 라벨 | 상태 |
| :---: | :--- | :--- | :--- | :---: |
| `#1` | js | `k-sm-1` | - | CLOSED |
| `#3` | 저장소 구조 및 설정 정비 | `Kerfuffle-9999` | - | CLOSED |
| `#5` | [기능] 월별 조회 | `Kerfuffle-9999` | `enhancement` | CLOSED |
| `#6` | [기능] 카테고리 자동 분류 및 수동 변경 | `Kerfuffle-9999` | `enhancement` | CLOSED |
| `#7` | [기능] 카테고리별 지출 합계 막대 표시 | `Kerfuffle-9999` | `enhancement` | CLOSED |
| `#8` | [기능] 정리된 가계부 CSV 내보내기 | `Kerfuffle-9999` | `enhancement` | CLOSED |
| `#10` | [문서] 평가 기준에 맞게 README.md 개편 | `Kerfuffle-9999` | `documentation` | CLOSED |
| `#15` | [문서] README.md 회고 항목 제거 | `Kerfuffle-9999` | `documentation` | CLOSED |
| `#18` | [기능] 다크 모드 전환 기능 추가 | `mcwmcw68` | `enhancement` | CLOSED |
| `#21` | [문서] README.md 최신 기능 및 GitHub 활동 내역 반영 | `Kerfuffle-9999` | `documentation` | CLOSED |
| `#23` | [버그] 다크 모드 전환 시 버튼 및 하단 영역 미적용 수정 | `Kerfuffle-9999` | `bug` | CLOSED |
| `#25` | [문서] README.md에 다크 모드 개선(PR `#24`) 반영 | `Kerfuffle-9999` | `documentation` | CLOSED |
| `#27` | [버그] 라이트·다크 모드 전환 버튼 가로 폭 변동 수정 | `Kerfuffle-9999` | `bug` | CLOSED |
| `#29` | [기능] 지출 요약 통계 카드 추가 | `mcwmcw68` | `enhancement` | CLOSED |
| `#31` | [기능] 거래내역 직접 추가 기능 (현금 지출 등 수동 입력) | `qp857721-crypto` | `enhancement` | CLOSED |
| `#32` | [기능] 월별 예산 설정 및 예산 대비 지출률 표시 | `qp857721-crypto` | `enhancement` | CLOSED |
| `#33` | [기능] 월간 리포트 인쇄 및 PDF 저장 지원 | `qp857721-crypto` | `enhancement` | CLOSED |
| `#35` | [기능] 거래내역 일괄 선택 (다중 삭제 및 카테고리 일괄 변경) | `qp857721-crypto` | `enhancement` | CLOSED |
| `#36` | [기능] 개별 거래 내역 삭제 버튼 추가 | `mcwmcw68` | `enhancement` | CLOSED |
| `#37` | [기능] 월별 달력(캘린더) 뷰 전환 및 일별 수입·지출 요약 | `qp857721-crypto` | `enhancement` | CLOSED |
| `#38` | [기능] 카테고리별 세부 예산 설정 및 항목별 소진율 표시 | `qp857721-crypto` | `enhancement` | CLOSED |
| `#39` | [기능] 거래 목록 정렬(날짜·수입·지출) 기능 추가 | `mcwmcw68` | `enhancement` | CLOSED |
| `#41` | [정비] 신규 기능 UI 톤·다크 모드 통일 및 README.md 최종 최신화 | `Kerfuffle-9999` | `enhancement` | CLOSED |
| `#43` | [버그] 전체삭제 시 예산이 초기화가 안되는 오류 | `qp857721-crypto` | `bug` | CLOSED |
| `#46` | [문서] README.md 최종 기능(PR `#45`) 및 GitHub 활동 내역 반영 | `Kerfuffle-9999` | `documentation` | OPEN |

### Pull Request 목록 (병합 완료 21건)
| 번호 | 제목 | 작성자 | 브랜치 | 상태 | 병합일 |
| :---: | :--- | :--- | :--- | :---: | :---: |
| `#2` | JS 수정 | `k-sm-1` | `k-sm-1:plan` → `main` | MERGED | 2026-12-08 |
| `#4` | chore: 저장소 구조 및 설정 정비 | `Kerfuffle-9999` | `chore/repo-setup` → `main` | MERGED | 2026-12-15 |
| `#9` | feat: 월별 조회 기능 추가 | `Kerfuffle-9999` | `feature/monthly-filter` → `main` | MERGED | 2026-12-15 |
| `#11` | docs: 평가 기준에 맞게 README.md 개편 | `Kerfuffle-9999` | `docs/readme` → `main` | MERGED | 2026-12-15 |
| `#12` | feat: 카테고리 자동 분류 및 수동 변경 기능 추가 | `Kerfuffle-9999` | `feature/category-classification` → `main` | MERGED | 2026-12-15 |
| `#13` | feat: 카테고리별 지출 합계 막대 표시 기능 추가 | `Kerfuffle-9999` | `feature/category-expense-bars` → `main` | MERGED | 2026-12-15 |
| `#14` | feat: UTF-8 BOM 포함 CSV 내보내기 기능 추가 | `Kerfuffle-9999` | `feature/csv-export` → `main` | MERGED | 2026-12-15 |
| `#16` | docs: README.md에서 회고 항목 제거 | `Kerfuffle-9999` | `docs/remove-readme-retrospective` → `main` | MERGED | 2026-12-15 |
| `#17` | 거래 목록 정렬·필터 초기화 기능 추가 및 글꼴·표 UI 개선 | `qp857721-crypto` | `qp857721-crypto:patch-1` → `main` | MERGED | 2026-12-16 |
| `#19` | feat: 다크 모드 전환 기능 추가 | `mcwmcw68` | `feature/dark-mode` → `main` | MERGED | 2026-12-16 |
| `#20` | README 활동 요약 및 팀원 기여 내역 업데이트 | `qp857721-crypto` | `qp857721-crypto:patch-2` → `main` | MERGED | 2026-12-16 |
| `#22` | docs: README.md 최신 기능 및 GitHub 활동 내역 반영 | `Kerfuffle-9999` | `docs/update-readme` → `main` | MERGED | 2026-12-16 |
| `#24` | fix: 다크 모드 전체 영역(버튼·카드·하단부) 적용 개선 | `Kerfuffle-9999` | `fix/dark-mode` → `main` | MERGED | 2026-12-16 |
| `#26` | docs: README.md에 다크 모드 개선(PR `#24`) 반영 | `Kerfuffle-9999` | `docs/readme-dark-mode` → `main` | MERGED | 2026-12-16 |
| `#28` | fix: 다크 모드 전환 버튼 가로 폭 변동 수정 | `Kerfuffle-9999` | `fix/dark-mode-button-width` → `main` | MERGED | 2026-12-16 |
| `#30` | feat: 지출 요약 통계 카드 기능 추가 | `mcwmcw68` | `feature/summary-states` → `main` | MERGED | 2026-12-16 |
| `#34` | feat: 거래내역 직접 추가, 월별 예산 관리, 인쇄/PDF 리포트 기능 추가 | `qp857721-crypto` | `qp857721-crypto:feat/budget-manual-print` → `main` | MERGED | 2026-12-16 |
| `#40` | feat: 거래 목록 정렬(날짜·수입·지출) 기능 추가 | `mcwmcw68` | `feature/table-sort` → `main` | MERGED | 2026-12-16 |
| `#42` | chore: 신규 기능 UI 톤·다크 모드 통일 및 README.md 최종 최신화 | `Kerfuffle-9999` | `chore/polish-ui-and-readme` → `main` | MERGED | 2026-12-16 |
| `#44` | fix: 전체 삭제 시 월별 예산 초기화 수정 및 README 최신화 | `Kerfuffle-9999` | `fix/clear-all-reset-budget` → `main` | MERGED | 2026-12-17 |
| `#45` | feat: 거래 일괄 선택, 월별 달력 뷰, 카테고리별 세부 예산 기능 추가 | `Kerfuffle-9999` | `feature/bulk-calendar-category-budget` → `main` | MERGED | 2026-12-17 |

---

## 7. 팀원 및 기여 내역

| 이름 | 담당 역할 | GitHub ID | 커밋 수 (`main`) | Issue / PR 및 실제 기여 내역 |
| :--- | :--- | :--- | :---: | :--- |
| 양시우 | 기획 | `qp857721-crypto` | 11건 | Issue `#31`~`#33`, `#35`, `#37`, `#38`, `#43` / PR `#17`, `#20`, `#34` — 거래 목록 정렬·필터 초기화·글꼴/표 UI 개선, 거래내역 직접 추가(`+ 거래 추가`), 월별 예산 관리 및 인쇄/PDF 리포트 구현, 기능 기획·버그 제보 및 README 업데이트 |
| 오성택 | 콘텐츠설계 | | | |
| 문찬우 | HTML | `mcwmcw68` | 12건 | Issue `#18`, `#29`, `#36`, `#39` / PR `#19`, `#30`, `#40` — 다크 모드 전환 기능(`js/dark-mode.js`), 지출 요약 통계 카드(`js/summary-stats.js`), 표 헤더 클릭 정렬(`js/table-sort.js`) 구현 |
| 김민수 | CSS | `Kerfuffle-9999` | 57건 (일반 36 / 병합 21) | Issue `#3`, `#5`~`#8`, `#10`, `#15`, `#21`, `#23`, `#25`, `#27`, `#41`, `#46` / PR `#4`, `#9`, `#11`~`#14`, `#16`, `#22`, `#24`, `#26`, `#28`, `#42`, `#44`, `#45` — 초기 `.xlsx`·`.csv` 파서·가계부 UI/종이 장부 CSS, 저장소 정비, 월별 조회, 카테고리 분류·지출 막대, CSV 내보내기, 다크 모드 개선·UI 톤 통일, 전체 삭제 예산 초기화, 거래 일괄 선택·월별 달력 뷰·카테고리별 세부 예산 구현, 충돌 해결·PR 병합 관리 및 README 정비 |
| 김성민 | JS | `k-sm-1` | 3건 (일반 2 / 병합 1) | Issue `#1` / PR `#2` — JS 모듈 고도화(검색·유형/기간 필터, 개별 거래 수정·삭제, 중복 파일 업로드 방지, 금융사별 별칭·인코딩 폴백 확장), 초기 `README.md` 작성 |

---

## 8. 라이선스

이 프로젝트는 [MIT License](./LICENSE)를 따릅니다. (`Copyright (c) 2026 OpenSource-team10`)
