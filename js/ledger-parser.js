/**
 * 거래내역 표(2차원 배열) 해석 및 정규화 모듈
 * - 앞쪽 20줄 안에서 제목 줄 자동 탐색
 * - 은행/카드사별 컬럼 별칭 인식
 * - 날짜(YYYY-MM-DD) 및 금액(숫자) 정규화
 */
(function (global) {
  'use strict';

  const Ledger = (global.Ledger = global.Ledger || {});

  // 은행·카드사별 컬럼 별칭 사전
  const COLUMN_ALIASES = {
    date: ['거래일시', '거래일자', '거래일', '이용일', '이용일자', '이용일시', '승인일자', '날짜'],
    description: [
      '적요',
      '내용',
      '거래내용',
      '기재내용',
      '가맹점명',
      '이용가맹점',
      '이용하신곳',
      '사용처',
      '거래처'
    ],
    expense: ['출금액', '출금', '찾으신금액', '이용금액', '승인금액', '결제금액'],
    income: ['입금액', '입금', '맡기신금액'],
    balance: ['잔액', '거래후잔액']
  };

  // 합계/요약 줄 제외용 키워드
  const SUMMARY_KEYWORDS = new Set(['합계', '총계', '소계', '누계', '총합계']);

  /**
   * 제목 셀 비교용 정규화 (공백 제거, 끝부분 '(원)' 제거)
   */
  function normalizeHeaderLabel(value) {
    return String(value || '')
      .replace(/\s+/g, '')
      .replace(/\(원\)$/g, '')
      .trim()
      .toLowerCase();
  }

  /**
   * 셀 텍스트가 특정 항목(date/description/expense/income/balance) 별칭에 해당하는지 판별
   */
  function matchColumnRole(cellText) {
    const normalized = normalizeHeaderLabel(cellText);
    if (!normalized) {
      return null;
    }

    const roles = Object.keys(COLUMN_ALIASES);
    for (let i = 0; i < roles.length; i += 1) {
      const role = roles[i];
      const aliases = COLUMN_ALIASES[role];
      for (let j = 0; j < aliases.length; j += 1) {
        if (normalized === aliases[j].toLowerCase()) {
          return role;
        }
      }
    }
    return null;
  }

  /**
   * 한 행에서 각 역할별 열 인덱스를 추출
   */
  function inspectRowMapping(row) {
    const mapping = {
      date: -1,
      description: -1,
      expense: -1,
      income: -1,
      balance: -1
    };

    let matchedCount = 0;
    for (let col = 0; col < row.length; col += 1) {
      const role = matchColumnRole(row[col]);
      if (role && mapping[role] === -1) {
        mapping[role] = col;
        matchedCount += 1;
      }
    }

    return { mapping, matchedCount };
  }

  /**
   * 자동 변환에 필요한 필수 컬럼(날짜 + 내용 + 입금/출금 중 최소 1개)이 모두 있는지 확인
   */
  function isMappingComplete(mapping) {
    return (
      mapping.date >= 0 &&
      mapping.description >= 0 &&
      (mapping.income >= 0 || mapping.expense >= 0)
    );
  }

  /**
   * 앞쪽 20줄 안에서 제목 줄과 컬럼 매핑을 자동 탐색
   */
  function detectHeaderAndColumns(rows) {
    const searchLimit = Math.min(rows.length, 20);
    let bestIndex = -1;
    let bestMapping = { date: -1, description: -1, expense: -1, income: -1, balance: -1 };
    let bestScore = -1;

    for (let i = 0; i < searchLimit; i += 1) {
      const row = rows[i];
      if (!Array.isArray(row) || row.length === 0) {
        continue;
      }

      const { mapping, matchedCount } = inspectRowMapping(row);
      if (matchedCount === 0) {
        continue;
      }

      // 필수 항목 조합이 갖춰진 행에 가중치 부여
      let score = matchedCount * 10;
      if (mapping.date >= 0) score += 5;
      if (mapping.description >= 0) score += 5;
      if (mapping.expense >= 0 || mapping.income >= 0) score += 5;
      if (isMappingComplete(mapping)) score += 20;

      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
        bestMapping = mapping;
      }
    }

    return {
      headerIndex: bestIndex,
      mapping: bestMapping,
      isComplete: bestIndex >= 0 && isMappingComplete(bestMapping)
    };
  }

  /**
   * 유효한 실제 달력 날짜인지 검사 후 YYYY-MM-DD 문자열 생성
   */
  function formatValidatedDate(year, month, day) {
    if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }
    const check = new Date(Date.UTC(year, month - 1, day));
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day
    ) {
      return null;
    }
    return (
      String(year) +
      '-' +
      String(month).padStart(2, '0') +
      '-' +
      String(day).padStart(2, '0')
    );
  }

  /**
   * 다양한 날짜 표현("2026.11.03 14:22", "2026/11/03", "20261103", "2026-11-03", 엑셀 시리얼 등)을
   * YYYY-MM-DD 형식으로 통일
   */
  function normalizeDate(rawValue) {
    if (rawValue === null || rawValue === undefined) {
      return null;
    }

    const str = String(rawValue).trim();
    if (!str) {
      return null;
    }

    // 1) YYYY-MM-DD, YYYY.MM.DD, YYYY/MM/DD (뒤에 시간 포함 가능)
    let match = /^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})(?:[\sT].*)?$/.exec(str);
    if (match) {
      return formatValidatedDate(Number(match[1]), Number(match[2]), Number(match[3]));
    }

    // 2) YYYY년 MM월 DD일
    match = /^(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(str);
    if (match) {
      return formatValidatedDate(Number(match[1]), Number(match[2]), Number(match[3]));
    }

    // 3) YYYYMMDD 또는 YYYYMMDDHHMMSS
    match = /^(\d{4})(\d{2})(\d{2})(?:\d{4,6})?$/.exec(str);
    if (match) {
      return formatValidatedDate(Number(match[1]), Number(match[2]), Number(match[3]));
    }

    // 4) 2자리 연도 (예: 26.11.03, 26/11/03, 26-11-03)
    match = /^(\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})(?:[\sT].*)?$/.exec(str);
    if (match) {
      return formatValidatedDate(2000 + Number(match[1]), Number(match[2]), Number(match[3]));
    }

    // 5) 스타일 지정이 누락된 엑셀 날짜 시리얼 숫자 보조 처리 (1954년~2091년 범위)
    if (/^\d+(?:\.\d+)?$/.test(str)) {
      const serial = Number(str);
      if (serial >= 20000 && serial <= 70000 && typeof Ledger.excelSerialToDateString === 'function') {
        const converted = Ledger.excelSerialToDateString(serial, false);
        return normalizeDate(converted);
      }
    }

    return null;
  }

  /**
   * 쉼표, "원", 공백, 통화 기호를 제거하고 숫자로 변환
   */
  function normalizeAmount(rawValue) {
    if (rawValue === null || rawValue === undefined) {
      return 0;
    }

    const str = String(rawValue).trim();
    if (!str || str === '-' || str === '—') {
      return 0;
    }

    const cleaned = str
      .replace(/,/g, '')
      .replace(/원/g, '')
      .replace(/₩/g, '')
      .replace(/\s+/g, '')
      .replace(/^\+/, '');

    if (!cleaned || cleaned === '-') {
      return 0;
    }

    const num = Number(cleaned);
    if (!Number.isFinite(num)) {
      return 0;
    }

    return Math.round(num);
  }

  /**
   * 지정된 제목 줄과 컬럼 매핑을 기준으로 거래내역 객체 목록 생성
   */
  function extractTransactions(rows, headerIndex, mapping, sourceFileName) {
    const entries = [];

    for (let i = headerIndex + 1; i < rows.length; i += 1) {
      const row = rows[i];
      if (!Array.isArray(row)) {
        continue;
      }

      const rawDate = mapping.date >= 0 ? row[mapping.date] : '';
      const date = normalizeDate(rawDate);
      if (!date) {
        continue;
      }

      const rawDesc = mapping.description >= 0 ? row[mapping.description] : '';
      const description = String(rawDesc || '').trim();
      if (SUMMARY_KEYWORDS.has(description.replace(/\s+/g, ''))) {
        continue;
      }

      const income = mapping.income >= 0 ? normalizeAmount(row[mapping.income]) : 0;
      const expense = mapping.expense >= 0 ? normalizeAmount(row[mapping.expense]) : 0;

      // 수입과 지출이 모두 0이고 내용도 비어 있으면 무시
      if (income === 0 && expense === 0 && !description) {
        continue;
      }

      entries.push({
        id: Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 8),
        date,
        description: description || '(내용 없음)',
        income,
        expense,
        source: sourceFileName
      });
    }

    return entries;
  }

  /**
   * 2차원 배열을 받아 자동 파싱 시도. 실패 시 수동 매핑 정보 반환
   */
  function parseTableRows(rows, sourceFileName) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return {
        status: 'empty',
        entries: [],
        source: sourceFileName
      };
    }

    const detection = detectHeaderAndColumns(rows);
    if (detection.isComplete) {
      const entries = extractTransactions(
        rows,
        detection.headerIndex,
        detection.mapping,
        sourceFileName
      );
      return {
        status: 'ok',
        entries,
        headerIndex: detection.headerIndex,
        mapping: detection.mapping,
        source: sourceFileName
      };
    }

    return {
      status: 'needs_mapping',
      source: sourceFileName,
      rows,
      suggestedHeaderIndex: detection.headerIndex >= 0 ? detection.headerIndex : 0,
      suggestedMapping: detection.mapping
    };
  }

  Ledger.parseTableRows = parseTableRows;
  Ledger.extractTransactions = extractTransactions;
  Ledger.normalizeDate = normalizeDate;
  Ledger.normalizeAmount = normalizeAmount;
  Ledger.detectHeaderAndColumns = detectHeaderAndColumns;
})(window);
