# 웹 가계부 (Household Ledger)

## 1. 프로젝트 소개

- **팀 주제**: 오픈소스 소프트웨어 팀 프로젝트 (Team 10) — 개인 거래내역 파일 기반 웹 가계부
- **한 줄 소개**: 은행·카드사에서 내려받은 거래내역 파일(`.xlsx`, `.csv`)을 외부 서버 전송 없이 브라우저에서 바로 정리·분석·내보내기하는 종이 장부형 웹 가계부
- **배포 주소**: https://opensource-team10.github.io/household-ledger/

---

## 2. 주요 기능

### 1) 거래내역 파일 다중 업로드 및 자동 분석
- 파일 선택 버튼 및 드래그 앤 드롭으로 `.xlsx`, `.csv` 파일을 여러 개 한 번에 업로드할 수 있으며, 동일 파일의 중복 업로드를 방지합니다.
- 은행·카드사 파일 상단의 계좌정보·조회기간 등 안내 줄을 건너뛰고 앞쪽 20줄 안에서 제목 줄을 자동으로 찾습니다.
- 금융사마다 다른 열 이름(예: `거래일시`/`이용일자`, `적요`/`가맹점명`, `출금액`/`이용금액`, `입금액`/`맡기신금액`)을 자동 인식하고, 날짜를 `YYYY-MM-DD`, 금액을 숫자로 통일합니다.
- 열 이름을 자동으로 찾지 못한 파일은 미리보기 표와 드롭다운으로 제목 줄과 날짜·내용·수입·지출 열을 직접 지정할 수 있습니다.

<!-- 스크린샷 -->

### 2) 월별 조회 및 수입·지출 요약
- 등록된 거래내역에서 연·월(`YYYY-MM`) 목록을 자동 추출해 월별 건수와 함께 최신 월순으로 선택할 수 있습니다.
- 특정 월을 선택하면 상단 요약 카드 3개(**총 수입**, **총 지출**, **합계(수입 - 지출)**), 카테고리별 지출 합계 막대, 아래 거래 목록 표가 해당 월 기준으로 함께 갱신됩니다.

<!-- 스크린샷 -->

### 3) 카테고리 자동 분류·인라인 변경 및 카테고리별 지출 합계 막대
- 거래 내용(가맹점명·적요)을 키워드 사전으로 분석해 `식비`, `교통`, `쇼핑`, `통신`, `주거·공과금`, `의료`, `이체`, `급여·수입`, `기타`로 자동 분류합니다.
- 거래 목록 표의 각 행에서 드롭다운으로 카테고리를 즉시 변경할 수 있으며, 변경 내용은 `localStorage`에 자동 저장됩니다.
- 외부 차트 라이브러리 없이 순수 HTML/CSS 막대로 선택 기간의 카테고리별 지출 금액·건수·비중(%)을 금액 내림차순으로 시각화하며, 월 변경이나 카테고리 수정 시 실시간으로 갱신됩니다.

<!-- 스크린샷 -->

### 4) 거래 검색·필터·정렬 및 개별 편집
- 거래 내용·출처·카테고리 검색어, 거래 유형 필터(전체/수입/지출/은행/카드), 시작~종료 날짜 필터, 정렬 기준(최신순·오래된순·금액 높은순)과 **필터 초기화** 버튼을 제공합니다.
- 목록에서 개별 거래의 날짜·내용·금액을 수정하거나 삭제할 수 있으며, 상단 **전체 삭제** 버튼으로 데이터를 한 번에 초기화할 수 있습니다.
- 정리된 거래내역은 브라우저 `localStorage`에 자동 저장되어 새로고침해도 유지됩니다.

<!-- 스크린샷 -->

### 5) CSV 내보내기 및 다크 모드 전환
- 상단 **CSV 내보내기** 버튼으로 현재 조회 조건(선택 월·검색어·필터)에 맞는 거래내역을 다운로드할 수 있습니다. Excel에서 한글이 깨지지 않도록 UTF-8 BOM(`\uFEFF`)과 CRLF 줄바꿈, RFC 4180 이스케이프를 적용했습니다.
- 상단 다크 모드 전환 버튼으로 라이트/다크 테마를 전환할 수 있으며, CSS 변수와 `html`·`body` 동기화를 통해 버튼·카드·필터·입력창·표·하단부 전체가 일관되게 전환되고 `localStorage`에 유지됩니다.

<!-- 스크린샷 -->

---

## 3. 사용 기술

| 기술 | 역할 및 활용 내용 |
| :--- | :--- |
| HTML5 | 시맨틱 마크업 기반의 가계부 화면, 월별 조회 바, 요약 카드, 지출 막대, 파일 업로드·수동 매핑·거래 목록 표 구성 |
| CSS3 | 종이 가계부 콘셉트 스타일링(1px 구분선, `tabular-nums` 오른쪽 정렬, 순수 CSS 지출 막대, 반응형 레이아웃, 다크 모드 테마, Pretendard 웹폰트 가독성 적용) |
| JavaScript (Vanilla JS) | ZIP 압축 해제(`DecompressionStream`), XML 파싱(`DOMParser`), UTF-8/UTF-16/EUC-KR 디코딩(`TextDecoder`), 월별 조회·카테고리 자동 분류·지출 집계·UTF-8 BOM CSV 내보내기·검색/정렬/편집·다크 모드 구현 |
| localStorage | 서버 없이 브라우저 내부에 거래내역 JSON 및 테마 설정 영속 저장·복원 |
| GitHub Pages | `main` 브랜치 정적 파일 기반 무료 웹 배포 |

### 외부 JavaScript 라이브러리 없이 순수 HTML·CSS·JS로 만든 이유
1. **개인 금융 데이터 보호**: 은행·카드사 거래내역은 민감한 개인정보이므로 외부 서버 전송과 서드파티 JS 라이브러리 의존성을 완전히 제거하고, 모든 파일 읽기와 계산을 브라우저 내부에서만 처리하도록 설계했습니다. *(가독성 향상을 위한 Pretendard 웹폰트 CSS 외에는 외부 스크립트·라이브러리를 일절 사용하지 않습니다.)*
2. **웹 표준 API 학습**: 외부 엑셀·차트·CSV 라이브러리 대신 브라우저 내장 `DecompressionStream('deflate-raw')`, `DOMParser`, `TextDecoder`, `Blob`, 순수 HTML/CSS 막대만으로 핵심 기능을 직접 구현하며 웹 표준 동작 원리를 익혔습니다.
3. **가벼운 배포와 실행**: 패키지 설치나 빌드 과정 없이 정적 파일만으로 구성해 GitHub Pages는 물론 로컬에서 `index.html`을 직접 열어도 즉시 실행됩니다.

---

## 4. 페이지 구성 설명 및 폴더·파일 구조

### 화면 영역별 구성
1. **상단 헤더 (`header.ledger-header`)**: 페이지 제목(`가계부`), 브라우저 로컬 처리 안내 문구, **CSV 내보내기**·**전체 삭제**·**다크 모드 전환** 버튼
2. **월별 조회 바 (`section.month-bar`)**: 조회 월 드롭다운(`전체 기간` 및 월별 건수), `전체 기간` 초기화 버튼, 현재 기준 기간 안내
3. **요약 카드 영역 (`section.summary-grid`)**: 선택 기간 기준 **총 수입**(파란색 `#1F5FA8`), **총 지출**(빨간색 `#B03A2E`), **합계(수입 - 지출)** 3개 카드
4. **카테고리별 지출 합계 영역 (`section.category-summary-section`)**: 선택 기간 기준 카테고리별 지출 금액, 건수, 비중(%) 및 순수 HTML/CSS 막대 목록
5. **파일 업로드 영역 (`section.upload-section`)**: 드래그 앤 드롭 박스, 다중 **파일 선택** 버튼, 처리 상태·오류 안내 영역
6. **수동 열 지정 영역 (`section.mapping-section`)**: 자동 인식에 실패한 파일이 있을 때만 표시되며, 제목 줄·열 선택 드롭다운과 파일 앞부분 미리보기 표 제공
7. **거래 목록 영역 (`section.ledger-section`)**: 검색어·유형·기간(`~`)·정렬·필터 초기화 바, 표시 건수, 거래 목록 6열 표(`날짜 | 내용 | 카테고리 | 수입 | 지출 | 출처` 및 행별 수정·삭제 버튼)

### 폴더·파일 구조
```text
household-ledger/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md         # 한국어 버그 제보 이슈 템플릿
│   │   └── feature_request.md    # 한국어 기능 요청 이슈 템플릿
│   └── PULL_REQUEST_TEMPLATE.md  # 작업 내용/변경 사항/테스트 방법/관련 Issue PR 템플릿
├── css/
│   └── style.css                 # 종이 가계부 콘셉트 스타일시트 및 다크 모드 테마
├── js/
│   ├── xlsx-reader.js            # 순수 JS .xlsx ZIP 해제 및 첫 번째 시트 XML 파서
│   ├── csv-reader.js             # UTF-8/UTF-16/EUC-KR(CP949) 자동 판별 CSV 파서
│   ├── category-classifier.js    # 키워드 사전 기반 카테고리 자동 분류 및 정규화
│   ├── ledger-parser.js          # 헤더 자동 탐색, 금융사별 컬럼 별칭 매핑, 날짜·금액 정규화
│   ├── storage.js                # localStorage 거래 데이터 정규화·마이그레이션·저장·수정·삭제
│   ├── monthly-filter.js         # 월 목록 추출, 월별 거래 필터링 및 월 요약 계산
│   ├── category-summary.js       # 카테고리별 지출 합계·건수·비중(%) 집계
│   ├── csv-exporter.js           # UTF-8 BOM 포함 RFC 4180 CSV 직렬화 및 다운로드
│   ├── dark-mode.js              # html·body 동기화 다크 모드 전환 및 localStorage 테마 상태 저장
│   └── app.js                    # 화면 렌더링, 업로드·수동 매핑·검색·필터·정렬·편집·내보내기 제어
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
4. 아래 카테고리별 지출 막대(주거·공과금 73.2%, 교통 13.9%, 식비 8.0%, 쇼핑 3.4%, 의료 1.4%)를 확인하고, 표에서 카테고리를 바꾸거나 월별 조회·검색·정렬·CSV 내보내기·다크 모드 전환을 테스트할 수 있습니다.

### 실제 은행·카드사 파일 업로드 시 주의사항
- 지원 형식은 **`.xlsx`**와 **`.csv`**입니다.
- 구형 엑셀 파일(**`.xls`**)은 브라우저에서 직접 읽지 않으므로, **엑셀(또는 한셀/LibreOffice)에서 `.xlsx` 형식으로 다시 저장한 뒤 업로드**해 주세요.
- 업로드한 파일은 브라우저 안에서만 처리되며 외부 서버로 전송되지 않습니다.
- `.gitignore`에 `*.xlsx`, `*.xls`, `*.csv`가 등록되어 있어 개인 거래내역 파일이 GitHub에 실수로 올라가지 않도록 보호합니다(`samples/` 폴더만 예외).

---

## 6. GitHub 활동 요약

> 아래 표는 `2026-12-16` 시점의 실제 `git log` 및 `gh` 조회 기록(`main` 브랜치 `5ede08f` 기준)을 바탕으로 작성했습니다.

### 전체 활동 수치
| 항목 | 수량 | 비고 |
| :--- | :---: | :--- |
| 총 커밋 수 (`main` 기준) | 50건 | 일반 커밋 37건, PR 병합 커밋 13건 |
| 원격 브랜치 | 12개 | `main`, `feature/js`, `chore/repo-setup`, `feature/monthly-filter`, `docs/readme`, `feature/category-classification`, `feature/category-expense-bars`, `feature/csv-export`, `docs/remove-readme-retrospective`, `feature/dark-mode`, `docs/update-readme`, `fix/dark-mode` (+ `docs/readme-dark-mode`) |
| Issue | 12건 | 완료(`CLOSED`) 11건, 진행 중(`OPEN`) 1건(`#25`) |
| Pull Request | 13건 | 병합 완료(`MERGED`) 13건 (본 README PR 생성 전 기준) |

### 브랜치 목록
| 브랜치 | 용도 | 상태 |
| :--- | :--- | :--- |
| `main` | 기본 브랜치 및 GitHub Pages 배포 대상 | 활성 |
| `feature/js` | JS 기능 작업 브랜치 | 원격 유지 |
| `chore/repo-setup` | 저장소 구조·규칙·라이선스·템플릿 정비 | PR `#4` 병합 완료 |
| `feature/monthly-filter` | 월별 조회 기능 구현 | PR `#9` 병합 완료 |
| `docs/readme` | 평가 기준에 맞춘 `README.md` 개편 | PR `#11` 병합 완료 |
| `feature/category-classification` | 카테고리 자동 분류 및 표 인라인 변경 구현 | PR `#12` 병합 완료 |
| `feature/category-expense-bars` | 카테고리별 지출 합계 순수 HTML/CSS 막대 구현 | PR `#13` 병합 완료 |
| `feature/csv-export` | UTF-8 BOM 포함 CSV 내보내기 구현 | PR `#14` 병합 완료 |
| `docs/remove-readme-retrospective` | `README.md` 회고 항목 제거 | PR `#16` 병합 완료 |
| `feature/dark-mode` | 다크 모드 전환 기능 초기 구현 | PR `#19` 병합 완료 |
| `docs/update-readme` | `README.md` 최신 기능·파일 구조·활동 내역 동기화 | PR `#22` 병합 완료 |
| `fix/dark-mode` | 다크 모드 전체 영역(버튼·카드·하단부) CSS 변수 재구성 | PR `#24` 병합 완료 |
| `docs/readme-dark-mode` | `README.md`에 다크 모드 개선(PR `#24`) 반영 | 작업 중 (PR 생성 예정) |

*(참고: 포크 브랜치 `k-sm-1/plan` → PR `#2`, `qp857721-crypto/patch-1` → PR `#17`, `qp857721-crypto/patch-2` → PR `#20`도 모두 `main`에 병합 완료되었습니다.)*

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
| `#25` | [문서] README.md에 다크 모드 개선(PR `#24`) 반영 | `Kerfuffle-9999` | `documentation` | OPEN |

### Pull Request 목록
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

### 주요 커밋 기록 (`main` 기준, PR 병합 단위 요약)
| 날짜 | 주요 커밋 해시 | 작성자 | 작업 내용 |
| :---: | :--- | :--- | :--- |
| 2026-12-03 | `b96723a`, `775737b`, `0d6ebb6` | `Kerfuffle-9999` | 초기 저장소 구성, `.xlsx`·`.csv` 파일 읽기 기능 및 가계부 화면·`localStorage` 구현 |
| 2026-12-07~08 | `a4cca98`, `270b1bb` (`#2`) | `k-sm-1` | JS 모듈 고도화(검색·유형/기간 필터, 개별 수정·삭제, 중복 업로드 방지, 인코딩/별칭 확장) |
| 2026-12-11 | `de700a9` | `k-sm-1` | 초기 `README.md` 작성 |
| 2026-12-15 | `521670a`~`7ac98cd`, `f49cde3` (`#4`) | `Kerfuffle-9999` | 저장소 구조·규칙(`AGENTS.md`), MIT `LICENSE`, 이슈·PR 템플릿, `.gitignore` 정비 |
| 2026-12-15 | `ced9006`~`7fee2a2`, `7828148` (`#9`) | `Kerfuffle-9999` | 월별 조회 유틸리티·UI 구현 및 요약 카드·거래 목록 연동 |
| 2026-12-15 | `3f9c53f`, `fd07e00` (`#11`) | `Kerfuffle-9999` | 평가 기준에 맞춘 `README.md` 개편 |
| 2026-12-15 | `44043ef`~`999c651`, `e9068d9` (`#12`) | `Kerfuffle-9999` | 키워드 기반 카테고리 자동 분류, 저장소 마이그레이션 및 표 인라인 변경 구현 |
| 2026-12-15 | `7c4118b`~`3293751`, `31ce8dc` (`#13`) | `Kerfuffle-9999` | 카테고리별 지출 합계 집계 및 순수 HTML/CSS 막대 표시 구현 |
| 2026-12-15 | `4a02fa2`~`614cb16`, `f0986d4` (`#14`) | `Kerfuffle-9999` | UTF-8 BOM 포함 CSV 직렬화·다운로드 모듈 및 조회 목록 연동 |
| 2026-12-15 | `7bd29ae`, `c62a100` (`#16`) | `Kerfuffle-9999` | `README.md` 회고 항목 제거 |
| 2026-12-16 | `5e0cc70`~`3ec134e`, `bb4f0de` (`#17`) | `qp857721-crypto` | 거래 목록 정렬·필터 초기화 기능 추가, Pretendard 글꼴 적용 및 표·필터 UI 가독성 개선 |
| 2026-12-16 | `50fa636`, `2e04d46` (`#20`) | `qp857721-crypto` | `README.md` 활동 요약 및 팀원 기여 내역 업데이트 |
| 2026-12-16 | `8eb6155`~`02e5215`, `c5a31d1` (`#19`) | `mcwmcw68` | 다크 모드 전환 버튼·테마 스타일·`localStorage` 상태 저장 구현 및 README 기여 내역 반영 |
| 2026-12-16 | `c3df382`, `1ddc809` (`#22`) | `Kerfuffle-9999` | `README.md` 최신 기능·파일 구조 및 GitHub 활동 내역 동기화 |
| 2026-12-16 | `db866f6`, `be20039`, `5ede08f` (`#24`) | `Kerfuffle-9999` | CSS 변수 기반 다크 모드 전체 영역(버튼·카드·하단부) 개선 및 `html`·`body` 상태 동기화 |

---

## 7. 팀원 및 기여 내역

| 이름 | 담당 역할 | GitHub ID | 커밋 수 (`main`) | Issue / PR 및 실제 기여 내역 |
| :--- | :--- | :--- | :---: | :--- |
| 양시우 | 기획 | `qp857721-crypto` | 5건 | PR `#17`, `#20` — 프로젝트 기획 및 사용성 검토, 거래 목록 정렬(최신순·오래된순·금액 높은순)·날짜 구분(`~`)·필터 초기화 기능 추가, 필터 바·표 열 간격 보정 및 Pretendard 글꼴·글자 크기 가독성 개선, README 활동 요약·기여 내역 반영 |
| 오성택 | 콘텐츠설계 | | | |
| 문찬우 | HTML | `mcwmcw68` | 4건 | Issue `#18` / PR `#19` — 다크 모드 전환 버튼(`index.html`), 다크 테마 스타일(`css/style.css`), 테마 상태 저장 스크립트(`js/dark-mode.js`) 구현 및 README 기여 내역 반영 |
| 김민수 | CSS | `Kerfuffle-9999` | 38건 (일반 26 / 병합 12) | Issue `#3`, `#5`, `#6`, `#7`, `#8`, `#10`, `#15`, `#21`, `#23`, `#25` / PR `#4`, `#9`, `#11`, `#12`, `#13`, `#14`, `#16`, `#22`, `#24` — 초기 `.xlsx`·`.csv` 파서 및 가계부 화면·종이 장부 CSS 구현, 저장소 정비(`LICENSE`, 템플릿, `AGENTS.md`, `.gitignore`), 월별 조회, 카테고리 자동 분류·변경, 카테고리별 지출 막대, CSV 내보내기(UTF-8 BOM), 다크 모드 전체 영역 CSS 변수 재구성, README 문서 정비 및 PR 병합 관리 |
| 김성민 | JS | `k-sm-1` | 3건 (일반 2 / 병합 1) | Issue `#1` / PR `#2` — JS 모듈 고도화(검색·유형/기간 필터, 개별 거래 수정·삭제, 중복 파일 업로드 방지, 금융사별 별칭·인코딩 폴백 확장), 초기 `README.md` 작성 |

---

## 8. 라이선스

이 프로젝트는 [MIT License](./LICENSE)를 따릅니다. (`Copyright (c) 2026 OpenSource-team10`)
