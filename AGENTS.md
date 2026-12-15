# 프로젝트 규칙
- 이 프로젝트는 HTML, CSS, 순수 JavaScript(Vanilla JS)만 사용한다.
- 프레임워크, 외부 라이브러리, CDN, npm 패키지, TypeScript는 사용하지 않는다.
- 데이터 저장은 localStorage를 사용한다.
- 답변과 코드 주석은 한국어로 작성한다.

## Git 규칙
- main 브랜치에 직접 커밋하지 않는다.
- 작업은 항상 Issue → 브랜치 → 커밋 → PR → merge 순서로 한다.
- 브랜치 이름: feature/기능명, fix/버그명, docs/문서명, chore/작업명 (영어 소문자, 하이픈)
- 커밋은 의미 있는 작은 단위로 나누고, 메시지는 "종류: 한 일" 형식의 한국어로 쓴다.
  - 종류: feat, fix, docs, style, refactor, chore (예: "feat: 월별 조회 필터 추가")
- PR 설명에는 작업 내용, 변경 파일, 테스트 방법, 관련 Issue(Closes #번호)를 쓴다.
- PR은 만들기만 하고, merge는 사용자가 확인한 뒤에 한다.
- 새 작업은 항상 git pull로 최신 main을 받은 뒤 새 브랜치에서 시작한다.
