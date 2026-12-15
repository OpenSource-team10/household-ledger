
(function (global) {
  'use strict';

  const Ledger = global.Ledger = global.Ledger || {};

  // ==========================================
  // 1. 은행 및 카드사 컬럼 이름 사전
  // ==========================================

  const COLUMN_ALIASES = {
    date: [
      '거래일', '거래일자', '거래 날짜', '거래일시',
      '일자', '날짜', '승인일', '승인일자',
      '이용일', '이용일자', '매출일', '결제일',
      '사용일', '사용일자', '출금일', '입금일',
      'transaction date', 'date', 'approval date',
      'used date', 'purchase date'
    ],

    description: [
      '거래내용', '거래 내용', '내용', '적요',
      '거래점', '거래처', '가맹점', '가맹점명',
      '이용가맹점', '이용처', '사용처',
      '상호명', '상점명', '승인내용',
      '적요내용', '메모', '비고',
      'merchant', 'description', 'details',
      'transaction details', 'store'
    ],

    income: [
      '입금', '입금액', '입금금액',
      '입금 금액', '입금합계',
      '수입', '수입액', '받은금액',
      '입금내역', 'credit', 'deposit',
      'deposit amount', 'income'
    ],

    expense: [
      '출금', '출금액', '출금금액',
      '출금 금액', '출금합계',
      '지출', '지출액', '사용금액',
      '이용금액', '결제금액', '승인금액',
      '매출금액', '청구금액',
      '출금내역', 'debit', 'withdrawal',
      'payment', 'amount', 'purchase amount',
      'approval amount', 'spending'
    ],

    balance: [
      '잔액', '거래후잔액', '거래 후 잔액',
      '잔고', '잔액금액', 'balance'
    ]
  };

  // ==========================================
  // 2. 문자열 정리
  // ==========================================

  function cleanText(value) {
    return String(value ?? '')
      .replace(/\uFEFF/g, '')
      .replace(/\u00A0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeHeader(value) {
    return cleanText(value)
      .toLowerCase()
      .replace(/[\s_\-./()[\]]/g, '');
  }

  function includesAlias(header, aliases) {
    const normalized = normalizeHeader(header);

    if (!normalized) return false;

    return aliases.some(alias => {
      const target = normalizeHeader(alias);
      return normalized === target ||
        normalized.includes(target);
    });
  }

  // ==========================================
  // 3. 날짜 정규화
  // ==========================================

  function normalizeDate(rawValue) {
    if (rawValue === null || rawValue === undefined) {
      return '';
    }

    if (typeof rawValue === 'number' && rawValue > 0) {
      return excelDate(rawValue);
    }

    const raw = cleanText(rawValue);

    if (!raw) return '';

    // YYYYMMDD
    const compact = raw.match(/^(\d{4})(\d{2})(\d{2})$/);

    if (compact) {
      return validDate(
        Number(compact[1]),
        Number(compact[2]),
        Number(compact[3])
      );
    }

    // YYYY-MM-DD, YYYY.MM.DD, YYYY/MM/DD
    const full = raw.match(
      /^(\d{4})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{1,2})/
    );

    if (full) {
      return validDate(
        Number(full[1]),
        Number(full[2]),
        Number(full[3])
      );
    }

    // YY.MM.DD
    const short = raw.match(
      /^(\d{2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{1,2})/
    );

    if (short) {
      const year = Number(short[1]);
      return validDate(
        year >= 70 ? 1900 + year : 2000 + year,
        Number(short[2]),
        Number(short[3])
      );
    }

    // 2026년 12월 7일
    const korean = raw.match(
      /^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일?/
    );

    if (korean) {
      return validDate(
        Number(korean[1]),
        Number(korean[2]),
        Number(korean[3])
      );
    }

    // 날짜 앞부분만 추출
    const iso = raw.match(/^(\d{4}-\d{2}-\d{2})/);

    if (iso) {
      return iso[1];
    }

    return '';
  }

  function validDate(year, month, day) {
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return '';
    }

    return [
      String(year).padStart(4, '0'),
      String(month).padStart(2, '0'),
      String(day).padStart(2, '0')
    ].join('-');
  }

  function excelDate(serial) {
    if (!Number.isFinite(serial) || serial < 1) {
      return '';
    }

    if (typeof Ledger.excelSerialToDateString === 'function') {
      return Ledger.excelSerialToDateString(serial, false);
    }

    const days = Math.floor(serial);
    const adjusted = days < 60 ? days + 1 : days;
    const date = new Date(
      Date.UTC(1899, 11, 30) + adjusted * 86400000
    );

    return validDate(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate()
    );
  }

  // ==========================================
  // 4. 금액 정규화
  // ==========================================

  function normalizeAmount(rawValue) {
    if (rawValue === null || rawValue === undefined || rawValue === '') {
      return 0;
    }

    if (typeof rawValue === 'number') {
      return Number.isFinite(rawValue) ? rawValue : 0;
    }

    let value = cleanText(rawValue);

    if (!value || value === '-') return 0;

    let negative = false;

    if (/^\(.*\)$/.test(value)) {
      negative = true;
      value = value.slice(1, -1);
    }

    if (/-$/.test(value)) {
      negative = true;
      value = value.slice(0, -1);
    }

    if (/^(취소|환불|반품)/.test(value)) {
      negative = true;
    }

    value = value
      .replace(/[₩￦원,\s]/g, '')
      .replace(/(KRW|원)$/i, '')
      .replace(/[^0-9.+-]/g, '');

    if (!value || value === '-' || value === '.') return 0;

    const number = Number(value);

    if (!Number.isFinite(number)) return 0;

    return negative ? -Math.abs(number) : number;
  }

  // ==========================================
  // 5. 거래 유형 판별
  // ==========================================

  function detectSourceType(sourceName, headers) {
    const text = (
      cleanText(sourceName) + ' ' +
      headers.map(cleanText).join(' ')
    ).toLowerCase();

    if (/신용카드|체크카드|카드이용|카드승인|카드매출/.test(text)) {
      return 'card';
    }

    if (/credit card|debit card|card transaction/.test(text)) {
      return 'card';
    }

    return 'bank';
  }

  // ==========================================
  // 6. 헤더 자동 탐색
  // ==========================================

  function findColumn(headers, field) {
    const aliases = COLUMN_ALIASES[field];

    if (!aliases) return null;

    for (let i = 0; i < headers.length; i++) {
      if (includesAlias(headers[i], aliases)) {
        return i;
      }
    }

    return null;
  }

  function detectHeaderAndColumns(rows) {
    let best = null;
    let bestScore = -1;

    const maxRows = Math.min(rows.length, 20);

    for (let rowIndex = 0; rowIndex < maxRows; rowIndex++) {
      const row = rows[rowIndex] || [];

      const mapping = {
        date: findColumn(row, 'date'),
        description: findColumn(row, 'description'),
        income: findColumn(row, 'income'),
        expense: findColumn(row, 'expense'),
        balance: findColumn(row, 'balance')
      };

      let score = 0;

      if (mapping.date !== null) score += 4;
      if (mapping.description !== null) score += 4;
      if (mapping.income !== null) score += 2;
      if (mapping.expense !== null) score += 2;
      if (mapping.balance !== null) score += 1;

      if (mapping.date !== null && mapping.description !== null) {
        score += 3;
      }

      if (score > bestScore) {
        bestScore = score;

        best = {
          headerIndex: rowIndex,
          mapping,
          score
        };
      }
    }

    if (!best || best.score < 8) {
      return null;
    }

    return best;
  }

  // ==========================================
  // 7. 거래 ID 생성
  // ==========================================

  function createTransactionId() {
    if (global.crypto && global.crypto.randomUUID) {
      return global.crypto.randomUUID();
    }

    return 'tx_' + Date.now() + '_' +
      Math.random().toString(36).slice(2);
  }

  // ==========================================
  // 8. 거래 데이터 추출
  // ==========================================

  function extractTransactions(
    rows,
    headerIndex,
    mapping,
    sourceFileName
  ) {
    const result = [];

    const headers = rows[headerIndex] || [];
    const sourceType = detectSourceType(
      sourceFileName,
      headers
    );

    for (let i = headerIndex + 1; i < rows.length; i++) {
      const row = rows[i] || [];

      const rawDate = row[mapping.date];
      const rawDescription = row[mapping.description];

      const date = normalizeDate(rawDate);
      const description = cleanText(rawDescription);

      if (!date || !description) continue;

      let income = 0;
      let expense = 0;

      if (mapping.income !== null && mapping.income !== undefined) {
        income = normalizeAmount(row[mapping.income]);
      }

      if (mapping.expense !== null && mapping.expense !== undefined) {
        expense = normalizeAmount(row[mapping.expense]);
      }

      // 카드 이용내역은 이용금액을 지출로 처리
      if (
        sourceType === 'card' &&
        mapping.expense !== null &&
        mapping.expense !== undefined
      ) {
        expense = Math.abs(expense);
      }

      // 은행 입출금의 음수 값 보정
      if (income < 0) {
        expense += Math.abs(income);
        income = 0;
      }

      if (expense < 0) {
        income += Math.abs(expense);
        expense = 0;
      }

      // 금액이 없는 행은 거래로 등록하지 않음
      if (income === 0 && expense === 0) continue;

      const category =
        Ledger.category && typeof Ledger.category.classify === 'function'
          ? Ledger.category.classify(description, { income, expense })
          : '기타';

      const transaction = {
        id: createTransactionId(),
        date,
        description,
        category,
        income,
        expense,
        source: cleanText(sourceFileName || '파일 업로드'),
        sourceType,
        transactionType: income > 0 ? 'income' : 'expense'
      };

      result.push(transaction);
    }

    return result;
  }

  // ==========================================
  // 9. 전체 파일 분석
  // ==========================================

  function parseTableRows(rows, sourceFileName) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return {
        status: 'empty',
        entries: [],
        source: sourceFileName || ''
      };
    }

    const detected = detectHeaderAndColumns(rows);

    if (!detected) {
      return {
        status: 'needs_mapping',
        source: sourceFileName || '',
        rows,
        suggestedHeaderIndex: 0,
        suggestedMapping: {}
      };
    }

    const { headerIndex, mapping } = detected;

    const entries = extractTransactions(
      rows,
      headerIndex,
      mapping,
      sourceFileName
    );

    if (entries.length === 0) {
      return {
        status: 'needs_mapping',
        source: sourceFileName || '',
        rows,
        suggestedHeaderIndex: headerIndex,
        suggestedMapping: mapping
      };
    }

    return {
      status: 'ok',
      entries,
      headerIndex,
      mapping,
      source: sourceFileName || '',
      sourceType: entries[0].sourceType
    };
  }

  // ==========================================
  // 10. 외부 모듈에 함수 공개
  // ==========================================

  Ledger.parseTableRows = parseTableRows;
  Ledger.extractTransactions = extractTransactions;
  Ledger.normalizeDate = normalizeDate;
  Ledger.normalizeAmount = normalizeAmount;
  Ledger.detectHeaderAndColumns = detectHeaderAndColumns;
  Ledger.COLUMN_ALIASES = COLUMN_ALIASES;

})(window);
