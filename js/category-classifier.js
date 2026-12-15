/**
 * 거래 내용(가맹점명·적요) 기반 카테고리 자동 분류 모듈
 * - 외부 라이브러리 없이 키워드 사전으로 식비/교통/쇼핑/통신/주거·공과금/의료/이체/급여·수입/기타 분류
 * - 사용자가 표에서 수동 변경할 때 사용할 표준 카테고리 목록 제공
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});

  // 표준 카테고리 목록 (표 드롭다운 및 유효성 검사 기준)
  const CATEGORIES = [
    '식비',
    '교통',
    '쇼핑',
    '통신',
    '주거·공과금',
    '의료',
    '이체',
    '급여·수입',
    '기타'
  ];

  const CATEGORY_SET = new Set(CATEGORIES);

  // 카테고리별 키워드 규칙 (우선순위 순서대로 검사)
  const EXPENSE_RULES = [
    {
      category: '주거·공과금',
      keywords: [
        '월세', '관리비', '전기요금', '전기세', '가스요금', '도시가스',
        '수도요금', '난방비', '임대료', '아파트', '보험료', '화재보험', '실손보험'
      ]
    },
    {
      category: '통신',
      keywords: [
        'skt', 'kt', 'lgu+', 'lg유플러스', '유플러스', '알뜰폰',
        '통신', '휴대폰', '핸드폰', '인터넷', '요금제', '결합상품'
      ]
    },
    {
      category: '교통',
      keywords: [
        '지하철', '버스', '택시', '카카오t', '교통카드', '티머니', 't머니',
        '캐시비', '정기권', '코레일', 'ktx', 'srt', '철도', '고속버스',
        '시외버스', '주유소', '주유', 'sk에너지', 'gs칼텍스', 's-oil',
        '현대오일뱅크', '주차', '하이패스', '톨게이트', '쏘카'
      ]
    },
    {
      category: '의료',
      keywords: [
        '병원', '의원', '치과', '한의원', '약국', '의료',
        '건강검진', '검진', '내과', '피부과', '안과', '이비인후과', '정형외과'
      ]
    },
    {
      category: '식비',
      keywords: [
        '식당', '한식', '중식', '일식', '양식', '분식', '백반', '국밥',
        '카페', '커피', '스타벅스', '투썸', '메가커피', '이디야', '빽다방',
        '빵집', '베이커리', '파리바게뜨', '뚜레쥬르', '마트', '슈퍼', '장보기',
        '편의점', 'cu', 'gs25', '세븐일레븐', '이마트', '홈플러스', '롯데마트',
        '배달', '배민', '배달의민족', '요기요', '쿠팡이츠', '식대',
        '점심', '저녁', '아침', '치킨', '피자', '햄버거', '맥도날드', '버거킹'
      ]
    },
    {
      category: '쇼핑',
      keywords: [
        '쿠팡', '네이버페이', '11번가', 'g마켓', '옥션', 'ssg',
        '무신사', '올리브영', '다이소', '백화점', '아울렛', '서점',
        '교보문고', '알라딘', '예스24', '문구', '의류', '패션', '쇼핑', '온라인'
      ]
    },
    {
      category: '급여·수입',
      keywords: [
        '급여', '월급', '상여', '보너스', '수당', '배당',
        '이자', '환급', '장학금', '용돈', '판매'
      ]
    },
    {
      category: '이체',
      keywords: [
        '이체', '송금', '계좌이체', '자동이체', '정산',
        '카카오페이', '토스', 'atm', '입금', '출금'
      ]
    }
  ];

  // 수입 거래일 때 우선 확인할 수입 키워드
  const INCOME_PRIORITY_KEYWORDS = [
    '급여', '월급', '상여', '보너스', '수당', '배당',
    '이자', '환급', '장학금', '용돈', '판매'
  ];

  /**
   * 비교용 문자열 정규화 (소문자 변환, 공백 제거)
   */
  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/\s+/g, '');
  }

  /**
   * 키워드 배열 중 하나라도 포함되어 있는지 확인
   */
  function matchesAnyKeyword(normalizedText, keywords) {
    for (let i = 0; i < keywords.length; i += 1) {
      const keyword = normalizeText(keywords[i]);
      if (keyword && normalizedText.includes(keyword)) {
        return true;
      }
    }
    return false;
  }

  /**
   * 거래 내용(가맹점명/적요)으로 카테고리 자동 분류
   */
  function classify(description, options) {
    const normalized = normalizeText(description);
    if (!normalized) {
      return '기타';
    }

    const income = Number(options && options.income ? options.income : 0);
    const expense = Number(options && options.expense ? options.expense : 0);

    // 순수 수입 거래는 급여·수입 키워드를 먼저 확인
    if (income > 0 && expense === 0) {
      if (matchesAnyKeyword(normalized, INCOME_PRIORITY_KEYWORDS)) {
        return '급여·수입';
      }
    }

    for (let i = 0; i < EXPENSE_RULES.length; i += 1) {
      if (matchesAnyKeyword(normalized, EXPENSE_RULES[i].keywords)) {
        return EXPENSE_RULES[i].category;
      }
    }

    return '기타';
  }

  /**
   * 유효한 카테고리인지 확인하고, 없거나 잘못된 값이면 자동 분류 결과 반환
   */
  function normalizeCategory(category, description, options) {
    const trimmed = String(category || '').trim();
    if (trimmed && CATEGORY_SET.has(trimmed)) {
      return trimmed;
    }
    return classify(description, options);
  }

  Ledger.category = {
    CATEGORIES: CATEGORIES.slice(),
    classify,
    normalizeCategory
  };
})(window);
